import { describe, expect, it } from 'vitest';
import { DEFAULT_TRIDENT_CONFIG } from '../config/buildingConfig';
import { buildStorageRackModel } from './storageRackLibrary';
import {
  AMR_MODEL_KEYS,
  buildAmrRobotModel,
  evaluateAmrToRackCompatibility,
} from './amrRobotLibrary';

describe('Stage 04.2 — Autonomous Mobile Robot Engineering', () => {
  it('builds both original configurable AMR prototypes with 12 mechanical components and 3-tier LODs', () => {
    expect(AMR_MODEL_KEYS).toEqual(['heavy_pallet_amr', 'mobile_rack_amr']);

    for (const key of AMR_MODEL_KEYS) {
      const robot = buildAmrRobotModel(key);
      expect(robot.validationStatus).toContain('PRELIMINARY');
      expect(robot.mechanicalComponents).toHaveLength(12);
      expect(robot.lodCounts.far).toBeGreaterThan(0);
      expect(robot.lodCounts.medium).toBeGreaterThan(robot.lodCounts.far);
      expect(robot.lodCounts.close).toBeGreaterThan(robot.lodCounts.medium);

      // Sub-assembly separation enables articulated wheel spin, lift elevation, and status LED states
      expect(robot.geometry.close.chassis.length).toBeGreaterThan(0);
      expect(robot.geometry.close.liftPlatform.length).toBeGreaterThanOrEqual(4);
      expect(robot.geometry.close.leftWheel.length).toBeGreaterThanOrEqual(4);
      expect(robot.geometry.close.rightWheel.length).toBeGreaterThanOrEqual(4);
      expect(robot.geometry.close.statusLights.length).toBeGreaterThanOrEqual(4);
      expect(robot.geometry.labelsClose).toHaveLength(4);
    }
  });

  it('centers drive wheel sub-assemblies around local axle origin and respects floor clearance', () => {
    const hpr = buildAmrRobotModel('heavy_pallet_amr');
    const tireSpec = hpr.geometry.close.leftWheel[0];
    expect(tireSpec.pos).toEqual([0, 0, 0]);
    expect(hpr.geometry.driveWheelRadiusFt).toBeGreaterThan(0.15);
    expect(hpr.geometry.driveAxleHalfTrackFt).toBeGreaterThan(0.8);
    expect(hpr.geometry.driveAxleHalfTrackFt).toBeLessThan(hpr.params.widthFt / 2);

    // Every chassis/caster structural primitive stays at or above floor plane Y = 0
    for (const prim of hpr.geometry.close.chassis) {
      const halfY =
        prim.rot && Math.abs(prim.rot[2]) > 0.1 ? prim.scale[0] / 2 : prim.scale[1] / 2;
      expect(prim.pos[1] - halfY).toBeGreaterThanOrEqual(-1e-6);
    }
  });

  it('clamps parametric inputs within engineering limits and updates labels & envelopes', () => {
    const custom = buildAmrRobotModel('mobile_rack_amr', {
      robotId: 'TRD-L02-RTR-0042',
      widthFt: 99,
      liftHeightFt: 0.44,
      assumedPayloadLbs: 2800,
      travelSpeedFps: 8.5,
      batteryCapacityKwh: 3.6,
    });

    expect(custom.params.robotId).toBe('TRD-L02-RTR-0042');
    expect(custom.geometry.labelsClose.every((l) => l.code === 'TRD-L02-RTR-0042')).toBe(true);
    expect(custom.params.widthFt).toBe(custom.limits.widthFt.max);
    expect(custom.maxExtendedHeightFt).toBeCloseTo(custom.params.heightFt + 0.44, 2);
    expect(custom.grossMaxWeightLbs).toBe(custom.params.emptyWeightLbs + 2800);
    expect(custom.unloadedTurningEnvelopeFt).toBeCloseTo(
      Math.hypot(custom.params.widthFt, custom.params.depthFt) + 0.75,
      2,
    );
  });

  it('verifies full 2x3 robot-to-rack geometric compatibility matrix against MPU, MCU, and MSU racks', () => {
    const hpr = buildAmrRobotModel('heavy_pallet_amr');
    const rtr = buildAmrRobotModel('mobile_rack_amr');
    const mpu = buildStorageRackModel('mpu');
    const mcu = buildStorageRackModel('mcu');
    const msu = buildStorageRackModel('msu');

    // Heavy-Payload Pallet AMR (Model A): compatible with MPU only
    const hprMpu = evaluateAmrToRackCompatibility(hpr, mpu, DEFAULT_TRIDENT_CONFIG);
    const hprMcu = evaluateAmrToRackCompatibility(hpr, mcu, DEFAULT_TRIDENT_CONFIG);
    const hprMsu = evaluateAmrToRackCompatibility(hpr, msu, DEFAULT_TRIDENT_CONFIG);

    expect(hprMpu.compatible).toBe(true);
    expect(hprMpu.payloadMarginLbs).toBe(hpr.params.assumedPayloadLbs - mpu.grossLoadedWeightLbs);
    expect(hprMpu.loadedTurningEnvelopeFt).toBeGreaterThanOrEqual(hprMpu.unloadedTurningEnvelopeFt);
    expect(hprMpu.headroomMarginFt).toBeGreaterThan(5);

    expect(hprMcu.compatible).toBe(false);
    expect(hprMsu.compatible).toBe(false);

    // Mobile Rack Transportation AMR (Model B): compatible with MCU & MSU, rejects MPU
    const rtrMpu = evaluateAmrToRackCompatibility(rtr, mpu, DEFAULT_TRIDENT_CONFIG);
    const rtrMcu = evaluateAmrToRackCompatibility(rtr, mcu, DEFAULT_TRIDENT_CONFIG);
    const rtrMsu = evaluateAmrToRackCompatibility(rtr, msu, DEFAULT_TRIDENT_CONFIG);

    expect(rtrMcu.compatible).toBe(true);
    expect(rtrMsu.compatible).toBe(true);
    expect(rtrMpu.compatible).toBe(false);
    expect(rtrMpu.payloadMarginLbs).toBeLessThan(0);
  });

  it('detects payload, tunnel width, and lift stroke incompatibilities when parameters degrade', () => {
    const weakHpr = buildAmrRobotModel('heavy_pallet_amr', {
      assumedPayloadLbs: 2200,
      widthFt: 3.35,
      liftHeightFt: 0.16,
    });
    const mpu = buildStorageRackModel('mpu');
    const report = evaluateAmrToRackCompatibility(weakHpr, mpu, DEFAULT_TRIDENT_CONFIG);

    expect(report.compatible).toBe(false);
    const checkMap = new Map(report.checks.map((c) => [c.code, c.passed]));
    expect(checkMap.get('PAYLOAD')).toBe(false);
    expect(checkMap.get('TUNNEL_W')).toBe(false);
    expect(checkMap.get('LIFT_ENGAGE')).toBe(false);
  });
});
