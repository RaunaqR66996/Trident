import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ReserveAssetInspector } from '../components/ui/ReserveAssetInspector';
import {
  DEFAULT_RESERVE_STORAGE_CONFIG,
  RESERVE_AISLE_WIDTH_FT,
  buildReserveStorageModel,
} from './reserveStorageModel';

const DEFAULT_Z04_BOUNDS = {
  minX: -720,
  maxX: -500,
  minY: 0,
  maxY: 40,
  minZ: -430,
  maxZ: 430,
};

describe('Stage 05.2.3 — Reserve Storage & Replenishment Engineering (Z04)', () => {
  it('models all 8 storage/support systems strictly inside Z04 bounds without overlaps', () => {
    const model = buildReserveStorageModel(
      DEFAULT_Z04_BOUNDS,
      40,
      DEFAULT_RESERVE_STORAGE_CONFIG
    );

    expect(model.validation.allEightSystemsPresent).toBe(true);
    expect(model.validation.allBlocksWithinZ04Bounds).toBe(true);
    expect(model.validation.zeroBlockOverlaps).toBe(true);
    expect(model.blocks.length).toBe(10); // 7 storage systems + L00/L01/L02 replenishment buffers
    expect(model.systemBreakdown.map((r) => r.systemType)).toEqual([
      'SELECTIVE_PALLET',
      'DOUBLE_DEEP',
      'SLOW_MOVING',
      'SEASONAL_OVERFLOW',
      'FLOOR_BULK',
      'OVERSIZED',
      'REPLENISHMENT_BUFFER',
      'EMPTY_RACK_PALLET',
    ]);
  });

  it('assigns globally unique location IDs to every modeled storage position', () => {
    const model = buildReserveStorageModel(
      DEFAULT_Z04_BOUNDS,
      40,
      DEFAULT_RESERVE_STORAGE_CONFIG
    );

    expect(model.positions.length).toBeGreaterThan(1500);
    expect(model.validation.uniqueLocationIds).toBe(true);
    expect(model.validation.duplicateLocationIdCount).toBe(0);

    const uniqueCount = new Set(model.positions.map((p) => p.locationId)).size;
    expect(uniqueCount).toBe(model.positions.length);
    expect(model.positions[0].locationId).toMatch(
      /^TRD-Z04-[A-Z0-9]{3}-R\d{2}-B\d{2}-L\d{2}-P\d{2}$/
    );
  });

  it('separates Forklift, AMR, and Pedestrian traffic corridors with zero overlaps', () => {
    const model = buildReserveStorageModel(
      DEFAULT_Z04_BOUNDS,
      40,
      DEFAULT_RESERVE_STORAGE_CONFIG
    );

    const modes = new Set(model.trafficCorridors.map((c) => c.mode));
    expect(modes.has('FORKLIFT')).toBe(true);
    expect(modes.has('AMR')).toBe(true);
    expect(modes.has('PEDESTRIAN')).toBe(true);
    expect(model.validation.trafficModesSeparated).toBe(true);
    expect(model.validation.trafficOverlapCount).toBe(0);
  });

  it('establishes replenishment links from Z04 buffers into Z02 core L00, L01, and L02', () => {
    const model = buildReserveStorageModel(
      DEFAULT_Z04_BOUNDS,
      40,
      DEFAULT_RESERVE_STORAGE_CONFIG
    );

    expect(model.replenishmentInterfaces).toHaveLength(3);
    expect(model.replenishmentInterfaces.map((i) => i.targetFloorId)).toEqual([
      'L00',
      'L01',
      'L02',
    ]);
    expect(model.replenishmentInterfaces.map((i) => i.targetElevationFt)).toEqual([
      0, 27, 54,
    ]);
    expect(model.validation.replenishmentInterfacesCount).toBe(3);
  });

  it('scales storage capacity cleanly under parametric rack and fill/SKU configuration changes', () => {
    const base = buildReserveStorageModel(DEFAULT_Z04_BOUNDS, 40, {
      rackRows: 3,
      baysPerRow: 8,
      storageLevels: 4,
      positionsPerLevel: 2,
      rackDepth: 'single',
      aisleType: 'standard_counterbalance',
      rackFillPct: 50,
    });

    const dense = buildReserveStorageModel(DEFAULT_Z04_BOUNDS, 40, {
      rackRows: 6,
      baysPerRow: 12,
      storageLevels: 6,
      positionsPerLevel: 3,
      rackDepth: 'double',
      aisleType: 'vna_turret',
      rackFillPct: 90,
      skuAllocation: {
        A_FAST_PALLET: 60,
        B_MEDIUM_CASE: 15,
        C_SLOW_ARCHIVE: 10,
        SEASONAL_SURGE: 10,
        OVERSIZED_BULK: 5,
      },
    });

    expect(dense.blockById['TRD-Z04-BLK-SEL'].aisleWidthFt).toBe(
      RESERVE_AISLE_WIDTH_FT.vna_turret
    );
    expect(base.blockById['TRD-Z04-BLK-SEL'].aisleWidthFt).toBe(
      RESERVE_AISLE_WIDTH_FT.standard_counterbalance
    );
    expect(dense.summary.theoreticalPositions).toBeGreaterThan(
      base.summary.theoreticalPositions
    );
    expect(dense.summary.occupiedPositions).toBeGreaterThan(
      base.summary.occupiedPositions
    );
    expect(dense.summary.overallFillPct).toBeGreaterThan(base.summary.overallFillPct);
    expect(dense.validation.skuAllocationNormalizedPct).toBeCloseTo(100, 0);
  });

  it('safely fits all racks and lanes within narrow Z04 footprint constraints (80 ft width, 8 rows)', () => {
    const narrowZ04 = {
      minX: -580,
      maxX: -500,
      minY: 0,
      maxY: 40,
      minZ: -430,
      maxZ: 430,
    };
    const narrow = buildReserveStorageModel(narrowZ04, 40, {
      rackRows: 8,
      baysPerRow: 12,
    });

    expect(narrow.validation.allBlocksWithinZ04Bounds).toBe(true);
    expect(narrow.validation.zeroBlockOverlaps).toBe(true);
    expect(narrow.validation.trafficModesSeparated).toBe(true);
    expect(narrow.validation.uniqueLocationIds).toBe(true);
  });

  it('explicitly flags preliminary estimates as unverified load-bearing and operational capacity', () => {
    const model = buildReserveStorageModel(
      DEFAULT_Z04_BOUNDS,
      40,
      DEFAULT_RESERVE_STORAGE_CONFIG
    );

    expect(model.summary.isVerifiedLoadBearingCapacity).toBe(false);
    expect(model.summary.isVerifiedOperationalCapacity).toBe(false);
    expect(model.summary.disclaimer).toMatch(/NOT verified/i);
    expect(model.summary.usablePositions).toBeLessThanOrEqual(
      model.summary.theoreticalPositions
    );
    expect(model.summary.occupiedPositions).toBeLessThanOrEqual(
      model.summary.usablePositions
    );

    const selective = model.blockById['TRD-Z04-BLK-SEL'];
    expect(selective.isVerifiedLoadBearingCapacity).toBe(false);
    expect(selective.isVerifiedOperationalCapacity).toBe(false);

    const markup = renderToStaticMarkup(
      createElement(ReserveAssetInspector, {
        block: selective,
        onFocusBlock: () => undefined,
        onClose: () => undefined,
      })
    );
    expect(markup).toContain('TRD-Z04-BLK-SEL');
    expect(markup).toContain('Unverified Estimate');
    expect(markup).toContain('TRD-Z04-SEL-R01-B01-L01-P01');
  });
});
