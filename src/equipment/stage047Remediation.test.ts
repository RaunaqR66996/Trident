import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig, DEFAULT_TRIDENT_CONFIG } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import { buildStructuralValidationRegister } from '../model/structuralValidationRegister';
import { buildAmrRobotModel, evaluateAmrToRackCompatibility } from './amrRobotLibrary';
import { evaluateAmrBatteryChargeCycle } from './batteryChargingModel';
import { buildChargingMaintenanceModel } from './chargingMaintenanceLibrary';
import {
  DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  buildFacilityDeployment,
} from './facilityDeploymentEngine';
import { buildFloorNavigationEnvelope } from './navigationClearanceModel';
import { buildStorageRackModel } from './storageRackLibrary';

function buildFullFacilityFixture() {
  const config = cloneDefaultConfig();
  const model = generateStructuralModel(config);
  const initialL00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(model, initialL00);
  const l01Shafts = framework.shafts.filter((s) => s.floorId === 'L01');
  const l02Shafts = framework.shafts.filter((s) => s.floorId === 'L02');
  const l00 = generateAutomationField(model, undefined, {
    floorId: 'L00',
    excludeRects: l01Shafts,
  });
  const l01 = generateAutomationField(model, undefined, {
    floorId: 'L01',
    surfaceElevationFt: framework.firstFloorFflFt,
    excludeRects: l01Shafts,
  });
  const l02 = generateAutomationField(model, undefined, {
    floorId: 'L02',
    surfaceElevationFt: framework.secondFloorFflFt,
    excludeRects: l02Shafts,
  });
  const deployment = buildFacilityDeployment(
    model,
    framework,
    [l00, l01, l02],
    DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  );
  return { config, model, framework, fields: [l00, l01, l02] as const, deployment };
}

describe('Stage 04.7 — Engineering Compatibility Remediation', () => {
  it('validates 2x3 AMR-to-rack compatibility with open-ended Z-axis tunnel insertion and preserves real dimensions', () => {
    const hpr = buildAmrRobotModel('heavy_pallet_amr');
    const rtr = buildAmrRobotModel('mobile_rack_amr');
    const mpu = buildStorageRackModel('mpu');
    const mcu = buildStorageRackModel('mcu');
    const msu = buildStorageRackModel('msu');

    // Nominal dimensions must remain unshrunk
    expect(hpr.params.widthFt).toBe(3.1);
    expect(hpr.params.depthFt).toBe(3.8);
    expect(hpr.params.heightFt).toBe(1.35);
    expect(rtr.params.widthFt).toBe(2.5);
    expect(rtr.params.depthFt).toBe(3.1);
    expect(mpu.params.widthFt).toBe(4.0);
    expect(mpu.params.depthFt).toBe(4.0);
    expect(mcu.params.depthFt).toBe(3.8);
    expect(msu.params.depthFt).toBe(3.6);

    // Heavy Pallet AMR × MPU: compatible via open-ended Z-axis pass-through, enclosed inter-post span is negative
    const hprMpu = evaluateAmrToRackCompatibility(hpr, mpu, DEFAULT_TRIDENT_CONFIG);
    expect(hprMpu.compatible).toBe(true);
    expect(hprMpu.insertionMode).toBe('open_ended_z_axis');
    expect(hprMpu.sideEntryAllowed).toBe(false);
    expect(hprMpu.canRotateUnliftedUnderRack).toBe(false);
    expect(hprMpu.tunnelDepthEnclosedMarginFt).toBeLessThan(0); // 3.52 - 3.80 = -0.28 ft
    expect(hprMpu.openPassThroughDepthMarginFt).toBeCloseTo(0.2, 2); // 4.00 - 3.80 = +0.20 ft
    expect(hprMpu.liftInterfaceAligned).toBe(true);
    expect(hprMpu.checks.find((c) => c.code === 'INSERTION_DEPTH')?.passed).toBe(true);
    expect(hprMpu.checks.find((c) => c.code === 'LIFT_INTERFACE')?.passed).toBe(true);

    // Mobile Rack AMR × MCU & MSU
    const rtrMcu = evaluateAmrToRackCompatibility(rtr, mcu, DEFAULT_TRIDENT_CONFIG);
    const rtrMsu = evaluateAmrToRackCompatibility(rtr, msu, DEFAULT_TRIDENT_CONFIG);
    expect(rtrMcu.compatible).toBe(true);
    expect(rtrMcu.liftInterfaceAligned).toBe(true);
    expect(rtrMsu.compatible).toBe(true);
    expect(rtrMsu.liftInterfaceAligned).toBe(true);

    // Cross-family incompatibilities cleanly rejected
    expect(evaluateAmrToRackCompatibility(hpr, mcu, DEFAULT_TRIDENT_CONFIG).compatible).toBe(false);
    expect(evaluateAmrToRackCompatibility(hpr, msu, DEFAULT_TRIDENT_CONFIG).compatible).toBe(false);
    expect(evaluateAmrToRackCompatibility(rtr, mpu, DEFAULT_TRIDENT_CONFIG).compatible).toBe(false);
  });

  it('verifies zero 3D close-LOD primitive collisions inside under-ride tunnels (including MPU knee-gussets)', () => {
    const pairs = [
      { amr: buildAmrRobotModel('heavy_pallet_amr'), rack: buildStorageRackModel('mpu') },
      { amr: buildAmrRobotModel('mobile_rack_amr'), rack: buildStorageRackModel('mcu') },
      { amr: buildAmrRobotModel('mobile_rack_amr'), rack: buildStorageRackModel('msu') },
    ];

    for (const { amr, rack } of pairs) {
      const amrHalfW = amr.params.widthFt / 2;
      const amrHalfD = amr.params.depthFt / 2;
      const amrMaxY = amr.params.heightFt;

      for (const prim of rack.geometry.close) {
        // Approximate rotated half-extents conservatively via trig projection
        const [rx, ry, rz] = prim.rot ?? [0, 0, 0];
        const [sx, sy, sz] = prim.scale;
        const hx =
          (Math.abs(Math.cos(rz)) * sx + Math.abs(Math.sin(rz)) * sy) * 0.5;
        const hy =
          (Math.abs(Math.sin(rz)) * sx +
            Math.abs(Math.cos(rz) * Math.cos(rx)) * sy +
            Math.abs(Math.sin(rx)) * sz) *
          0.5;
        const hz =
          (Math.abs(Math.sin(rx)) * sy +
            Math.abs(Math.cos(rx) * Math.cos(ry)) * sz +
            Math.abs(Math.sin(ry)) * sx) *
          0.5;

        const minX = prim.pos[0] - hx;
        const maxX = prim.pos[0] + hx;
        const minY = prim.pos[1] - hy;
        const maxY = prim.pos[1] + hy;
        const minZ = prim.pos[2] - hz;
        const maxZ = prim.pos[2] + hz;

        const overlapsX = maxX > -amrHalfW + 1e-4 && minX < amrHalfW - 1e-4;
        const overlapsY = maxY > 0.05 && minY < amrMaxY - 1e-4;
        const overlapsZ = maxZ > -amrHalfD + 1e-4 && minZ < amrHalfD - 1e-4;

        expect(
          overlapsX && overlapsY && overlapsZ,
          `${rack.modelCode} primitive @ [${prim.pos.join(',')}] scale [${prim.scale.join(',')}] overlaps docked ${amr.modelCode}`,
        ).toBe(false);
      }
    }
  });

  it('models battery energy and charge acceptance separately per AMR family with configurable efficiency and SoC limits', () => {
    // HPR-4000 @ 9.6 kW for 15 min (88% efficiency, 20-85% SoC window, 1.5C = 7.20 kW max acceptance)
    const hprCycle = evaluateAmrBatteryChargeCycle('heavy_pallet_amr', 9.6, 15);
    expect(hprCycle.theoreticalEnergyInputKwh).toBeCloseTo(2.4, 3);
    expect(hprCycle.postEfficiencyInputKwh).toBeCloseTo(2.112, 3);
    expect(hprCycle.limitingFactor).toBe('bms_acceptance_rate');
    expect(hprCycle.effectiveAcceptancePowerKw).toBeCloseTo(7.2, 2);
    expect(hprCycle.actualChargeAcceptedKwh).toBeCloseTo(1.8, 3);
    expect(hprCycle.actualChargeAcceptedKwh).toBeLessThan(hprCycle.theoreticalEnergyInputKwh);
    expect(hprCycle.actualSocGainPct).toBeCloseTo(37.5, 1);

    // RTR-2000 @ 7.2 kW for 15 min (90% efficiency, 20-85% SoC window, 1.5C = 3.60 kW max acceptance)
    const rtrCycle = evaluateAmrBatteryChargeCycle('mobile_rack_amr', 7.2, 15);
    expect(rtrCycle.theoreticalEnergyInputKwh).toBeCloseTo(1.8, 3);
    expect(rtrCycle.limitingFactor).toBe('bms_acceptance_rate');
    expect(rtrCycle.actualChargeAcceptedKwh).toBeCloseTo(0.9, 3);
    expect(rtrCycle.actualSocGainPct).toBeCloseTo(37.5, 1);

    // Configurable SoC window cap (40-65% = 25% of 2.40 kWh = 0.60 kWh max)
    const cappedRtr = evaluateAmrBatteryChargeCycle('mobile_rack_amr', 7.2, 30, {
      minSocPct: 40,
      maxSocPct: 65,
      chargingEfficiency: 0.85,
    });
    expect(cappedRtr.limitingFactor).toBe('soc_window_ceiling');
    expect(cappedRtr.actualChargeAcceptedKwh).toBeCloseTo(0.6, 3);

    // Dual-fleet charging model returns both AMR families independently
    const multi = buildChargingMaintenanceModel('multi_charging_zone', {
      robotCompatibility: 'dual_fleet',
      chargingPowerKw: 7.2,
      chargingDurationMin: 15,
    });
    expect(multi.validation.activeFamilyBatteryModels).toHaveLength(2);
    expect(multi.validation.theoreticalEnergyInputKwh).toBeGreaterThan(
      multi.validation.actualChargeAcceptedKwh,
    );
  });

  it('distinguishes straight-line vs rotational corridors, carves dedicated turning zones, and reconciles storage capacity', () => {
    const { config, fields, deployment } = buildFullFacilityFixture();

    // All three floors share identical pre-deployment shaft exclusion count (64 shaft RS nodes)
    expect(fields[0].totalCounts.ST).toBe(fields[1].totalCounts.ST);
    expect(fields[1].totalCounts.ST).toBe(fields[2].totalCounts.ST);
    expect(fields[0].validation.crossModuleHighwayContinuity).toBe(true);
    expect(fields[0].validation.boundarySeamsConnected).toBe(85);

    const hpr = buildAmrRobotModel('heavy_pallet_amr');
    const rtr = buildAmrRobotModel('mobile_rack_amr');
    const mpu = buildStorageRackModel('mpu');
    const envL00 = buildFloorNavigationEnvelope('L00', mpu, hpr, config);
    expect(envL00.straightLine.compatible).toBe(true);
    expect(envL00.rotational.bareCorridorRotationAllowed).toBe(false);
    expect(envL00.rotational.dedicatedTurningZonesRequired).toBe(true);

    // Verify RTR/MCU envelope distinguishes straight vs rotational
    const envL01 = buildFloorNavigationEnvelope('L01', buildStorageRackModel('mcu'), rtr, config);
    expect(envL01.straightLine.compatible).toBe(true);
    expect(envL01.rotational.bareCorridorRotationAllowed).toBe(false);

    for (const floorId of ['L00', 'L01', 'L02'] as const) {
      const f = deployment.floors[floorId];
      expect(f.turningZones.length).toBeGreaterThan(100);
      expect(f.availableRackPositions).toBeGreaterThan(5_000);

      // Exact mutually-exclusive storage slot accounting identity
      const sumExclusions =
        f.excludedByStationsNodes +
        f.excludedByTurningZonesNodes +
        f.excludedByShaftHandoverNodes +
        f.excludedByMaintenanceAccessNodes;
      expect(f.availableRackPositions).toBe(f.baselineStorageNodes - sumExclusions);

      // Zero placed racks violate any dedicated turning zone (accumulate violations so test stays fast)
      let turningViolations = 0;
      for (const rk of f.racks) {
        for (const tz of f.turningZones) {
          const dx = Math.max(0, Math.abs(tz.worldX - rk.worldX) - rk.widthFt / 2);
          const dz = Math.max(0, Math.abs(tz.worldZ - rk.worldZ) - rk.depthFt / 2);
          if (Math.hypot(dx, dz) < tz.requiredClearRadiusFt - 1e-4) {
            turningViolations += 1;
          }
        }
      }
      expect(turningViolations).toBe(0);

      // Non-overlapping area breakdown & explicit capacity tier separation
      expect(
        f.areaBreakdown.supportStationsSqFt + f.areaBreakdown.remainingUsableStorageSqFt,
      ).toBeLessThanOrEqual(f.areaBreakdown.grossFloorSqFt);
      expect(f.areaBreakdown.rackSteelFootprintSqFt).toBeLessThanOrEqual(
        f.areaBreakdown.occupiedStorageCellSqFt,
      );
      expect(f.capacityTiers.simulatedCapacity).toBeNull();
      expect(f.capacityTiers.independentlyValidatedCapacity).toBeNull();
    }

    expect(deployment.summary.capacityTiers.independentlyValidatedCapacity).toBeNull();
  });

  it('produces the 9-topic structural validation register without claiming PE certification', () => {
    const { model, framework, deployment } = buildFullFacilityFixture();
    const register = buildStructuralValidationRegister(model, framework, deployment);

    expect(register.certificationClaimed).toBe(false);
    expect(register.certificationDisclaimer).toContain('NO structural PE certification');
    expect(register.items).toHaveLength(9);
    expect(register.items.map((i) => i.id)).toEqual([
      'STR-01',
      'STR-02',
      'STR-03',
      'STR-04',
      'STR-05',
      'STR-06',
      'STR-07',
      'STR-08',
      'STR-09',
    ]);
    for (const item of register.items) {
      expect(item.certificationClaim).toBe(false);
      expect(item.status).toBe('UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY');
    }
    const str09 = register.items.find((i) => i.id === 'STR-09')!;
    expect(str09.calculatedDemandSummary).toContain('0.0 ft allowance for roof framing');
  });
});
