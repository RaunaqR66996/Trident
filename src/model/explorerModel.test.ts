import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from './automationField';
import {
  buildInspectionSections,
  computeFloorVisualOffsetY,
  resolveExplorerSelection,
} from './explorerModel';
import { generateStructuralFramework } from './structuralFramework';
import { generateStructuralModel } from './structuralModel';

function buildFixture() {
  const config = cloneDefaultConfig();
  const structural = generateStructuralModel(config);
  const ground = generateAutomationField(structural);
  const framework = generateStructuralFramework(structural, ground);
  const l01 = generateAutomationField(structural, {}, {
    floorId: 'L01',
    surfaceElevationFt: framework.firstFloorFflFt,
    excludeRects: framework.shafts.filter((s) => s.floorId === 'L01'),
  });
  const l02 = generateAutomationField(structural, {}, {
    floorId: 'L02',
    surfaceElevationFt: framework.secondFloorFflFt,
    excludeRects: framework.shafts.filter((s) => s.floorId === 'L02'),
  });
  const floorFields = [ground, l01, l02] as const;
  const sections = buildInspectionSections(ground);
  return { structural, framework, floorFields, sections };
}

describe('Project Trident Stage 02.3 — Floor and Section Explorer Model', () => {
  it('divides the 50 structural bays into 5 sections (A–E) of 10 bays each', () => {
    const { sections } = buildFixture();
    expect(sections).toHaveLength(5);
    expect(sections.map((s) => s.id)).toEqual(['A', 'B', 'C', 'D', 'E']);

    const seen = new Set<string>();
    for (const sec of sections) {
      expect(sec.moduleIds).toHaveLength(10);
      sec.moduleIds.forEach((id) => seen.add(id));
    }
    expect(seen.size).toBe(50);
  });

  it('computes accurate live metrics for Entire Floor (L00 and ALL)', () => {
    const { structural, framework, floorFields, sections } = buildFixture();

    const l00Entire = resolveExplorerSelection(
      'L00',
      { mode: 'entire', selectedSections: [], selectedBayId: null },
      sections,
      structural,
      floorFields,
      framework,
      0,
    );

    expect(l00Entire.activeFloorIds).toEqual(['L00']);
    expect(l00Entire.metrics.grossAreaSqFt).toBe(500_000);
    expect(l00Entire.metrics.bayCount).toBe(50);
    expect(l00Entire.metrics.columnCount).toBe(66);
    expect(l00Entire.metrics.totalNodeCount).toBe(20_000);
    expect(
      l00Entire.metrics.storageNodeCount +
        l00Entire.metrics.bufferNodeCount +
        l00Entire.metrics.travelNodeCount +
        l00Entire.metrics.highwayNodeCount +
        l00Entire.metrics.restrictedNodeCount,
    ).toBe(20_000);

    const allEntire = resolveExplorerSelection(
      'ALL',
      { mode: 'entire', selectedSections: [], selectedBayId: null },
      sections,
      structural,
      floorFields,
      framework,
      0,
    );
    expect(allEntire.activeFloorIds).toEqual(['L00', 'L01', 'L02']);
    expect(allEntire.metrics.grossAreaSqFt).toBe(1_500_000);
    expect(allEntire.metrics.columnCount).toBe(66);
    expect(allEntire.metrics.totalNodeCount).toBe(60_000);
  });

  it('supports single section, adjacent multi-section, non-adjacent multi-section, and single bay selection', () => {
    const { structural, framework, floorFields, sections } = buildFixture();

    const secA = resolveExplorerSelection(
      'L01',
      { mode: 'sections', selectedSections: ['A'], selectedBayId: null },
      sections,
      structural,
      floorFields,
      framework,
      0,
    );
    expect(secA.metrics.bayCount).toBe(10);
    expect(secA.metrics.grossAreaSqFt).toBe(100_000);
    expect(secA.metrics.columnCount).toBe(18);
    expect(secA.metrics.totalNodeCount).toBe(4_000);

    const secAB = resolveExplorerSelection(
      'L01',
      { mode: 'sections', selectedSections: ['A', 'B'], selectedBayId: null },
      sections,
      structural,
      floorFields,
      framework,
      0,
    );
    expect(secAB.metrics.bayCount).toBe(20);
    expect(secAB.metrics.grossAreaSqFt).toBe(200_000);
    expect(secAB.metrics.columnCount).toBe(30); // Shared boundary columns deduplicated

    const secAC = resolveExplorerSelection(
      'L01',
      { mode: 'sections', selectedSections: ['A', 'C'], selectedBayId: null },
      sections,
      structural,
      floorFields,
      framework,
      0,
    );
    expect(secAC.metrics.bayCount).toBe(20);
    expect(secAC.metrics.columnCount).toBe(36);

    const singleBay = resolveExplorerSelection(
      'L02',
      { mode: 'bay', selectedSections: [], selectedBayId: 'M13' },
      sections,
      structural,
      floorFields,
      framework,
      0,
    );
    expect(singleBay.metrics.bayCount).toBe(1);
    expect(singleBay.metrics.grossAreaSqFt).toBe(10_000);
    expect(singleBay.metrics.columnCount).toBe(4);
    expect(singleBay.metrics.totalNodeCount).toBe(400);
  });

  it('applies visual vertical floor separation without altering underlying engineering elevations', () => {
    const { structural, framework, floorFields, sections } = buildFixture();

    expect(computeFloorVisualOffsetY('L00', 'ALL', 35)).toBe(0);
    expect(computeFloorVisualOffsetY('L01', 'ALL', 35)).toBe(35);
    expect(computeFloorVisualOffsetY('L02', 'ALL', 35)).toBe(70);
    expect(computeFloorVisualOffsetY('L01', 'L01', 35)).toBe(0);

    const exploded = resolveExplorerSelection(
      'ALL',
      { mode: 'entire', selectedSections: [], selectedBayId: null },
      sections,
      structural,
      floorFields,
      framework,
      35,
    );

    expect(exploded.bounds.maxY).toBe(142); // 72 + 70 visual separation
    // True engineering floor elevations remain untouched
    expect(framework.firstFloorFflFt).toBe(27);
    expect(framework.secondFloorFflFt).toBe(54);
    expect(exploded.metrics.elevationSummary).toContain(`+27'-0"`);
    expect(exploded.metrics.elevationSummary).toContain(`+54'-0"`);
  });
});
