import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig, type FramingDisplayMode } from '../config/buildingConfig';
import { generateAutomationField } from './automationField';
import { generateStructuralModel } from './structuralModel';
import { generateStructuralFramework } from './structuralFramework';

describe('Project Trident Stage 02.2 — Multi-Level Composite Floors & Structural Framework', () => {
  it('generates 3 floor slabs (L00, L01, L02), 230 primary members, 132 connections, and vertical shafts', () => {
    const config = cloneDefaultConfig();
    const structuralModel = generateStructuralModel(config);
    const automationField = generateAutomationField(structuralModel);
    const framework = generateStructuralFramework(structuralModel, automationField);

    // Stage 01.4 preservation checks
    expect(structuralModel.columns).toHaveLength(66);
    expect(automationField.modules).toHaveLength(50);
    expect(automationField.nodes).toHaveLength(20_000);

    // Three-level floor slabs
    expect(framework.floorSlabs).toHaveLength(3);
    expect(framework.floorSlabs[0]).toMatchObject({
      floorId: 'L00',
      systemType: 'slab_on_grade',
      topElevationFt: 0,
      concreteThicknessFt: 1.0,
      deckThicknessFt: 0,
      clearHeightAboveFt: 20,
    });
    expect(framework.floorSlabs[1]).toMatchObject({
      floorId: 'L01',
      systemType: 'composite_concrete_deck',
      topOfSteelFt: 26,
      deckTopFt: 26.25,
      topElevationFt: 27,
      concreteThicknessFt: 0.75,
      deckThicknessFt: 0.25,
      clearHeightBelowFt: 20,
      clearHeightAboveFt: 20,
    });
    expect(framework.floorSlabs[2]).toMatchObject({
      floorId: 'L02',
      systemType: 'composite_concrete_deck',
      topOfSteelFt: 53,
      deckTopFt: 53.25,
      topElevationFt: 54,
      concreteThicknessFt: 0.75,
      deckThicknessFt: 0.25,
      clearHeightBelowFt: 20,
      clearHeightAboveFt: 18,
    });

    // Two elevated framing levels: 115*2 = 230 primary members, 66*2 = 132 connections, 4*2 = 8 shaft openings
    expect(framework.primaryMembers).toHaveLength(230);
    expect(framework.connections).toHaveLength(132);
    expect(framework.shafts).toHaveLength(8);
    expect(framework.secondaryBeams.length).toBeGreaterThan(400);

    expect(framework.validation.allIdsUnique).toBe(true);
    expect(framework.validation.allPrimaryAnchoredToColumns).toBe(true);
    expect(framework.validation.allSecondaryAnchoredToPrimary).toBe(true);
    expect(framework.validation.noExposedBeamsAboveSlabs).toBe(true);
    expect(framework.validation.envelopeClearanceSatisfied).toBe(true);
    expect(framework.validation.shaftsClearOfBeams).toBe(true);
    expect(framework.validation.verticalLoadPathContinuous).toBe(true);
    expect(framework.validation.l00ClearHeadroomFt).toBe(20);
    expect(framework.validation.l01ClearHeadroomFt).toBe(20);
  });

  it('supports independent slab thickness configuration across L00, L01, and L02', () => {
    const cfg = cloneDefaultConfig();
    cfg.foundation.slabThicknessFt = 1.5;
    cfg.framework.firstFloorSlabThicknessFt = 1.0;
    cfg.framework.secondFloorSlabThicknessFt = 0.5;
    cfg.framework.steelDeckThicknessFt = 0.3;

    const structural = generateStructuralModel(cfg);
    const field = generateAutomationField(structural);
    const fw = generateStructuralFramework(structural, field);

    expect(fw.floorSlabs[0].concreteThicknessFt).toBe(1.5);
    expect(fw.floorSlabs[1].topElevationFt).toBe(27.3);
    expect(fw.floorSlabs[2].topElevationFt).toBe(53.8);
    expect(fw.validation.noExposedBeamsAboveSlabs).toBe(true);
  });

  it('supports all three framing systems and 3-way compare mode across both elevated floors', () => {
    const modes: FramingDisplayMode[] = [
      'deep_steel_girder',
      'long_span_truss',
      'hybrid_steel_concrete',
      'compare',
    ];

    for (const mode of modes) {
      const cfg = cloneDefaultConfig();
      cfg.framework.framingMode = mode;
      const structural = generateStructuralModel(cfg);
      const field = generateAutomationField(structural);
      const fw = generateStructuralFramework(structural, field);

      expect(fw.validation.allIdsUnique).toBe(true);
      expect(fw.validation.allPrimaryAnchoredToColumns).toBe(true);
      expect(fw.validation.envelopeClearanceSatisfied).toBe(true);
      expect(fw.validation.noExposedBeamsAboveSlabs).toBe(true);
      expect(fw.validation.shaftsClearOfBeams).toBe(true);
      expect(fw.validation.verticalLoadPathContinuous).toBe(true);
      expect(fw.comparison).toHaveLength(3);

      if (mode === 'long_span_truss') {
        expect(fw.validation.trussCount).toBe(230);
        expect(fw.validation.primaryCount).toBe(0);
        expect(fw.validation.lowestSoffitFt).toBe(18.5);
      } else if (mode === 'compare') {
        expect(fw.validation.trussCount).toBeGreaterThan(0);
        expect(fw.validation.primaryCount).toBeGreaterThan(0);
      }
    }
  });

  it('detects automation envelope intrusion when L01 or L02 elevation drops below required headroom', () => {
    const cfg = cloneDefaultConfig();
    cfg.framework.firstFloorElevationFt = 22.0;
    cfg.framework.automationClearHeightFt = 18.0;
    cfg.framework.deepGirderDepthFt = 6.0;

    const structural = generateStructuralModel(cfg);
    const field = generateAutomationField(structural);
    const fw = generateStructuralFramework(structural, field);

    expect(fw.validation.l00ClearHeadroomFt).toBe(16);
    expect(fw.validation.clearanceMarginFt).toBe(-2);
    expect(fw.validation.envelopeClearanceSatisfied).toBe(false);
  });

  it('trims secondary beams and inserts headers cleanly around reassigned vertical_transport modules on both levels', () => {
    const cfg = cloneDefaultConfig();
    const structural = generateStructuralModel(cfg);
    const field = generateAutomationField(structural, { M01: 'vertical_transport' });
    const fw = generateStructuralFramework(structural, field);

    const m01Shafts = fw.shafts.filter((s) => s.moduleId === 'M01');
    expect(m01Shafts).toHaveLength(2);
    expect(m01Shafts[0].headerBeamIds).toHaveLength(2);
    expect(m01Shafts[1].headerBeamIds).toHaveLength(2);
    expect(fw.validation.shaftsClearOfBeams).toBe(true);
    expect(fw.validation.allSecondaryAnchoredToPrimary).toBe(true);
  });
});
