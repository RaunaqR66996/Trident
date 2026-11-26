import { describe, expect, it } from 'vitest';
import { DEFAULT_TRIDENT_CONFIG } from '../config/buildingConfig';
import {
  CHARGING_MAINTENANCE_KEYS,
  buildChargingMaintenanceModel,
} from './chargingMaintenanceLibrary';

describe('Stage 04.5 — Charging and Maintenance Engineering', () => {
  it('builds all six conceptual charging and maintenance equipment models with 3-tier LODs and off-highway barcodes', () => {
    expect(CHARGING_MAINTENANCE_KEYS).toEqual([
      'auto_charging_dock',
      'multi_charging_zone',
      'robot_maintenance_bay',
      'robot_recovery_staging',
      'offline_robot_parking',
      'engineering_diagnostic_ws',
    ]);

    for (const key of CHARGING_MAINTENANCE_KEYS) {
      const model = buildChargingMaintenanceModel(key, {}, DEFAULT_TRIDENT_CONFIG);
      expect(model.validationStatus).toContain('PRELIMINARY');
      expect(model.validation.ratioStatusDisclaimer).toContain('NOT finalized');
      expect(model.featuredComponents.length).toBeGreaterThanOrEqual(5);

      // 3-tier LOD count progression
      expect(model.lodCounts.far).toBeGreaterThan(0);
      expect(model.lodCounts.medium).toBeGreaterThan(model.lodCounts.far);
      expect(model.lodCounts.close).toBeGreaterThan(model.lodCounts.medium);

      // Required dock navigation barcode roles (approach, queue, dock, departure)
      const roles = new Set(model.navPositions.map((n) => n.role));
      expect(roles).toEqual(new Set(['approach', 'queue', 'dock', 'departure']));

      // Every primitive stays on or above floor plane Y = 0
      for (const prim of model.geometry.close) {
        let halfY = prim.scale[1] / 2;
        if (prim.rot) {
          if (Math.abs(prim.rot[2]) > 0.4) {
            halfY = prim.scale[0] / 2;
          } else if (Math.abs(prim.rot[0]) > 0.4) {
            halfY = prim.scale[2] / 2;
          }
        }
        expect(prim.pos[1] - halfY).toBeGreaterThanOrEqual(-1e-6);
      }
    }
  });

  it('keeps charging queues separated from main highways and verifies dock contact alignment across all models', () => {
    for (const key of CHARGING_MAINTENANCE_KEYS) {
      const model = buildChargingMaintenanceModel(key, {}, DEFAULT_TRIDENT_CONFIG);
      expect(model.validation.passed).toBe(true);
      expect(model.validation.queueSeparatedFromHighway).toBe(true);
      expect(model.validation.highwayClearanceFt).toBeGreaterThanOrEqual(1.5);
      expect(model.validation.contactHeightFt).toBeCloseTo(
        model.pairedAmr.params.groundClearanceFt + 0.16,
        2,
      );
      expect(model.geometry.contactInterfacePos[1]).toBeCloseTo(
        model.validation.contactHeightFt,
        2,
      );
    }
  });

  it('supports distributed vs consolidated charger layouts and flags undersized highway offsets', () => {
    const distributed = buildChargingMaintenanceModel(
      'multi_charging_zone',
      {
        chargerQuantity: 4,
        distributionMode: 'distributed_pods',
        chargingPowerKw: 9.6,
        chargingDurationMin: 20,
        robotCompatibility: 'mobile_rack_amr',
        queueCapacity: 4,
      },
      DEFAULT_TRIDENT_CONFIG,
    );
    const consolidated = buildChargingMaintenanceModel(
      'multi_charging_zone',
      {
        chargerQuantity: 4,
        distributionMode: 'consolidated_bank',
      },
      DEFAULT_TRIDENT_CONFIG,
    );

    expect(distributed.zoneWidthFt).toBeGreaterThan(consolidated.zoneWidthFt);
    expect(distributed.dockPitchFt).toBeGreaterThan(consolidated.dockPitchFt);
    expect(distributed.navPositions.filter((n) => n.role === 'dock')).toHaveLength(4);
    expect(distributed.navPositions.filter((n) => n.role === 'queue')).toHaveLength(4);
    expect(distributed.validation.connectedPowerKw).toBeCloseTo(38.4, 1);

    // Reducing highwayOffsetFt below safe threshold triggers HIGHWAY_SEP FAIL
    const tightHighway = buildChargingMaintenanceModel(
      'auto_charging_dock',
      { highwayOffsetFt: 4.5 },
      DEFAULT_TRIDENT_CONFIG,
    );
    expect(tightHighway.validation.passed).toBe(false);
    const checkMap = new Map(tightHighway.validation.checks.map((c) => [c.code, c.passed]));
    expect(checkMap.get('HIGHWAY_SEP')).toBe(false);
  });
});
