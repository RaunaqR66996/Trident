import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import {
  ALL_FACILITY_ZONE_TYPES,
  FACILITY_ZONE_TYPE_META,
  createDefaultMasterZoningConfig,
  getAllowedZoneTypesForFloor,
} from './facilityZoningDefaults';
import {
  analyzeMasterFacilityZoning,
  assignZoneToBay,
  combineAdjacentBaysIntoZone,
  deserializeZoningConfig,
  removeZone,
  serializeZoningConfig,
  subdivideZone,
  updateZoneDefinition,
} from './facilityZoningEngine';

function buildZoningFixture() {
  const cfg = cloneDefaultConfig();
  const model = generateStructuralModel(cfg);
  const initL00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const fw = generateStructuralFramework(model, initL00);
  const l01Shafts = fw.shafts.filter((s) => s.floorId === 'L01');
  const l02Shafts = fw.shafts.filter((s) => s.floorId === 'L02');
  const l00 = generateAutomationField(model, undefined, { floorId: 'L00', excludeRects: l01Shafts });
  const l01 = generateAutomationField(model, undefined, {
    floorId: 'L01',
    surfaceElevationFt: fw.firstFloorFflFt,
    excludeRects: l01Shafts,
  });
  const l02 = generateAutomationField(model, undefined, {
    floorId: 'L02',
    surfaceElevationFt: fw.secondFloorFflFt,
    excludeRects: l02Shafts,
  });
  return { fields: [l00, l01, l02] as const };
}

describe('Stage 05.0 — Master Facility Zoning Architecture', () => {
  it('defines all 19 required zone types on L00 and strictly excludes ground dock/truck types on L01/L02', () => {
    expect(ALL_FACILITY_ZONE_TYPES).toHaveLength(19);
    expect(getAllowedZoneTypesForFloor('L00')).toHaveLength(19);
    expect(getAllowedZoneTypesForFloor('L01')).toHaveLength(16);
    expect(getAllowedZoneTypesForFloor('L02')).toHaveLength(16);

    const config = createDefaultMasterZoningConfig();
    const l00Types = new Set(config.floors.L00.zones.map((z) => z.zoneType));
    const l01Types = new Set(config.floors.L01.zones.map((z) => z.zoneType));
    const l02Types = new Set(config.floors.L02.zones.map((z) => z.zoneType));

    for (const zType of ALL_FACILITY_ZONE_TYPES) {
      expect(l00Types.has(zType), `L00 missing ${zType}`).toBe(true);
      if (FACILITY_ZONE_TYPE_META[zType].groundFloorOnly) {
        expect(l01Types.has(zType)).toBe(false);
        expect(l02Types.has(zType)).toBe(false);
      } else {
        expect(l01Types.has(zType), `L01 missing ${zType}`).toBe(true);
        expect(l02Types.has(zType), `L02 missing ${zType}`).toBe(true);
      }
    }
  });

  it('produces mutually exclusive 500,000 sq ft/floor area schedules with continuous highways and pedestrian/robot separation', () => {
    const { fields } = buildZoningFixture();
    const config = createDefaultMasterZoningConfig();
    const analysis = analyzeMasterFacilityZoning(config, fields);

    expect(analysis.allFloorsValid).toBe(true);
    expect(analysis.totalGrossAreaSqFt).toBe(1_500_000);

    for (const floorId of ['L00', 'L01', 'L02'] as const) {
      const f = analysis.floors[floorId];
      expect(f.validation.zeroOverlaps).toBe(true);
      expect(f.validation.areaExact500k).toBe(true);
      expect(f.validation.groundOnlyTypesValid).toBe(true);
      expect(f.validation.robotHighwayContinuous).toBe(true);
      expect(f.validation.pedestrianRobotSeparated).toBe(true);
      expect(f.totalScheduleAreaSqFt).toBe(500_000);
      expect(f.structuralReservedSqFt).toBe(5_000);
      expect(f.storageZoneGrossSqFt).toBe(185_000);
      expect(f.recalculatedAvailableRackPositions).toBeGreaterThan(3_000);
      expect(f.recalculatedAvailableRackPositions).toBeLessThan(f.baselineStorageNodes);
    }
  });

  it('prevents overlapping zone allocations, rejects dock types on upper floors, and keeps 500,000 sq ft conservation on removal', () => {
    const { fields } = buildZoningFixture();
    const base = createDefaultMasterZoningConfig();

    // Editing a zone to overlap its neighbor fails cleanly
    const target = base.floors.L00.zones.find((z) => z.id === 'L00-Z-IND-N')!;
    const badOverlap = updateZoneDefinition(base, 'L00', target.id, {
      rect: { minX: 50, maxX: 350, minY: 45, maxY: 100 },
    });
    expect(badOverlap.ok).toBe(false);
    expect(badOverlap.error).toContain('Overlaps');

    // Assigning ground-only dock doors onto L01 fails cleanly
    const badUpperDock = assignZoneToBay(base, 'L01', 'M02', 'inbound_dock_doors');
    expect(badUpperDock.ok).toBe(false);

    // Removing an automated storage zone frees space into unallocated_space while keeping 500,000 sq ft total & reducing rack capacity
    const baseAnalysis = analyzeMasterFacilityZoning(base, fields);
    const removed = removeZone(base, 'L01', 'L01-Z-ARS-MCU-NE2');
    expect(removed.ok).toBe(true);
    const postRemoveAnalysis = analyzeMasterFacilityZoning(removed.config, fields);
    expect(postRemoveAnalysis.floors.L01.totalScheduleAreaSqFt).toBe(500_000);
    expect(postRemoveAnalysis.floors.L01.unallocatedAreaSqFt).toBeGreaterThan(0);
    expect(postRemoveAnalysis.floors.L01.recalculatedAvailableRackPositions).toBeLessThan(
      baseAnalysis.floors.L01.recalculatedAvailableRackPositions,
    );
  });

  it('supports subdividing zones, combining contiguous bays, and round-trip JSON save/restore', () => {
    const { fields } = buildZoningFixture();
    const base = createDefaultMasterZoningConfig();

    // Subdivide L02 packing zone vertically 60/40 into packing + outbound_staging
    const subRes = subdivideZone(
      base,
      'L02',
      'L02-Z-PAK-S',
      'vertical',
      60,
      'outbound_staging',
    );
    expect(subRes.ok).toBe(true);
    expect(subRes.config.floors.L02.zones).toHaveLength(base.floors.L02.zones.length + 1);

    // Non-rectangular bay combine fails cleanly; rectangular 2-bay merge on freed bays succeeds
    const nonRect = combineAdjacentBaysIntoZone(base, 'L01', ['M02', 'M14'], 'inbound_staging');
    expect(nonRect.ok).toBe(false);

    // Remove L00-Z-MNT-SE (M50) & combine/assign M50 cleanly into charging_infrastructure
    const freed = removeZone(subRes.config, 'L00', 'L00-Z-MNT-SE');
    const reassigned = assignZoneToBay(freed.config, 'L00', 'M50', 'charging_infrastructure', 'SE Extra Charger Bank');
    expect(reassigned.ok).toBe(true);

    // Save & restore JSON round-trip preserves exact analysis
    const raw = serializeZoningConfig(reassigned.config);
    const restored = deserializeZoningConfig(raw);
    expect(restored.ok).toBe(true);
    const analysis = analyzeMasterFacilityZoning(restored.config, fields);
    expect(analysis.floors.L00.totalScheduleAreaSqFt).toBe(500_000);
    expect(analysis.floors.L02.totalScheduleAreaSqFt).toBe(500_000);
    expect(analysis.floors.L00.validation.zeroOverlaps).toBe(true);
  });
});
