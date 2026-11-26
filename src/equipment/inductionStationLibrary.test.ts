import { describe, expect, it } from 'vitest';
import { DEFAULT_TRIDENT_CONFIG } from '../config/buildingConfig';
import {
  INDUCTION_STATION_KEYS,
  buildInductionStationModel,
} from './inductionStationLibrary';

describe('Stage 04.3 — Induction Station Engineering', () => {
  it('builds all three configurable inbound station levels with 13 physical components and 6 nav barcode roles', () => {
    expect(INDUCTION_STATION_KEYS).toEqual([
      'pallet_induction',
      'case_induction',
      'each_induction',
    ]);

    const expectedLevels = {
      pallet_induction: 'L00',
      case_induction: 'L01',
      each_induction: 'L02',
    } as const;

    for (const key of INDUCTION_STATION_KEYS) {
      const station = buildInductionStationModel(key, {}, DEFAULT_TRIDENT_CONFIG);
      expect(station.levelId).toBe(expectedLevels[key]);
      expect(station.validationStatus).toContain('PRELIMINARY');
      expect(station.physicalComponents).toHaveLength(13);

      // 3-tier LOD counts strictly increase
      expect(station.lodCounts.far).toBeGreaterThan(0);
      expect(station.lodCounts.medium).toBeGreaterThan(station.lodCounts.far);
      expect(station.lodCounts.close).toBeGreaterThan(station.lodCounts.medium);

      // Verify all 6 required navigation position categories exist
      const roles = new Set(station.navPositions.map((n) => n.role));
      expect(roles).toEqual(
        new Set([
          'approach',
          'queue',
          'presentation',
          'departure',
          'empty_buffer',
          'loaded_buffer',
        ]),
      );

      // Verify every structural primitive respects floor datum Y >= 0 (accounting for X/Z rotated rollers/E-stops)
      for (const prim of station.geometry.close) {
        let halfY = prim.scale[1] / 2;
        if (prim.rot) {
          if (Math.abs(prim.rot[0]) > 0.4 || Math.abs(prim.rot[2]) > 0.4) {
            halfY = prim.scale[2] / 2;
          }
        }
        expect(prim.pos[1] - halfY).toBeGreaterThanOrEqual(-1e-6);
      }
    }
  });

  it('validates loaded robot turning clearance and operator/robot zone separation across L00, L01, and L02', () => {
    for (const key of INDUCTION_STATION_KEYS) {
      const station = buildInductionStationModel(key, {}, DEFAULT_TRIDENT_CONFIG);
      expect(station.validation.passed).toBe(true);
      expect(station.validation.zonesSeparated).toBe(true);
      expect(station.validation.aisleTurningMarginFt).toBeGreaterThanOrEqual(0.5);
      expect(station.validation.operatorBarrierClearanceFt).toBeGreaterThanOrEqual(0.25);
      expect(station.validation.robotSweepBounds.maxZ).toBeLessThan(
        station.validation.operatorZoneBounds.minZ,
      );
      expect(station.amrRackCompatibility.compatible).toBe(true);
    }
  });

  it('updates navigation barcodes and triggers clearance alerts when aisle or footprint is undersized', () => {
    const custom = buildInductionStationModel(
      'case_induction',
      {
        stationId: 'IND-L01-CUSTOM',
        robotAisleWidthFt: 5.5,
        queueCapacity: 4,
        emptyBufferSlots: 3,
        loadedBufferSlots: 3,
        stationWidthFt: 40,
      },
      DEFAULT_TRIDENT_CONFIG,
    );

    expect(custom.params.stationId).toBe('IND-L01-CUSTOM');
    expect(custom.navPositions.filter((n) => n.role === 'queue')).toHaveLength(4);
    expect(custom.navPositions.filter((n) => n.role === 'empty_buffer')).toHaveLength(3);
    expect(custom.navPositions.filter((n) => n.role === 'loaded_buffer')).toHaveLength(3);
    expect(custom.validation.passed).toBe(false);

    const checkMap = new Map(custom.validation.checks.map((c) => [c.code, c.passed]));
    expect(checkMap.get('TURN_CLEAR')).toBe(false);
    expect(checkMap.get('OP_SEPARATION')).toBe(false);
    expect(checkMap.get('QUEUE_FIT')).toBe(false);
  });
});
