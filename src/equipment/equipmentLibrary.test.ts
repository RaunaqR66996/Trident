import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import {
  evaluateEquipmentNodePlacement,
  evaluateRobotChargerCompatibility,
  evaluateRobotRackCompatibility,
} from './equipmentCompatibility';
import {
  buildEquipmentPrototype,
  EQUIPMENT_CATALOG_DEFAULTS,
  EQUIPMENT_TYPE_ORDER,
} from './equipmentLibrary';

describe('Project Trident Phase 02 Stage 03.1 — Parametric Equipment Library', () => {
  it('defines all 8 required configurable equipment prototypes with preliminary status, footprints, docking, and LOD tiers', () => {
    expect(EQUIPMENT_TYPE_ORDER).toHaveLength(8);

    for (const id of EQUIPMENT_TYPE_ORDER) {
      const def = EQUIPMENT_CATALOG_DEFAULTS[id];
      expect(def).toBeDefined();
      expect(def.modelId).toMatch(/^EQ-/);
      expect(def.validationStatus).toContain('PRELIMINARY');
      expect(def.dimensions.widthFt).toBeGreaterThan(0);
      expect(def.dimensions.depthFt).toBeGreaterThan(0);
      expect(def.dimensions.heightFt).toBeGreaterThan(0);
      expect(def.emptyWeightLbs).toBeGreaterThan(0);
      expect(def.operatingFootprintFt.areaSqFt).toBeGreaterThan(0);
      expect(def.turningClearanceDiameterFt).toBeGreaterThan(def.dimensions.widthFt);
      expect(def.dockingInterfaces.length).toBeGreaterThan(0);
      expect(def.compatibleNodeTypes.length).toBeGreaterThan(0);
      expect(def.compatibleLevels.length).toBeGreaterThan(0);

      // Strict GPU LOD progressive simplification: far < medium < close
      expect(def.lodPrimitiveCounts.far).toBeGreaterThan(0);
      expect(def.lodPrimitiveCounts.far).toBeLessThan(def.lodPrimitiveCounts.medium);
      expect(def.lodPrimitiveCounts.medium).toBeLessThan(def.lodPrimitiveCounts.close);
    }
  });

  it('recomputes operating footprints, turning envelopes, tunnels, and LOD primitives when dimensions change', () => {
    const base = EQUIPMENT_CATALOG_DEFAULTS.mpu_pallet_rack;
    const wide = buildEquipmentPrototype('mpu_pallet_rack', {
      widthFt: 4.8,
      depthFt: 4.6,
      heightFt: 12.0,
    });

    expect(wide.dimensions.widthFt).toBe(4.8);
    expect(wide.dimensions.depthFt).toBe(4.6);
    expect(wide.dimensions.heightFt).toBe(12.0);
    expect(wide.operatingFootprintFt.areaSqFt).toBeGreaterThan(base.operatingFootprintFt.areaSqFt);
    expect(wide.turningClearanceDiameterFt).toBeGreaterThan(base.turningClearanceDiameterFt);
    expect(wide.underRideTunnel!.clearWidthFt).toBeGreaterThan(base.underRideTunnel!.clearWidthFt);

    // Out-of-range dimensions clamp safely to prototype limits
    const clamped = buildEquipmentPrototype('rack_transport_robot', {
      widthFt: 0.2,
      heightFt: 5.0,
    });
    expect(clamped.dimensions.widthFt).toBe(clamped.dimensionLimits.widthFt.min);
    expect(clamped.dimensions.heightFt).toBe(clamped.dimensionLimits.heightFt.max);
  });

  it('evaluates robot-to-rack compatibility across payload, tunnel dimensions, docking, and floor levels', () => {
    const hpr = EQUIPMENT_CATALOG_DEFAULTS.heavy_pallet_robot;
    const rtr = EQUIPMENT_CATALOG_DEFAULTS.rack_transport_robot;
    const mpu = EQUIPMENT_CATALOG_DEFAULTS.mpu_pallet_rack;
    const mcu = EQUIPMENT_CATALOG_DEFAULTS.mcu_case_rack;
    const msu = EQUIPMENT_CATALOG_DEFAULTS.msu_each_rack;

    // Valid pairings
    const hprMpu = evaluateRobotRackCompatibility(hpr, mpu);
    expect(hprMpu.compatible).toBe(true);
    expect(hprMpu.sharedLevels).toContain('L00');
    expect(hprMpu.payloadMarginLbs).toBeGreaterThan(0);

    const rtrMcu = evaluateRobotRackCompatibility(rtr, mcu);
    expect(rtrMcu.compatible).toBe(true);
    expect(rtrMcu.sharedLevels).toEqual(['L00', 'L01']);

    const rtrMsu = evaluateRobotRackCompatibility(rtr, msu);
    expect(rtrMsu.compatible).toBe(true);
    expect(rtrMsu.sharedLevels).toEqual(['L01', 'L02']);

    // Invalid pairing: RTR lacks payload capacity for loaded MPU pallet rack
    const rtrMpu = evaluateRobotRackCompatibility(rtr, mpu);
    expect(rtrMpu.compatible).toBe(false);
    expect(rtrMpu.checks.find((c) => c.code === 'PAYLOAD')!.passed).toBe(false);

    // Invalid pairing: HPR is too wide/tall and L00-only vs MSU L01/L02 tunnel & level
    const hprMsu = evaluateRobotRackCompatibility(hpr, msu);
    expect(hprMsu.compatible).toBe(false);
    expect(hprMsu.checks.find((c) => c.code === 'TUNNEL_W')!.passed).toBe(false);
    expect(hprMsu.checks.find((c) => c.code === 'TUNNEL_H')!.passed).toBe(false);

    // Modifying rack width narrower than HPR chassis causes dynamic clash detection
    const narrowMpu = buildEquipmentPrototype('mpu_pallet_rack', { widthFt: 3.4 });
    const clashReport = evaluateRobotRackCompatibility(hpr, narrowMpu);
    expect(clashReport.compatible).toBe(false);
    expect(clashReport.checks.find((c) => c.code === 'TUNNEL_W')!.passed).toBe(false);
  });

  it('validates robot-to-charger pairing and Phase 01 navigation node eligibility across L00/L01/L02', () => {
    const hpr = EQUIPMENT_CATALOG_DEFAULTS.heavy_pallet_robot;
    const rtr = EQUIPMENT_CATALOG_DEFAULTS.rack_transport_robot;
    const chg = EQUIPMENT_CATALOG_DEFAULTS.automatic_charging_station;
    const mpu = EQUIPMENT_CATALOG_DEFAULTS.mpu_pallet_rack;
    const pck = EQUIPMENT_CATALOG_DEFAULTS.outbound_picking_workstation;

    expect(evaluateRobotChargerCompatibility(hpr, chg).compatible).toBe(true);
    expect(evaluateRobotChargerCompatibility(rtr, chg).compatible).toBe(true);

    const cfg = cloneDefaultConfig();
    const structural = generateStructuralModel(cfg);
    const l00 = generateAutomationField(structural);
    const fw = generateStructuralFramework(structural, l00);
    const l02 = generateAutomationField(structural, {}, {
      floorId: 'L02',
      surfaceElevationFt: fw.secondFloorFflFt,
      excludeRects: fw.shafts.filter((s) => s.floorId === 'L02'),
    });

    const l00StNode = l00.nodes.find((n) => n.classification === 'ST')!;
    const l00RsNode = l00.nodes.find((n) => n.classification === 'RS')!;
    const l00HwNode = l00.nodes.find((n) => n.classification === 'HW')!;
    const l00BfNode = l00.nodes.find((n) => n.classification === 'BF')!;
    const l02StNode = l02.nodes.find((n) => n.classification === 'ST')!;

    // MPU rack allowed on L00 ST, forbidden on L02 ST, HW highway, and RS pillar zones
    expect(evaluateEquipmentNodePlacement(mpu, l00StNode, 'L00').compatible).toBe(true);
    expect(evaluateEquipmentNodePlacement(mpu, l02StNode, 'L02').compatible).toBe(false);
    expect(evaluateEquipmentNodePlacement(mpu, l00HwNode, 'L00').compatible).toBe(false);
    expect(evaluateEquipmentNodePlacement(mpu, l00RsNode, 'L00').compatible).toBe(false);

    // Picking workstation allowed on BF buffers, blocked on HW highways
    expect(evaluateEquipmentNodePlacement(pck, l00BfNode, 'L00').compatible).toBe(true);
    expect(evaluateEquipmentNodePlacement(pck, l00HwNode, 'L00').compatible).toBe(false);

    // Transport robot allowed on HW/TR/ST/BF across L02
    expect(evaluateEquipmentNodePlacement(rtr, l02StNode, 'L02').compatible).toBe(true);
  });
});
