import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { buildMasterFacilityModel } from '../facility/masterFacilityModel';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import { InboundAssetInspector } from '../components/ui/InboundAssetInspector';
import {
  DEFAULT_INBOUND_OPERATIONS_CONFIG,
  buildInboundOperationsModel,
} from './inboundOperationsModel';

function createInboundFixture() {
  const config = cloneDefaultConfig();
  const model = generateStructuralModel(config);
  const l00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(model, l00);
  const facility = buildMasterFacilityModel(model, framework);
  const inbound = buildInboundOperationsModel(facility.zoneById.Z01);
  return { facility, inbound };
}

describe('Project Trident Stage 05.2.2 — Inbound Operations Engineering (Z01)', () => {
  it('models all required receiving, staging, verification, depalletizing, exception & buffer subsystems inside Z01 with zero overlaps', () => {
    const { inbound } = createInboundFixture();

    expect(inbound.validation.allWithinZ01Bounds).toBe(true);
    expect(inbound.validation.zeroEquipmentOverlaps).toBe(true);
    expect(inbound.validation.overlapPairs).toEqual([]);
    expect(inbound.validation.allIdsUnique).toBe(true);
    expect(inbound.validation.maintenanceAccessValid).toBe(true);
    expect(inbound.validation.circulationClearanceValid).toBe(true);
    expect(inbound.validation.allValid).toBe(true);

    const categories = new Set(inbound.assets.map((a) => a.category));
    expect(categories.has('receiving_dock')).toBe(true);
    expect(categories.has('trailer_unloading')).toBe(true);
    expect(categories.has('pallet_staging_lane')).toBe(true);
    expect(categories.has('loose_carton_receiving')).toBe(true);
    expect(categories.has('lpn_verification')).toBe(true);
    expect(categories.has('dws_system')).toBe(true);
    expect(categories.has('npi_station')).toBe(true);
    expect(categories.has('qa_inspection')).toBe(true);
    expect(categories.has('damaged_segregation')).toBe(true);
    expect(categories.has('quarantine_discrepancy')).toBe(true);
    expect(categories.has('depalletizer')).toBe(true);
    expect(categories.has('empty_pallet_collector')).toBe(true);
    expect(categories.has('induction_buffer')).toBe(true);

    expect(inbound.docks).toHaveLength(24);
    expect(inbound.docks[0].dockSpecs?.levelerCapacityLbs).toBe(40_000);
  });

  it('implements three independent pathways (A->L00, B->L01, C->L02) with buffers & elevation routing', () => {
    const { inbound } = createInboundFixture();

    expect(inbound.validation.allPathwaysConnectedToCore).toBe(true);
    expect(inbound.pathways).toHaveLength(3);

    const [pathA, pathB, pathC] = inbound.pathways;
    expect(pathA.id).toBe('PATH_A_L00');
    expect(pathA.targetFloor).toBe('L00');
    expect(pathA.targetElevationFt).toBe(0);
    expect(pathA.bufferId).toBe('TRD-Z01-BUF-L00');

    expect(pathB.id).toBe('PATH_B_L01');
    expect(pathB.targetFloor).toBe('L01');
    expect(pathB.targetElevationFt).toBe(27);
    expect(pathB.bufferId).toBe('TRD-Z01-BUF-L01');

    expect(pathC.id).toBe('PATH_C_L02');
    expect(pathC.targetFloor).toBe('L02');
    expect(pathC.targetElevationFt).toBe(54);
    expect(pathC.bufferId).toBe('TRD-Z01-BUF-L02');

    // Every pathway terminates past Z01->Z02 seam (Z = -250) at its target floor elevation
    for (const pw of inbound.pathways) {
      const last = pw.waypointsWorld[pw.waypointsWorld.length - 1];
      expect(last[1]).toBeGreaterThanOrEqual(pw.targetElevationFt);
      expect(last[2]).toBeGreaterThan(-250);
    }
  });

  it('verifies lot, serial number, country-of-origin, expiration, barcode, LPN, and DWS capabilities', () => {
    const { inbound } = createInboundFixture();
    const qa1 = inbound.assetById.get('TRD-Z01-QA-01')!;
    const qa2 = inbound.assetById.get('TRD-Z01-QA-02')!;
    const npi = inbound.assetById.get('TRD-Z01-NPI-01')!;
    const dws1 = inbound.assetById.get('TRD-Z01-DWS-01')!;

    for (const st of [qa1, qa2, npi]) {
      expect(st.verification.barcodeScan).toBe(true);
      expect(st.verification.lpnVerify).toBe(true);
      expect(st.verification.lotNumber).toBe(true);
      expect(st.verification.serialNumber).toBe(true);
      expect(st.verification.countryOfOrigin).toBe(true);
      expect(st.verification.expirationDate).toBe(true);
    }
    expect(dws1.verification.dwsCubeWeight).toBe(true);
  });

  it('recomputes non-overlapping docks, staging lanes, and processing rates parametrically', () => {
    const { facility } = createInboundFixture();
    for (const dockDoorCount of [12, 32]) {
      const custom = buildInboundOperationsModel(facility.zoneById.Z01, {
        ...DEFAULT_INBOUND_OPERATIONS_CONFIG,
        dockDoorCount,
        palletStagingLaneCount: 8,
        depalletizerCount: 3,
        pathwayAPalletsPerHr: 120,
      });
      expect(custom.docks).toHaveLength(dockDoorCount);
      expect(custom.summary.stagingLaneCount).toBe(8);
      expect(custom.summary.depalletizerCount).toBe(3);
      expect(custom.pathways[0].processingRatePerHr).toBe(120);
      expect(custom.validation.allValid).toBe(true);
    }
  });

  it('renders contextual InboundAssetInspector details for selectable docks and compliance stations', () => {
    const { inbound } = createInboundFixture();
    const noop = () => {};

    const dockHtml = renderToStaticMarkup(
      createElement(InboundAssetInspector, {
        asset: inbound.docks[0],
        onSelectAsset: noop,
        onFocusAsset: noop,
        onClose: noop,
      }),
    );
    expect(dockHtml).toContain('TRD-Z01-DOCK-01');
    expect(dockHtml).toContain('40,000 lbs');
    expect(dockHtml).toContain('PATH_A_L00');

    const qaHtml = renderToStaticMarkup(
      createElement(InboundAssetInspector, {
        asset: inbound.assetById.get('TRD-Z01-QA-02')!,
        onSelectAsset: noop,
        onFocusAsset: noop,
        onClose: noop,
      }),
    );
    expect(qaHtml).toContain('Lot #');
    expect(qaHtml).toContain('Serial #');
    expect(qaHtml).toContain('COO');
    expect(qaHtml).toContain('Expiration');
  });
});
