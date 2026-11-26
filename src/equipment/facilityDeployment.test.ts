import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import {
  DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  buildFacilityDeployment,
} from './facilityDeploymentEngine';

function buildConsistentFloorFields() {
  const config = cloneDefaultConfig();
  const model = generateStructuralModel(config);
  const initialL00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(model, initialL00);
  const l01Shafts = framework.shafts.filter((s) => s.floorId === 'L01');
  const l02Shafts = framework.shafts.filter((s) => s.floorId === 'L02');
  const l00Field = generateAutomationField(model, undefined, {
    floorId: 'L00',
    excludeRects: l01Shafts,
  });
  const l01Field = generateAutomationField(model, undefined, {
    floorId: 'L01',
    surfaceElevationFt: framework.firstFloorFflFt,
    excludeRects: l01Shafts,
  });
  const l02Field = generateAutomationField(model, undefined, {
    floorId: 'L02',
    surfaceElevationFt: framework.secondFloorFflFt,
    excludeRects: l02Shafts,
  });
  return { config, model, framework, l00Field, l01Field, l02Field };
}

describe('Stage 04.6 — Integrated Equipment Deployment', () => {
  it('passes all 9 pilot validation checks across L00, L01, and L02 with zero pillar, highway, or shaft violations', () => {
    const { model, framework, l00Field, l01Field, l02Field } = buildConsistentFloorFields();

    const pilot = buildFacilityDeployment(model, framework, [l00Field, l01Field, l02Field], {
      ...DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
      scope: 'pilot_only',
    });

    expect(pilot.summary.allPilotChecksPassed).toBe(true);
    for (const floorId of ['L00', 'L01', 'L02'] as const) {
      const f = pilot.floors[floorId];
      expect(f.pilotPassed).toBe(true);
      expect(f.pilotChecks).toHaveLength(9);
      for (const chk of f.pilotChecks) {
        expect(chk.passed, `${floorId} check ${chk.code}: ${chk.actual}`).toBe(true);
      }
    }
  });

  it('replicates dedicated non-indiscriminate zones across the 3-level facility and recalculates storage capacity', () => {
    const { model, framework, l00Field, l01Field, l02Field } = buildConsistentFloorFields();

    const full = buildFacilityDeployment(
      model,
      framework,
      [l00Field, l01Field, l02Field],
      DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
    );

    expect(full.summary.allPilotChecksPassed).toBe(true);
    expect(full.summary.racksByType.mpu).toBeGreaterThan(5_000);
    expect(full.summary.racksByType.mcu).toBeGreaterThan(5_000);
    expect(full.summary.racksByType.msu).toBeGreaterThan(5_000);
    expect(full.summary.robotsByType.heavy_pallet_amr).toBe(48);
    expect(full.summary.robotsByType.mobile_rack_amr).toBe(72 + 96);
    expect(full.summary.totalInductionStations).toBe(4 + 6 + 6);
    expect(full.summary.totalOutboundStations).toBe(4 + 6 + 8);
    expect(full.summary.totalChargers).toBe(8 + 12 + 12);

    // Recalculated available positions are strictly below baseline storage nodes due to dedicated stations/turning/shafts
    expect(full.summary.totalAvailableRackPositions).toBeLessThan(
      full.summary.totalBaselineStorageNodes,
    );

    // Interior storage bays (e.g. M12, M22, M25) remain storage fields without workstations
    for (const floorId of ['L00', 'L01', 'L02'] as const) {
      const m25 = full.floors[floorId].zoneAllocations.find((z) => z.moduleId === 'M25')!;
      expect(m25.role).toBe('storage_rack_field');
      expect(m25.stations).toHaveLength(0);
    }

    // Performance benchmark: full 3-level computation finishes quickly (< 500 ms)
    expect(full.summary.computeMs).toBeLessThan(500);
  });

  it('recalculates available racks and storage area independently when floor parameters change', () => {
    const { model, framework, l00Field, l01Field, l02Field } = buildConsistentFloorFields();

    const base = buildFacilityDeployment(
      model,
      framework,
      [l00Field, l01Field, l02Field],
      DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
    );

    const expandedStations = buildFacilityDeployment(
      model,
      framework,
      [l00Field, l01Field, l02Field],
      {
        ...DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
        floors: {
          ...DEFAULT_FACILITY_DEPLOYMENT_CONFIG.floors,
          L01: {
            ...DEFAULT_FACILITY_DEPLOYMENT_CONFIG.floors.L01,
            inductionStationCount: 8,
            outboundStationCount: 8,
            rackUtilizationPct: 100,
          },
        },
      },
    );

    expect(expandedStations.floors.L01.availableRackPositions).toBeLessThan(
      base.floors.L01.availableRackPositions,
    );
    expect(expandedStations.floors.L01.remainingUsableStorageSqFt).toBeLessThan(
      base.floors.L01.remainingUsableStorageSqFt,
    );
    // Unmodified floors stay identical
    expect(expandedStations.floors.L00.availableRackPositions).toBe(
      base.floors.L00.availableRackPositions,
    );
    expect(expandedStations.floors.L02.availableRackPositions).toBe(
      base.floors.L02.availableRackPositions,
    );
  });
});
