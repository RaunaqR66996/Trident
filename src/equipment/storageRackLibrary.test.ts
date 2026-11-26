import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralModel } from '../model/structuralModel';
import {
  buildStorageRackModel,
  DEFAULT_RACK_PARAMS,
  STORAGE_RACK_FAMILIES,
  validateRackAgainstStorageGrid,
} from './storageRackLibrary';

describe('Project Trident Stage 04.1 — Storage Rack Engineering', () => {
  it('constructs MPU, MCU, and MSU rack families with full mechanical specs, unique IDs, and 3-tier LODs', () => {
    expect(STORAGE_RACK_FAMILIES).toEqual(['mpu', 'mcu', 'msu']);

    for (const family of STORAGE_RACK_FAMILIES) {
      const model = buildStorageRackModel(family);
      expect(model.validationStatus).toContain('PRELIMINARY');
      expect(model.params.rackId).toMatch(/^TRD-L0[012]-M[PC]U-0001$|^TRD-L02-MSU-0001$/);
      expect(model.totalCompartments).toBe(
        model.params.shelfCount * model.params.compartmentsPerShelf,
      );
      expect(model.grossLoadedWeightLbs).toBe(
        model.params.emptyWeightLbs + model.params.assumedPayloadLbs,
      );
      expect(model.operatingFootprintFt.areaSqFt).toBeGreaterThan(0);
      expect(model.loadedTurningEnvelopeFt).toBeGreaterThan(model.emptyTurningEnvelopeFt);
      expect(model.underRideTunnelFt.clearHeightFt).toBe(model.params.groundClearanceFt);

      // Strict 3-tier LOD reduction for both empty and loaded modes
      expect(model.lodCounts.empty.far).toBeLessThan(model.lodCounts.empty.medium);
      expect(model.lodCounts.empty.medium).toBeLessThan(model.lodCounts.empty.close);
      expect(model.lodCounts.loaded.far).toBeLessThan(model.lodCounts.loaded.medium);
      expect(model.lodCounts.loaded.medium).toBeLessThan(model.lodCounts.loaded.close);
      expect(model.lodCounts.loaded.close).toBeGreaterThan(model.lodCounts.empty.close);
    }

    // All close-LOD primitives rest cleanly on or above the slab (minY >= 0)
    for (const family of STORAGE_RACK_FAMILIES) {
      const m = buildStorageRackModel(family);
      for (const p of [...m.geometry.close, ...m.geometry.inventoryClose]) {
        expect(p.pos[1] - p.scale[1] / 2).toBeGreaterThanOrEqual(-0.001);
      }
    }
  });

  it('recomputes shelves, compartments, labels, footprints, and loaded turning envelopes dynamically', () => {
    const msuCustom = buildStorageRackModel('msu', {
      rackId: 'custom-msu-99',
      widthFt: 4.0,
      depthFt: 4.0,
      heightFt: 10.0,
      shelfCount: 8,
      compartmentsPerShelf: 5,
      emptyWeightLbs: 260,
      assumedPayloadLbs: 1200,
      groundClearanceFt: 1.35,
    });

    expect(msuCustom.params.rackId).toBe('CUSTOM-MSU-99');
    expect(msuCustom.totalCompartments).toBe(40);
    expect(msuCustom.grossLoadedWeightLbs).toBe(1460);
    expect(msuCustom.geometry.labelsClose).toHaveLength(40);
    expect(msuCustom.underRideTunnelFt.clearHeightFt).toBe(1.35);

    const baseMsu = buildStorageRackModel('msu', DEFAULT_RACK_PARAMS.msu);
    expect(msuCustom.operatingFootprintFt.areaSqFt).toBeGreaterThan(
      baseMsu.operatingFootprintFt.areaSqFt,
    );
    expect(msuCustom.loadedTurningEnvelopeFt).toBeGreaterThan(baseMsu.loadedTurningEnvelopeFt);
  });

  it('validates geometric compatibility against the Phase 01 storage barcode grid across L00-L02', () => {
    const config = cloneDefaultConfig();
    const structural = generateStructuralModel(config);
    const groundField = generateAutomationField(structural);
    const sampleStNode = groundField.nodes.find((n) => n.classification === 'ST')!;

    for (const family of STORAGE_RACK_FAMILIES) {
      const rack = buildStorageRackModel(family);
      const report = validateRackAgainstStorageGrid(rack, config);

      expect(report.compatible).toBe(true);
      expect(report.cellPitchXFt).toBe(sampleStNode.cellWidthFt);
      expect(report.cellPitchZFt).toBe(sampleStNode.cellDepthFt);
      expect(report.clearanceMarginXFt).toBeGreaterThan(0);
      expect(report.clearanceMarginZFt).toBeGreaterThan(0);
      expect(report.checks.every((c) => c.passed)).toBe(true);
    }

    // Oversized MPU width exceeds 5.0 ft cell pitch after 1.0 ft clearance
    const oversizedMpu = buildStorageRackModel('mpu', { widthFt: 4.6 });
    const clashX = validateRackAgainstStorageGrid(oversizedMpu, config);
    expect(clashX.compatible).toBe(false);
    expect(clashX.checks.find((c) => c.code === 'CELL_X')!.passed).toBe(false);

    // Insufficient under-ride ground clearance fails AMR docking check
    const lowMpu = buildStorageRackModel('mpu', { groundClearanceFt: 1.15 });
    const clashClearance = validateRackAgainstStorageGrid(lowMpu, config);
    expect(clashClearance.compatible).toBe(false);
    expect(clashClearance.checks.find((c) => c.code === 'GROUND_CLR')!.passed).toBe(false);

    // Excess height fails 18.0 ft clear operating height envelope check
    const tallMpu = buildStorageRackModel('mpu', { heightFt: 18.0 });
    const clashHeight = validateRackAgainstStorageGrid(tallMpu, config);
    expect(clashHeight.compatible).toBe(false);
    expect(clashHeight.checks.find((c) => c.code === 'CLEAR_H')!.passed).toBe(false);
  });
});
