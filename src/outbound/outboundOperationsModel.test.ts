import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { OutboundAssetInspector } from '../components/ui/OutboundAssetInspector';
import {
  DEFAULT_MASTER_FACILITY_ASSUMPTIONS,
  buildMasterFacilityModel,
} from '../facility/masterFacilityModel';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import {
  DEFAULT_OUTBOUND_OPERATIONS_CONFIG,
  buildOutboundOperationsModel,
} from './outboundOperationsModel';

function createZ03Zone(southOutboundDepthFt = 180) {
  const config = cloneDefaultConfig();
  const model = generateStructuralModel(config);
  const l00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(model, l00);
  const facility = buildMasterFacilityModel(model, framework, undefined, {
    ...DEFAULT_MASTER_FACILITY_ASSUMPTIONS,
    southOutboundDepthFt,
  });
  return facility.zoneById.Z03;
}

describe('Stage 05.2.4 — Z03 Outbound Fulfillment & Shipping Engineering', () => {
  it('models all three independent fulfillment streams and every required operation step', () => {
    const z03 = createZ03Zone(180);
    const model = buildOutboundOperationsModel(
      z03,
      DEFAULT_OUTBOUND_OPERATIONS_CONFIG
    );

    expect(model.validation.allThreeStreamsComplete).toBe(true);
    expect(model.streams.map((s) => s.sourceFloor)).toEqual(['L00', 'L01', 'L02']);

    const categories = new Set(model.assets.map((a) => a.category));
    // Stream A (Full Pallet -> FTL)
    expect(categories.has('l00_pallet_extraction')).toBe(true);
    expect(categories.has('pallet_id_verification')).toBe(true);
    expect(categories.has('pallet_weight_dim_verification')).toBe(true);
    expect(categories.has('pallet_stretch_wrap')).toBe(true);
    expect(categories.has('pallet_shipping_label')).toBe(true);
    expect(categories.has('ftl_pallet_staging')).toBe(true);

    // Stream B (Case & LTL)
    expect(categories.has('l01_case_discharge')).toBe(true);
    expect(categories.has('automated_case_sortation')).toBe(true);
    expect(categories.has('case_order_consolidation')).toBe(true);
    expect(categories.has('robotic_mixed_palletization')).toBe(true);
    expect(categories.has('pallet_pattern_optimization')).toBe(true);
    expect(categories.has('pallet_stability_verification')).toBe(true);
    expect(categories.has('ltl_wrap_and_label')).toBe(true);
    expect(categories.has('ltl_shipment_staging')).toBe(true);

    // Stream C (Each & Parcel)
    expect(categories.has('l02_each_discharge')).toBe(true);
    expect(categories.has('each_order_consolidation')).toBe(true);
    expect(categories.has('automated_carton_selection')).toBe(true);
    expect(categories.has('carton_erection')).toBe(true);
    expect(categories.has('protective_packaging')).toBe(true);
    expect(categories.has('parcel_weight_verification')).toBe(true);
    expect(categories.has('carton_sealing')).toBe(true);
    expect(categories.has('parcel_print_apply_label')).toBe(true);
    expect(categories.has('parcel_sortation')).toBe(true);
    expect(categories.has('parcel_shipment_staging')).toBe(true);
  });

  it('builds dedicated FTL, LTL, and Parcel shipping areas with configurable docks, carrier lanes, staging, and buffers', () => {
    const z03 = createZ03Zone(180);
    const model = buildOutboundOperationsModel(z03, {
      ftlDockCount: 10,
      ltlDockCount: 6,
      parcelDockCount: 12,
      ftlBufferCapacityPallets: 80,
      ltlBufferCapacityPallets: 72,
      parcelBufferCapacityCartons: 900,
    });

    expect(model.validation.allShippingAreasPresent).toBe(true);
    expect(model.summary.totalDockDoors).toBe(28);
    expect(model.shippingAreas.map((a) => a.mode)).toEqual(['FTL', 'LTL', 'PARCEL']);

    const ftl = model.shippingAreas.find((s) => s.mode === 'FTL')!;
    const ltl = model.shippingAreas.find((s) => s.mode === 'LTL')!;
    const parcel = model.shippingAreas.find((s) => s.mode === 'PARCEL')!;

    expect(ftl.dockCount).toBe(10);
    expect(ftl.totalBufferCapacity).toBe(80);
    expect(ltl.dockCount).toBe(6);
    expect(ltl.totalBufferCapacity).toBe(72);
    expect(parcel.dockCount).toBe(12);
    expect(parcel.totalBufferCapacity).toBe(900);
  });

  it('routes all 5 exception diversion pathways cleanly into West & East exception hospitals', () => {
    const z03 = createZ03Zone(180);
    const model = buildOutboundOperationsModel(
      z03,
      DEFAULT_OUTBOUND_OPERATIONS_CONFIG
    );

    expect(model.validation.allFiveExceptionsRouted).toBe(true);
    expect(model.exceptionPaths.map((e) => e.type)).toEqual([
      'EXC_DAMAGED',
      'EXC_QTY_MISMATCH',
      'EXC_BARCODE_FAIL',
      'EXC_WEIGHT_DISCREPANCY',
      'EXC_INCOMPLETE_ORDER',
    ]);
    for (const exc of model.exceptionPaths) {
      expect(model.assetById.has(exc.targetHospitalAssetId)).toBe(true);
      expect(exc.nominalDiversionRatePerHr).toBeGreaterThan(0);
      expect(exc.nominalReworkMinutes).toBeGreaterThan(0);
    }
  });

  it('computes measurable cycle times, nominal/effective capacities, bottlenecks, and continuous end-to-end traceability', () => {
    const z03 = createZ03Zone(180);
    const model = buildOutboundOperationsModel(
      z03,
      DEFAULT_OUTBOUND_OPERATIONS_CONFIG
    );

    for (const asset of model.assets) {
      expect(asset.cycleTimeSec).toBeGreaterThan(0);
      expect(asset.nominalRatePerHr).toBeGreaterThan(0);
      expect(asset.effectiveCapacityPerHr).toBeLessThanOrEqual(asset.nominalRatePerHr);
    }

    for (const stream of model.streams) {
      expect(stream.bottleneckCapacityPerHr).toBeGreaterThan(0);
      expect(stream.endToEndNominalLeadTimeMin).toBeGreaterThan(0);
      expect(model.assetById.has(stream.bottleneckOperationId)).toBe(true);
    }

    expect(model.validation.allTraceabilityChainsContinuous).toBe(true);
    expect(model.traceabilityChains).toHaveLength(3);
    for (const chain of model.traceabilityChains) {
      expect(chain.custodyContinuityVerified).toBe(true);
      expect(chain.sampleOriginLocationId).toMatch(/^TRD-Z0[24]-/);
      expect(model.assetById.has(chain.dockDoorId)).toBe(true);
      expect(chain.checkpoints[chain.checkpoints.length - 1].cumulativeSec).toBeGreaterThan(0);
    }
  });

  it('maintains strict Z03 containment, unique IDs, and zero overlaps even at minimum 80 ft outbound depth', () => {
    const compressedZone = createZ03Zone(80);
    const narrow = buildOutboundOperationsModel(compressedZone, {
      ftlDockCount: 12,
      ltlDockCount: 12,
      parcelDockCount: 12,
    });

    expect(narrow.validation.allIdsUnique).toBe(true);
    expect(narrow.validation.allWithinZ03Bounds).toBe(true);
    expect(narrow.validation.zeroAssetOverlaps).toBe(true);
    expect(narrow.validation.allValid).toBe(true);
  });

  it('renders OutboundAssetInspector with traceability and measurable parameters', () => {
    const z03 = createZ03Zone(180);
    const model = buildOutboundOperationsModel(
      z03,
      DEFAULT_OUTBOUND_OPERATIONS_CONFIG
    );
    const palletizer = model.assetById.get('TRD-Z03-B04-PLT')!;

    const html = renderToStaticMarkup(
      createElement(OutboundAssetInspector, {
        asset: palletizer,
        outboundOperations: model,
        onSelectAsset: () => undefined,
        onFocusAsset: () => undefined,
        onClose: () => undefined,
      })
    );

    expect(html).toContain('TRD-Z03-B04-PLT');
    expect(html).toContain('Mixed-SKU Robotic Palletizer Cell');
    expect(html).toContain('ROBO-PLT');
    expect(html).toContain('ORD-LTL-2026-5521');
  });
});
