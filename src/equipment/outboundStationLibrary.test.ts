import { describe, expect, it } from 'vitest';
import { DEFAULT_TRIDENT_CONFIG } from '../config/buildingConfig';
import {
  OUTBOUND_STATION_KEYS,
  buildOutboundStationModel,
} from './outboundStationLibrary';

describe('Stage 04.4 — Outbound Station Engineering', () => {
  it('builds all three outbound fulfillment station prototypes with distinct subsystems, 3-tier LODs, and single-lane barcodes', () => {
    expect(OUTBOUND_STATION_KEYS).toEqual([
      'pallet_outbound',
      'case_picking',
      'each_picking',
    ]);

    const expectedLevels = {
      pallet_outbound: 'L00',
      case_picking: 'L01',
      each_picking: 'L02',
    } as const;

    for (const key of OUTBOUND_STATION_KEYS) {
      const station = buildOutboundStationModel(key, {}, DEFAULT_TRIDENT_CONFIG);
      expect(station.levelId).toBe(expectedLevels[key]);
      expect(station.validationStatus).toContain('PRELIMINARY');
      expect(station.stationSubsystems.length).toBeGreaterThanOrEqual(5);
      expect(station.commonComponents.length).toBe(8);

      // 3-tier LOD progression
      expect(station.lodCounts.far).toBeGreaterThan(0);
      expect(station.lodCounts.medium).toBeGreaterThan(station.lodCounts.far);
      expect(station.lodCounts.close).toBeGreaterThan(station.lodCounts.medium);

      // Single-lane approach, queue, presentation, and departure barcodes share exact centerline Z
      const roles = new Set(station.navPositions.map((n) => n.role));
      expect(roles).toEqual(new Set(['approach', 'queue', 'presentation', 'departure']));
      for (const n of station.navPositions) {
        expect(n.pos[2]).toBeCloseTo(station.robotLaneZ, 5);
      }

      // Every primitive sits at or above finished concrete floor Y = 0
      for (const prim of station.geometry.close) {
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

  it('validates rack presentation geometry, robot turning clearances, and operator circulation separation across L00, L01, and L02', () => {
    const l00 = buildOutboundStationModel('pallet_outbound', {}, DEFAULT_TRIDENT_CONFIG);
    const l01 = buildOutboundStationModel('case_picking', {}, DEFAULT_TRIDENT_CONFIG);
    const l02 = buildOutboundStationModel('each_picking', {}, DEFAULT_TRIDENT_CONFIG);

    for (const station of [l00, l01, l02]) {
      expect(station.validation.passed).toBe(true);
      expect(station.validation.singleLaneVerified).toBe(true);
      expect(station.validation.zonesSeparated).toBe(true);
      expect(station.validation.aisleTurningMarginFt).toBeGreaterThanOrEqual(0.5);
      expect(station.validation.operatorBarrierClearanceFt).toBeGreaterThanOrEqual(0.25);
      expect(station.validation.robotSweepBounds.maxZ).toBeLessThan(
        station.validation.operatorZoneBounds.minZ,
      );
      expect(station.amrRackCompatibility.compatible).toBe(true);
    }

    // L02 has Pick-to-Light cubby positions populated
    expect(l02.geometry.ptlPositions.length).toBeGreaterThanOrEqual(6);
  });

  it('updates queue capacity and catches aisle/circulation/footprint constraint failures cleanly', () => {
    const undersized = buildOutboundStationModel(
      'case_picking',
      {
        stationId: 'OUT-L01-TIGHT',
        robotAisleWidthFt: 5.25,
        operatorZoneDepthFt: 4.5,
        queueCapacity: 4,
        stationWidthFt: 40,
      },
      DEFAULT_TRIDENT_CONFIG,
    );

    expect(undersized.params.stationId).toBe('OUT-L01-TIGHT');
    expect(undersized.navPositions.filter((n) => n.role === 'queue')).toHaveLength(4);
    expect(undersized.validation.passed).toBe(false);

    const checkMap = new Map(undersized.validation.checks.map((c) => [c.code, c.passed]));
    expect(checkMap.get('ROBOT_TURN_CLEAR')).toBe(false);
    expect(checkMap.get('OP_SEPARATION')).toBe(false);
    expect(checkMap.get('OP_CIRCULATION')).toBe(false);
    expect(checkMap.get('SINGLE_LANE_NAV')).toBe(false);
  });
});
