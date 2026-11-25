import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import {
  formatFeetInches,
  generateAxisPositions,
  generateStructuralModel,
  indexToGridLetters,
} from './structuralModel';

describe('Project Trident Structural Model', () => {
  it('generates default 100x100 ft structural bays (50 bays, 66 columns) across 1000x500 ft footprint', () => {
    const model = generateStructuralModel(cloneDefaultConfig());

    expect(model.footprintAreaSqFt).toBe(500_000);
    expect(model.plannedGrossFloorAreaSqFt).toBe(1_500_000);
    expect(model.xLines).toHaveLength(11);
    expect(model.yLines).toHaveLength(6);
    expect(model.baysX).toBe(10);
    expect(model.baysY).toBe(5);
    expect(model.baysX * model.baysY).toBe(50);
    expect(model.isUniformGridX).toBe(true);
    expect(model.isUniformGridY).toBe(true);
    expect(model.columns).toHaveLength(66);

    expect(model.xLines[0].label).toBe('1');
    expect(model.xLines[10].label).toBe('11');
    expect(model.yLines[0].label).toBe('A');
    expect(model.yLines[5].label).toBe('F');
  });

  it('supports 50x50 ft parametric grid (231 columns) with exact alignment and unique IDs', () => {
    const cfg = cloneDefaultConfig();
    cfg.grid.spacingXFt = 50;
    cfg.grid.spacingYFt = 50;
    const model = generateStructuralModel(cfg);

    expect(model.columns).toHaveLength(231);
    expect(model.validation.allIdsUnique).toBe(true);
    expect(model.validation.columnCountMatchesGrid).toBe(true);
    expect(model.validation.allAlignedToGrid).toBe(true);
    expect(model.validation.allWithinFootprint).toBe(true);
    expect(model.validation.tributaryAreaMatchesFootprint).toBe(true);

    const nw = model.columnById.get('A-01');
    const ne = model.columnById.get('A-21');
    const sw = model.columnById.get('K-01');
    const se = model.columnById.get('K-21');
    const center = model.columnById.get('F-11');

    expect(nw).toMatchObject({ worldX: -500, worldZ: -250, role: 'Corner', tributaryAreaSqFt: 625 });
    expect(ne).toMatchObject({ worldX: 500, worldZ: -250, role: 'Corner', tributaryAreaSqFt: 625 });
    expect(sw).toMatchObject({ worldX: -500, worldZ: 250, role: 'Corner', tributaryAreaSqFt: 625 });
    expect(se).toMatchObject({ worldX: 500, worldZ: 250, role: 'Corner', tributaryAreaSqFt: 625 });
    expect(center).toMatchObject({ worldX: 0, worldZ: 0, role: 'Interior', tributaryAreaSqFt: 2500 });
  });

  it('computes datum, slab, foundation, and column elevations accurately', () => {
    const model = generateStructuralModel(cloneDefaultConfig());
    expect(model.elevations).toEqual({
      datumFt: 0,
      topOfSlabFt: 0,
      bottomOfSlabFt: -1,
      bottomOfFoundationFt: -5,
      topOfColumnsFt: 72,
    });

    for (const col of model.columns) {
      expect(col.worldX).toBeGreaterThanOrEqual(-500);
      expect(col.worldX).toBeLessThanOrEqual(500);
      expect(col.worldZ).toBeGreaterThanOrEqual(-250);
      expect(col.worldZ).toBeLessThanOrEqual(250);
      expect(col.widthXFt).toBe(3);
      expect(col.depthYFt).toBe(3);
      expect(col.heightFt).toBe(72);
      expect(col.baseElevationFt).toBe(model.elevations.topOfSlabFt);
      expect(col.centerYFt).toBe(36);
      expect(col.topElevationFt).toBe(72);
    }
  });

  it('updates parametrically for non-divisible spans and large row indices', () => {
    const cfg = cloneDefaultConfig();
    cfg.building.lengthFt = 1025;
    cfg.grid.spacingXFt = 50;
    cfg.grid.spacingYFt = 25;

    const model = generateStructuralModel(cfg);
    expect(model.xLines[model.xLines.length - 1].planPositionFt).toBe(1025);
    expect(model.isUniformGridX).toBe(false);
    expect(model.isUniformGridY).toBe(true);
    expect(model.validation.allIdsUnique).toBe(true);
    expect(model.validation.allAlignedToGrid).toBe(true);
    expect(model.validation.tributaryAreaMatchesFootprint).toBe(true);

    expect(indexToGridLetters(0)).toBe('A');
    expect(indexToGridLetters(25)).toBe('Z');
    expect(indexToGridLetters(26)).toBe('AA');
    expect(indexToGridLetters(27)).toBe('AB');
    expect(generateAxisPositions(120, 50)).toEqual([0, 50, 100, 120]);
  });

  it('formats architectural feet-and-inches labels cleanly', () => {
    expect(formatFeetInches(1000)).toBe(`1,000'-0"`);
    expect(formatFeetInches(50)).toBe(`50'-0"`);
    expect(formatFeetInches(0, true)).toBe(`+0'-0"`);
    expect(formatFeetInches(-5, true)).toBe(`-5'-0"`);
    expect(formatFeetInches(2.5)).toBe(`2'-6"`);
  });
});
