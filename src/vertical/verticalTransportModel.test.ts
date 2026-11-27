import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VerticalTransportInspector } from '../components/ui/VerticalTransportInspector';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import { DEFAULT_VERTICAL_TRANSPORT_CONFIG } from './verticalTransportLibrary';
import { buildVerticalTransportModel } from './verticalTransportModel';

function createBaseModel() {
  const config = cloneDefaultConfig();
  const structural = generateStructuralModel(config);
  const l00 = generateAutomationField(structural, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(structural, l00);
  return { structural, framework };
}

describe('Stage 05.2.5 — Vertical Material Transportation System (L00/L01/L02)', () => {
  it('defines and instantiates all 7 required vertical equipment categories', () => {
    const { structural, framework } = createBaseModel();
    const vt = buildVerticalTransportModel(
      structural,
      framework,
      DEFAULT_VERTICAL_TRANSPORT_CONFIG
    );

    expect(vt.validation.allSevenEquipmentTypesPresent).toBe(true);
    expect(Object.keys(vt.catalog)).toEqual([
      'vrc',
      'pallet_lift',
      'carton_lift',
      'tote_lift',
      'continuous_vertical_conveyor',
      'transfer_conveyor',
      'service_lift',
    ]);
    expect(vt.verticalLifts.length).toBeGreaterThanOrEqual(8);
    expect(vt.transferConveyors.length).toBeGreaterThanOrEqual(4);
  });

  it('populates all 10 mandatory attributes on every vertical transport asset', () => {
    const { structural, framework } = createBaseModel();
    const vt = buildVerticalTransportModel(
      structural,
      framework,
      DEFAULT_VERTICAL_TRANSPORT_CONFIG
    );

    expect(vt.validation.allEquipmentIdsUnique).toBe(true);
    for (const asset of vt.assets) {
      expect(asset.equipmentId).toMatch(/^TRD-VMT-/);
      expect(asset.originFloor).toBeDefined();
      expect(asset.destinationFloor).toBeDefined();
      expect(asset.supportedHandlingUnit.length).toBeGreaterThan(3);
      expect(asset.nominalPayloadLb).toBeGreaterThan(0);
      expect(asset.loadingInterface.length).toBeGreaterThan(3);
      expect(asset.unloadingInterface.length).toBeGreaterThan(3);
      expect(asset.travelDistanceFt).toBeGreaterThan(0);
      expect(asset.cycleTimeSec).toBeGreaterThan(0);
      expect(asset.bufferCapacity).toBeGreaterThan(0);
      expect(asset.availabilityPct).toBeGreaterThan(0);
      expect(asset.nominalThroughputPerHr).toBeGreaterThan(0);
    }
  });

  it('maintains separate inbound/outbound pathways, cross-floor alignment, zero column clashes, and zero shaft overlaps across all 3 presets', () => {
    const { structural, framework } = createBaseModel();
    const presets = ['baseline_balanced', 'high_throughput_cvc', 'redundant_n_plus_1'] as const;

    for (const activePreset of presets) {
      const vt = buildVerticalTransportModel(structural, framework, {
        ...DEFAULT_VERTICAL_TRANSPORT_CONFIG,
        activePreset,
      });

      expect(vt.validation.inboundOutboundSeparated).toBe(true);
      expect(vt.validation.crossFloorShaftAlignmentValid).toBe(true);
      expect(vt.validation.maxAlignmentDeviationFt).toBeLessThanOrEqual(0.1);
      expect(vt.validation.zeroColumnClashes).toBe(true);
      expect(vt.validation.columnClashIds).toEqual([]);
      expect(vt.validation.zeroShaftOverlaps).toBe(true);
      expect(vt.validation.shaftOverlapPairs).toEqual([]);
      expect(vt.validation.allValid).toBe(true);
    }
  });

  it('evaluates queue utilization and compares preset resilience under single-lift downtime', () => {
    const { structural, framework } = createBaseModel();
    const degraded = buildVerticalTransportModel(structural, framework, {
      ...DEFAULT_VERTICAL_TRANSPORT_CONFIG,
      activePreset: 'baseline_balanced',
      downtimeScenario: 'single_outbound_lift_out',
    });

    expect(degraded.summary.offlineLiftCount).toBeGreaterThanOrEqual(1);
    expect(degraded.presetComparisons).toHaveLength(3);

    const baselineRow = degraded.presetComparisons.find(
      (r) => r.presetId === 'baseline_balanced'
    )!;
    const redundantRow = degraded.presetComparisons.find(
      (r) => r.presetId === 'redundant_n_plus_1'
    )!;

    expect(baselineRow.anyChannelSaturated).toBe(true);
    expect(baselineRow.downtimeResilienceRating).toBe('FAIL');
    expect(redundantRow.worstChannelUtilizationRho).toBeLessThan(
      baselineRow.worstChannelUtilizationRho
    );
    expect(redundantRow.anyChannelSaturated).toBe(false);
  });

  it('explicitly leaves lift counts unfinalized pending fulfillment throughput validation and renders inspector', () => {
    const { structural, framework } = createBaseModel();
    const vt = buildVerticalTransportModel(
      structural,
      framework,
      DEFAULT_VERTICAL_TRANSPORT_CONFIG
    );

    expect(vt.summary.isLiftCountFinalized).toBe(false);
    expect(vt.summary.nonFinalizedDisclaimer).toMatch(/unfinalized/i);

    const vrc = vt.assetById.get('TRD-VMT-INB-PLT-01')!;
    const html = renderToStaticMarkup(
      createElement(VerticalTransportInspector, {
        asset: vrc,
        onFocusAsset: () => undefined,
        onClose: () => undefined,
      })
    );

    expect(html).toContain('TRD-VMT-INB-PLT-01');
    expect(html).toContain('3,500 lb');
    expect(html).toContain('27.0 ft');
    expect(html).toContain('Unfinalized Count');
  });
});
