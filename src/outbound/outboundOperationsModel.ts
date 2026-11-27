import type { PrimaryZoneDefinition, WorldBoundsFt } from '../facility/masterFacilityTypes';
import type { FloorLevelId } from '../types/viewport';
import type {
  ExceptionDiversionPath,
  ExceptionDiversionType,
  OutboundAssetRecord,
  OutboundCorridorSpec,
  OutboundOperationCategory,
  OutboundOperationsConfig,
  OutboundOperationsData,
  OutboundShippingAreaSummary,
  OutboundStreamId,
  OutboundStreamSpec,
  OutboundTraceabilityChain,
  ShippingModeId,
} from './outboundOperationsTypes';

export const OUTBOUND_PARAM_LIMITS = {
  ftlDockCount: { min: 2, max: 14, step: 1 },
  ltlDockCount: { min: 2, max: 14, step: 1 },
  parcelDockCount: { min: 2, max: 14, step: 1 },
  ftlStagingLanes: { min: 2, max: 12, step: 1 },
  ltlStagingLanes: { min: 2, max: 12, step: 1 },
  parcelCarrierLanes: { min: 2, max: 12, step: 1 },
  streamAPalletsPerHr: { min: 20, max: 240, step: 5 },
  streamBCasesPerHr: { min: 160, max: 2400, step: 40 },
  streamCParcelsPerHr: { min: 400, max: 5400, step: 100 },
  ftlBufferCapacityPallets: { min: 16, max: 160, step: 4 },
  ltlBufferCapacityPallets: { min: 16, max: 160, step: 4 },
  parcelBufferCapacityCartons: { min: 100, max: 1800, step: 50 },
  exceptionDiversionPct: { min: 0.5, max: 10.0, step: 0.5 },
} as const;

export const DEFAULT_OUTBOUND_OPERATIONS_CONFIG: OutboundOperationsConfig = {
  ftlDockCount: 8,
  ltlDockCount: 8,
  parcelDockCount: 8,
  ftlStagingLanes: 6,
  ltlStagingLanes: 6,
  parcelCarrierLanes: 6,
  streamAPalletsPerHr: 95,
  streamBCasesPerHr: 840,
  streamCParcelsPerHr: 2100,
  ftlBufferCapacityPallets: 64,
  ltlBufferCapacityPallets: 56,
  parcelBufferCapacityCartons: 600,
  exceptionDiversionPct: 2.5,
};

export const OUTBOUND_DISCLAIMER =
  'PRELIMINARY OUTBOUND SIZING ESTIMATES — Nominal cycle times, stream bottleneck capacities, and dock dispatch rates represent concept assumptions pending discrete-event simulation.';

const CATEGORY_LABELS: Record<OutboundOperationCategory, string> = {
  l00_pallet_extraction: 'L00 Pallet Extraction Interface',
  pallet_id_verification: 'Pallet Identity Verification',
  pallet_weight_dim_verification: 'Weight & Dimensional Verification',
  pallet_stretch_wrap: 'Stretch Wrapping Cell',
  pallet_shipping_label: 'Shipping Label Application',
  ftl_pallet_staging: 'Full-Pallet FTL Staging',

  l01_case_discharge: 'L01 Case Discharge Interface',
  automated_case_sortation: 'Automated Case Sortation',
  case_order_consolidation: 'Case Order Consolidation Buffer',
  robotic_mixed_palletization: 'Mixed-SKU Robotic Palletizer',
  pallet_pattern_optimization: 'Pallet Pattern Optimization Interface',
  pallet_stability_verification: 'Pallet Stability Verification',
  ltl_wrap_and_label: 'LTL Stretch Wrap & Labeling',
  ltl_shipment_staging: 'LTL Shipment Staging',

  l02_each_discharge: 'L02 Each-Picking Discharge',
  each_order_consolidation: 'Each Order Consolidation',
  automated_carton_selection: 'Automated Carton Selection',
  carton_erection: 'Carton Erection',
  protective_packaging: 'Protective Packaging & Void Fill',
  parcel_weight_verification: 'In-Motion Weight Verification',
  carton_sealing: 'Automated Carton Sealing',
  parcel_print_apply_label: 'Print-and-Apply Labeling',
  parcel_sortation: 'High-Speed Parcel Sortation',
  parcel_shipment_staging: 'Parcel Manifest Staging',

  outbound_dock_door: 'Outbound Shipping Dock Door',
  carrier_lane: 'Carrier Assignment Lane',
  shipment_buffer: 'Dispatch Shipment Buffer',
  exception_hospital: 'Exception Hospital & Rework Spur',
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clampVal(v: number, min: number, max: number, integer = false): number {
  if (!Number.isFinite(v)) return min;
  const clamped = Math.min(max, Math.max(min, v));
  return integer ? Math.round(clamped) : round2(clamped);
}

export function clampOutboundConfig(
  partial?: Partial<OutboundOperationsConfig>
): OutboundOperationsConfig {
  const b = DEFAULT_OUTBOUND_OPERATIONS_CONFIG;
  return {
    ftlDockCount: clampVal(partial?.ftlDockCount ?? b.ftlDockCount, 2, 14, true),
    ltlDockCount: clampVal(partial?.ltlDockCount ?? b.ltlDockCount, 2, 14, true),
    parcelDockCount: clampVal(partial?.parcelDockCount ?? b.parcelDockCount, 2, 14, true),
    ftlStagingLanes: clampVal(partial?.ftlStagingLanes ?? b.ftlStagingLanes, 2, 12, true),
    ltlStagingLanes: clampVal(partial?.ltlStagingLanes ?? b.ltlStagingLanes, 2, 12, true),
    parcelCarrierLanes: clampVal(partial?.parcelCarrierLanes ?? b.parcelCarrierLanes, 2, 12, true),
    streamAPalletsPerHr: clampVal(partial?.streamAPalletsPerHr ?? b.streamAPalletsPerHr, 20, 240, true),
    streamBCasesPerHr: clampVal(partial?.streamBCasesPerHr ?? b.streamBCasesPerHr, 160, 2400, true),
    streamCParcelsPerHr: clampVal(partial?.streamCParcelsPerHr ?? b.streamCParcelsPerHr, 400, 5400, true),
    ftlBufferCapacityPallets: clampVal(partial?.ftlBufferCapacityPallets ?? b.ftlBufferCapacityPallets, 16, 160, true),
    ltlBufferCapacityPallets: clampVal(partial?.ltlBufferCapacityPallets ?? b.ltlBufferCapacityPallets, 16, 160, true),
    parcelBufferCapacityCartons: clampVal(partial?.parcelBufferCapacityCartons ?? b.parcelBufferCapacityCartons, 100, 1800, true),
    exceptionDiversionPct: clampVal(partial?.exceptionDiversionPct ?? b.exceptionDiversionPct, 0.5, 10.0, false),
  };
}

function makeBounds(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  minY = 0,
  maxY = 18
): WorldBoundsFt {
  return {
    minX: round2(minX),
    maxX: round2(maxX),
    minY: round2(minY),
    maxY: round2(maxY),
    minZ: round2(minZ),
    maxZ: round2(maxZ),
  };
}

function overlaps2D(a: WorldBoundsFt, b: WorldBoundsFt, eps = 0.05): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

interface AssetDraft {
  id: string;
  code: string;
  name: string;
  streamId: OutboundStreamId;
  shippingMode: ShippingModeId | null;
  category: OutboundOperationCategory;
  sourceCoreFloor: FloorLevelId | null;
  bounds: WorldBoundsFt;
  heightY: number;
  cycleTimeSec: number;
  parallelUnits: number;
  rateUnit: string;
  bufferCapacityValue: number | null;
  bufferCapacityUnit: string | null;
  bufferDemandPerHr?: number;
  connectedToIds: string[];
  exceptionTriggers: ExceptionDiversionType[];
  traceabilityStageCode: string;
  engineeringNote: string;
}

function finalizeAsset(draft: AssetDraft): OutboundAssetRecord {
  const lengthX = round2(draft.bounds.maxX - draft.bounds.minX);
  const depthZ = round2(draft.bounds.maxZ - draft.bounds.minZ);
  const nominalRatePerHr = round2((3600 / Math.max(0.5, draft.cycleTimeSec)) * draft.parallelUnits);
  const effectiveCapacityPerHr = round2(nominalRatePerHr * 0.88); // 88% OEE conceptual allowance
  const bufferResidencyMin =
    draft.bufferCapacityValue !== null && draft.bufferDemandPerHr && draft.bufferDemandPerHr > 0
      ? round2((draft.bufferCapacityValue / draft.bufferDemandPerHr) * 60)
      : null;

  return {
    id: draft.id,
    code: draft.code,
    name: draft.name,
    streamId: draft.streamId,
    shippingMode: draft.shippingMode,
    category: draft.category,
    categoryLabel: CATEGORY_LABELS[draft.category],
    sourceCoreFloor: draft.sourceCoreFloor,
    worldBounds: draft.bounds,
    centerWorld: [
      round2((draft.bounds.minX + draft.bounds.maxX) / 2),
      round2(draft.heightY / 2),
      round2((draft.bounds.minZ + draft.bounds.maxZ) / 2),
    ],
    envelopeFt: { lengthX, depthZ, heightY: round2(draft.heightY) },
    cycleTimeSec: round2(draft.cycleTimeSec),
    parallelUnits: draft.parallelUnits,
    nominalRatePerHr,
    effectiveCapacityPerHr,
    rateUnit: draft.rateUnit,
    bufferCapacityValue: draft.bufferCapacityValue,
    bufferCapacityUnit: draft.bufferCapacityUnit,
    bufferResidencyMin,
    connectedToIds: draft.connectedToIds,
    exceptionTriggers: draft.exceptionTriggers,
    traceabilityStageCode: draft.traceabilityStageCode,
    engineeringNote: draft.engineeringNote,
  };
}

/**
 * Splits a horizontal [minX, maxX] range into N evenly spaced non-overlapping asset slots.
 */
function layoutHorizontalRow(
  count: number,
  colMinX: number,
  colMaxX: number,
  zStart: number,
  zEnd: number,
  gapX = 4.0
): WorldBoundsFt[] {
  const totalW = colMaxX - colMinX;
  const slotW = (totalW - gapX * (count - 1)) / count;
  const rects: WorldBoundsFt[] = [];
  for (let i = 0; i < count; i += 1) {
    const x0 = colMinX + i * (slotW + gapX);
    rects.push(makeBounds(x0, x0 + slotW, zStart, zEnd));
  }
  return rects;
}

/**
 * Generates the Stage 05.2.4 Z03 Outbound Fulfillment & Shipping model strictly
 * within Z03 bounds, modeling Streams A/B/C, FTL/LTL/Parcel shipping areas,
 * 5 exception diversion paths, cycle times, and end-to-end traceability.
 */
export function buildOutboundOperationsModel(
  z03Zone: PrimaryZoneDefinition,
  partialConfig?: Partial<OutboundOperationsConfig>
): OutboundOperationsData {
  const config = clampOutboundConfig(partialConfig);
  const b = z03Zone.worldBounds;
  const zMin = b.minZ;
  const zMax = b.maxZ;
  const D = zMax - zMin;

  // Disjoint X Columns inside [-496, +496]
  const colAMinX = b.minX + 4;
  const colAMaxX = -184;
  const colExcWMinX = -180;
  const colExcWMaxX = -162;
  const colBMinX = -158;
  const colBMaxX = 158;
  const colExcEMinX = 162;
  const colExcEMaxX = 180;
  const colCMinX = 184;
  const colCMaxX = b.maxX - 4;

  // Disjoint Z Bands scaling safely from 80 ft to 350 ft depth
  const band1MinZ = zMin + D * 0.02;
  const band1MaxZ = zMin + D * 0.14;
  const band2aMinZ = zMin + D * 0.17;
  const band2aMaxZ = zMin + D * 0.33;
  const band2bMinZ = zMin + D * 0.36;
  const band2bMaxZ = zMin + D * 0.52;
  const band3MinZ = zMin + D * 0.55;
  const band3MaxZ = zMin + D * 0.76;
  const corrMheMinZ = zMin + D * 0.79;
  const corrMheMaxZ = zMin + D * 0.835;
  const corrPedMinZ = zMin + D * 0.84;
  const corrPedMaxZ = zMin + D * 0.865;
  const dockMinZ = zMin + D * 0.885;
  const dockMaxZ = zMin + D * 0.985;

  const drafts: AssetDraft[] = [];

  // ---------------------------------------------------------------------------
  // 1. Exception Hospitals (West & East spurs)
  // ---------------------------------------------------------------------------
  drafts.push(
    {
      id: 'TRD-Z03-EXC-W',
      code: 'EXC-W',
      name: 'West Outbound Exception Hospital (Damage / Weight / Barcode)',
      streamId: 'EXCEPTION_HANDLING',
      shippingMode: null,
      category: 'exception_hospital',
      sourceCoreFloor: null,
      bounds: makeBounds(colExcWMinX, colExcWMaxX, band2aMinZ, band3MaxZ),
      heightY: 12,
      cycleTimeSec: 180,
      parallelUnits: 4,
      rateUnit: 'exc/hr',
      bufferCapacityValue: 24,
      bufferCapacityUnit: 'holds',
      bufferDemandPerHr: Math.max(2, round2((config.streamAPalletsPerHr + config.streamBCasesPerHr * 0.1) * (config.exceptionDiversionPct / 100))),
      connectedToIds: [],
      exceptionTriggers: ['EXC_DAMAGED', 'EXC_WEIGHT_DISCREPANCY', 'EXC_BARCODE_FAIL'],
      traceabilityStageCode: 'EXC-HOSP-W',
      engineeringNote: 'Segregated rework spur for damaged units, scale out-of-tolerance holds, and no-read barcodes.',
    },
    {
      id: 'TRD-Z03-EXC-E',
      code: 'EXC-E',
      name: 'East Outbound Exception Hospital (Qty Mismatch / Incomplete Order)',
      streamId: 'EXCEPTION_HANDLING',
      shippingMode: null,
      category: 'exception_hospital',
      sourceCoreFloor: null,
      bounds: makeBounds(colExcEMinX, colExcEMaxX, band2aMinZ, band3MaxZ),
      heightY: 12,
      cycleTimeSec: 210,
      parallelUnits: 5,
      rateUnit: 'exc/hr',
      bufferCapacityValue: 32,
      bufferCapacityUnit: 'holds',
      bufferDemandPerHr: Math.max(2, round2(config.streamCParcelsPerHr * (config.exceptionDiversionPct / 100))),
      connectedToIds: [],
      exceptionTriggers: ['EXC_QTY_MISMATCH', 'EXC_INCOMPLETE_ORDER', 'EXC_BARCODE_FAIL'],
      traceabilityStageCode: 'EXC-HOSP-E',
      engineeringNote: 'Order-shortage consolidation hold and quantity discrepancy resolution cells.',
    }
  );

  // ---------------------------------------------------------------------------
  // 2. Outbound Dock Doors (FTL / LTL / PARCEL)
  // ---------------------------------------------------------------------------
  const addDocks = (
    count: number,
    mode: ShippingModeId,
    prefix: string,
    streamId: OutboundStreamId,
    minX: number,
    maxX: number
  ): string[] => {
    const rects = layoutHorizontalRow(count, minX, maxX, dockMinZ, dockMaxZ, 3.0);
    const ids: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const id = `TRD-Z03-${prefix}-${String(i + 1).padStart(2, '0')}`;
      ids.push(id);
      drafts.push({
        id,
        code: `${prefix}-${String(i + 1).padStart(2, '0')}`,
        name: `${mode} Shipping Dock Door #${String(i + 1).padStart(2, '0')}`,
        streamId,
        shippingMode: mode,
        category: 'outbound_dock_door',
        sourceCoreFloor: null,
        bounds: rects[i],
        heightY: 14,
        cycleTimeSec: mode === 'FTL' ? 75 : mode === 'LTL' ? 60 : 12,
        parallelUnits: 1,
        rateUnit: mode === 'PARCEL' ? 'cartons/hr' : 'plt/hr',
        bufferCapacityValue: 1,
        bufferCapacityUnit: 'trailer bay',
        bufferDemandPerHr: mode === 'PARCEL' ? round2(config.streamCParcelsPerHr / count) : round2(config.streamAPalletsPerHr / count),
        connectedToIds: [],
        exceptionTriggers: [],
        traceabilityStageCode: `SHIP-${mode}-DOCK`,
        engineeringNote: `40,000 lb dock leveler, trailer restraint, and sealed carrier load verification portal.`,
      });
    }
    return ids;
  };

  const ftlDockIds = addDocks(config.ftlDockCount, 'FTL', 'DOK-FTL', 'STREAM_A_PALLET', colAMinX, colAMaxX);
  const ltlDockIds = addDocks(config.ltlDockCount, 'LTL', 'DOK-LTL', 'STREAM_B_CASE_LTL', colBMinX, colBMaxX);
  const parcelDockIds = addDocks(config.parcelDockCount, 'PARCEL', 'DOK-PCL', 'STREAM_C_EACH_PARCEL', colCMinX, colCMaxX);

  // ---------------------------------------------------------------------------
  // 3. Band 3: Shipment Buffers, Staging Areas & Carrier Lanes (All 3 Modes)
  // ---------------------------------------------------------------------------
  const addBand3Shipping = (
    colMinX: number,
    colMaxX: number,
    streamId: OutboundStreamId,
    mode: ShippingModeId,
    stagingCat: OutboundOperationCategory,
    stagingId: string,
    stagingName: string,
    bufferId: string,
    bufferName: string,
    bufferCap: number,
    bufferUnit: string,
    laneId: string,
    laneName: string,
    laneCount: number,
    demandPerHr: number,
    dockIds: string[]
  ) => {
    const slots = layoutHorizontalRow(3, colMinX, colMaxX, band3MinZ, band3MaxZ, 5.0);
    drafts.push(
      {
        id: bufferId,
        code: `BUF-${mode}`,
        name: bufferName,
        streamId,
        shippingMode: mode,
        category: 'shipment_buffer',
        sourceCoreFloor: null,
        bounds: slots[0],
        heightY: 11,
        cycleTimeSec: 18,
        parallelUnits: 1,
        rateUnit: mode === 'PARCEL' ? 'cartons/hr' : 'plt/hr',
        bufferCapacityValue: bufferCap,
        bufferCapacityUnit: bufferUnit,
        bufferDemandPerHr: demandPerHr,
        connectedToIds: [stagingId],
        exceptionTriggers: ['EXC_INCOMPLETE_ORDER'],
        traceabilityStageCode: `BUF-${mode}`,
        engineeringNote: `Buffered wave release queue sized for ${bufferCap} ${bufferUnit}.`,
      },
      {
        id: stagingId,
        code: `STG-${mode}`,
        name: stagingName,
        streamId,
        shippingMode: mode,
        category: stagingCat,
        sourceCoreFloor: null,
        bounds: slots[1],
        heightY: 9,
        cycleTimeSec: mode === 'PARCEL' ? 1.5 : 22,
        parallelUnits: 1,
        rateUnit: mode === 'PARCEL' ? 'cartons/hr' : 'plt/hr',
        bufferCapacityValue: laneCount * (mode === 'PARCEL' ? 60 : 8),
        bufferCapacityUnit: mode === 'PARCEL' ? 'cartons' : 'plt',
        bufferDemandPerHr: demandPerHr,
        connectedToIds: [laneId],
        exceptionTriggers: ['EXC_INCOMPLETE_ORDER', 'EXC_QTY_MISMATCH'],
        traceabilityStageCode: `STG-${mode}`,
        engineeringNote: `${laneCount} staged floor lanes sequenced by BOL / manifest drop.`,
      },
      {
        id: laneId,
        code: `CLN-${mode}`,
        name: laneName,
        streamId,
        shippingMode: mode,
        category: 'carrier_lane',
        sourceCoreFloor: null,
        bounds: slots[2],
        heightY: 8,
        cycleTimeSec: mode === 'PARCEL' ? 1.4 : 20,
        parallelUnits: 1,
        rateUnit: mode === 'PARCEL' ? 'cartons/hr' : 'plt/hr',
        bufferCapacityValue: laneCount,
        bufferCapacityUnit: 'carrier lanes',
        bufferDemandPerHr: demandPerHr,
        connectedToIds: dockIds,
        exceptionTriggers: ['EXC_BARCODE_FAIL'],
        traceabilityStageCode: `CARRIER-${mode}`,
        engineeringNote: `${laneCount} dedicated carrier route assignment & door-dispatch lanes.`,
      }
    );
  };

  const estimatedLtlPalletsPerHr = Math.max(20, Math.round(config.streamBCasesPerHr / 32));
  addBand3Shipping(
    colAMinX, colAMaxX, 'STREAM_A_PALLET', 'FTL',
    'ftl_pallet_staging', 'TRD-Z03-STG-FTL', 'Full-Pallet FTL Staging Area',
    'TRD-Z03-BUF-FTL', 'FTL Full-Pallet Shipment Buffer', config.ftlBufferCapacityPallets, 'pallets',
    'TRD-Z03-CLN-FTL', 'FTL Carrier Sort Lanes', config.ftlStagingLanes,
    config.streamAPalletsPerHr, ftlDockIds
  );
  addBand3Shipping(
    colBMinX, colBMaxX, 'STREAM_B_CASE_LTL', 'LTL',
    'ltl_shipment_staging', 'TRD-Z03-STG-LTL', 'LTL Mixed-Pallet Staging Area',
    'TRD-Z03-BUF-LTL', 'LTL Consolidation Shipment Buffer', config.ltlBufferCapacityPallets, 'pallets',
    'TRD-Z03-CLN-LTL', 'LTL Carrier & PRO-Number Lanes', config.ltlStagingLanes,
    estimatedLtlPalletsPerHr, ltlDockIds
  );
  addBand3Shipping(
    colCMinX, colCMaxX, 'STREAM_C_EACH_PARCEL', 'PARCEL',
    'parcel_shipment_staging', 'TRD-Z03-STG-PCL', 'Parcel Gaylord & Fluid-Load Staging',
    'TRD-Z03-BUF-PCL', 'Parcel Manifest Buffer Bank', config.parcelBufferCapacityCartons, 'cartons',
    'TRD-Z03-CLN-PCL', 'Parcel National Carrier Lanes (UPS/FedEx/USPS)', config.parcelCarrierLanes,
    config.streamCParcelsPerHr, parcelDockIds
  );

  // ---------------------------------------------------------------------------
  // 4. STREAM A — FULL PALLET (L00 +0 ft -> FTL)
  // ---------------------------------------------------------------------------
  const aExtractRect = makeBounds(colAMinX + 60, colAMaxX - 60, band1MinZ, band1MaxZ);
  const aRow1 = layoutHorizontalRow(2, colAMinX, colAMaxX, band2aMinZ, band2aMaxZ, 8.0);
  const aRow2 = layoutHorizontalRow(2, colAMinX, colAMaxX, band2bMinZ, band2bMaxZ, 8.0);

  drafts.push(
    {
      id: 'TRD-Z03-A01-EXT',
      code: 'A01',
      name: 'L00 Full-Pallet Extraction Interface',
      streamId: 'STREAM_A_PALLET',
      shippingMode: 'FTL',
      category: 'l00_pallet_extraction',
      sourceCoreFloor: 'L00',
      bounds: aExtractRect,
      heightY: 12,
      cycleTimeSec: 28,
      parallelUnits: 1,
      rateUnit: 'plt/hr',
      bufferCapacityValue: 12,
      bufferCapacityUnit: 'pallets',
      bufferDemandPerHr: config.streamAPalletsPerHr,
      connectedToIds: ['TRD-Z03-A02-IDV'],
      exceptionTriggers: [],
      traceabilityStageCode: 'L00-EXT',
      engineeringNote: 'Heavy AMR discharge spur pulling whole pallets from Z02 Level L00 (+0 ft).',
    },
    {
      id: 'TRD-Z03-A02-IDV',
      code: 'A02',
      name: 'Pallet Identity Verification Gate',
      streamId: 'STREAM_A_PALLET',
      shippingMode: 'FTL',
      category: 'pallet_id_verification',
      sourceCoreFloor: null,
      bounds: aRow1[0],
      heightY: 11,
      cycleTimeSec: 18,
      parallelUnits: 1,
      rateUnit: 'plt/hr',
      bufferCapacityValue: 4,
      bufferCapacityUnit: 'pallets',
      bufferDemandPerHr: config.streamAPalletsPerHr,
      connectedToIds: ['TRD-Z03-A03-WDM'],
      exceptionTriggers: ['EXC_BARCODE_FAIL', 'EXC_QTY_MISMATCH'],
      traceabilityStageCode: 'PAL-ID',
      engineeringNote: '4-sided LPN barcode/RFID reader validating pallet-to-shipment assignment.',
    },
    {
      id: 'TRD-Z03-A03-WDM',
      code: 'A03',
      name: 'Pallet Weight & Dimensional Audit Scale',
      streamId: 'STREAM_A_PALLET',
      shippingMode: 'FTL',
      category: 'pallet_weight_dim_verification',
      sourceCoreFloor: null,
      bounds: aRow1[1],
      heightY: 11,
      cycleTimeSec: 22,
      parallelUnits: 1,
      rateUnit: 'plt/hr',
      bufferCapacityValue: 4,
      bufferCapacityUnit: 'pallets',
      bufferDemandPerHr: config.streamAPalletsPerHr,
      connectedToIds: ['TRD-Z03-A04-WRP'],
      exceptionTriggers: ['EXC_WEIGHT_DISCREPANCY', 'EXC_DAMAGED'],
      traceabilityStageCode: 'PAL-WT-DIM',
      engineeringNote: 'In-line NTEP floor checkweigher & LiDAR overhang profiler.',
    },
    {
      id: 'TRD-Z03-A04-WRP',
      code: 'A04',
      name: 'Rotary Automated Stretch Wrapper',
      streamId: 'STREAM_A_PALLET',
      shippingMode: 'FTL',
      category: 'pallet_stretch_wrap',
      sourceCoreFloor: null,
      bounds: aRow2[1],
      heightY: 13,
      cycleTimeSec: 32,
      parallelUnits: 1,
      rateUnit: 'plt/hr',
      bufferCapacityValue: 4,
      bufferCapacityUnit: 'pallets',
      bufferDemandPerHr: config.streamAPalletsPerHr,
      connectedToIds: ['TRD-Z03-A05-LBL'],
      exceptionTriggers: ['EXC_DAMAGED'],
      traceabilityStageCode: 'PAL-WRAP',
      engineeringNote: 'Dual-prestretch rotary ring wrapper securing load for FTL linehaul.',
    },
    {
      id: 'TRD-Z03-A05-LBL',
      code: 'A05',
      name: 'SSCC-18 Pallet Print-and-Apply Cell',
      streamId: 'STREAM_A_PALLET',
      shippingMode: 'FTL',
      category: 'pallet_shipping_label',
      sourceCoreFloor: null,
      bounds: aRow2[0],
      heightY: 11,
      cycleTimeSec: 16,
      parallelUnits: 1,
      rateUnit: 'plt/hr',
      bufferCapacityValue: 4,
      bufferCapacityUnit: 'pallets',
      bufferDemandPerHr: config.streamAPalletsPerHr,
      connectedToIds: ['TRD-Z03-BUF-FTL'],
      exceptionTriggers: ['EXC_BARCODE_FAIL'],
      traceabilityStageCode: 'PAL-SSCC-LBL',
      engineeringNote: 'Adjacent-side GS1-128 / SSCC-18 compliance labeler with vision verify.',
    }
  );

  // ---------------------------------------------------------------------------
  // 5. STREAM B — CASE & LTL (L01 +27 ft -> LTL)
  // ---------------------------------------------------------------------------
  const bDischargeRect = makeBounds(colBMinX + 60, colBMaxX - 60, band1MinZ, band1MaxZ);
  const bRow1 = layoutHorizontalRow(3, colBMinX, colBMaxX, band2aMinZ, band2aMaxZ, 6.0);
  const bRow2 = layoutHorizontalRow(3, colBMinX, colBMaxX, band2bMinZ, band2bMaxZ, 6.0);

  drafts.push(
    {
      id: 'TRD-Z03-B01-DSC',
      code: 'B01',
      name: 'L01 Case Spiral Discharge Interface',
      streamId: 'STREAM_B_CASE_LTL',
      shippingMode: 'LTL',
      category: 'l01_case_discharge',
      sourceCoreFloor: 'L01',
      bounds: bDischargeRect,
      heightY: 29,
      cycleTimeSec: 3.4,
      parallelUnits: 1,
      rateUnit: 'cs/hr',
      bufferCapacityValue: 180,
      bufferCapacityUnit: 'cases',
      bufferDemandPerHr: config.streamBCasesPerHr,
      connectedToIds: ['TRD-Z03-B02-SRT'],
      exceptionTriggers: [],
      traceabilityStageCode: 'L01-DSC',
      engineeringNote: 'Decline spiral & induction belt transferring picked cases down from L01 (+27 ft).',
    },
    {
      id: 'TRD-Z03-B02-SRT',
      code: 'B02',
      name: 'Automated Sliding-Shoe Case Sorter',
      streamId: 'STREAM_B_CASE_LTL',
      shippingMode: 'LTL',
      category: 'automated_case_sortation',
      sourceCoreFloor: null,
      bounds: bRow1[0],
      heightY: 14,
      cycleTimeSec: 3.0,
      parallelUnits: 1,
      rateUnit: 'cs/hr',
      bufferCapacityValue: 96,
      bufferCapacityUnit: 'cases',
      bufferDemandPerHr: config.streamBCasesPerHr,
      connectedToIds: ['TRD-Z03-B03-CON'],
      exceptionTriggers: ['EXC_BARCODE_FAIL', 'EXC_DAMAGED'],
      traceabilityStageCode: 'CASE-SORT',
      engineeringNote: 'High-speed divert sorter routing cases to order-specific accumulation lanes.',
    },
    {
      id: 'TRD-Z03-B03-CON',
      code: 'B03',
      name: 'Case Order Consolidation Buffer',
      streamId: 'STREAM_B_CASE_LTL',
      shippingMode: 'LTL',
      category: 'case_order_consolidation',
      sourceCoreFloor: null,
      bounds: bRow1[1],
      heightY: 14,
      cycleTimeSec: 3.6,
      parallelUnits: 1,
      rateUnit: 'cs/hr',
      bufferCapacityValue: 240,
      bufferCapacityUnit: 'cases',
      bufferDemandPerHr: config.streamBCasesPerHr,
      connectedToIds: ['TRD-Z03-B04-PLT'],
      exceptionTriggers: ['EXC_INCOMPLETE_ORDER', 'EXC_QTY_MISMATCH'],
      traceabilityStageCode: 'CASE-CONS',
      engineeringNote: 'Zero-pressure accumulation lanes holding incomplete multi-line LTL orders.',
    },
    {
      id: 'TRD-Z03-B04-PLT',
      code: 'B04',
      name: 'Mixed-SKU Robotic Palletizer Cell',
      streamId: 'STREAM_B_CASE_LTL',
      shippingMode: 'LTL',
      category: 'robotic_mixed_palletization',
      sourceCoreFloor: null,
      bounds: bRow1[2],
      heightY: 18,
      cycleTimeSec: 4.0,
      parallelUnits: 1,
      rateUnit: 'cs/hr',
      bufferCapacityValue: 48,
      bufferCapacityUnit: 'cases',
      bufferDemandPerHr: config.streamBCasesPerHr,
      connectedToIds: ['TRD-Z03-B05-OPT'],
      exceptionTriggers: ['EXC_DAMAGED'],
      traceabilityStageCode: 'ROBO-PLT',
      engineeringNote: 'Twin articulated vacuum-gripper robots building heterogeneous rainbow pallets.',
    },
    {
      id: 'TRD-Z03-B05-OPT',
      code: 'B05',
      name: 'Pallet Pattern Optimization Controller',
      streamId: 'STREAM_B_CASE_LTL',
      shippingMode: 'LTL',
      category: 'pallet_pattern_optimization',
      sourceCoreFloor: null,
      bounds: bRow2[2],
      heightY: 11,
      cycleTimeSec: 3.2,
      parallelUnits: 1,
      rateUnit: 'cs/hr',
      bufferCapacityValue: 16,
      bufferCapacityUnit: 'recipes',
      bufferDemandPerHr: config.streamBCasesPerHr,
      connectedToIds: ['TRD-Z03-B06-STB'],
      exceptionTriggers: ['EXC_WEIGHT_DISCREPANCY'],
      traceabilityStageCode: 'PAT-OPT',
      engineeringNote: '3D heavy-bottom-up cube & crush-limit stacking optimizer linked to WCS.',
    },
    {
      id: 'TRD-Z03-B06-STB',
      code: 'B06',
      name: 'Vision & Tilt Pallet Stability Gate',
      streamId: 'STREAM_B_CASE_LTL',
      shippingMode: 'LTL',
      category: 'pallet_stability_verification',
      sourceCoreFloor: null,
      bounds: bRow2[1],
      heightY: 13,
      cycleTimeSec: 3.5,
      parallelUnits: 1,
      rateUnit: 'cs/hr',
      bufferCapacityValue: 8,
      bufferCapacityUnit: 'pallets',
      bufferDemandPerHr: config.streamBCasesPerHr,
      connectedToIds: ['TRD-Z03-B07-WRP'],
      exceptionTriggers: ['EXC_WEIGHT_DISCREPANCY', 'EXC_DAMAGED'],
      traceabilityStageCode: 'PLT-STAB',
      engineeringNote: '3D verticality, center-of-gravity & scale verification before wrapping.',
    },
    {
      id: 'TRD-Z03-B07-WRP',
      code: 'B07',
      name: 'LTL Stretch Wrap & PRO-Label Station',
      streamId: 'STREAM_B_CASE_LTL',
      shippingMode: 'LTL',
      category: 'ltl_wrap_and_label',
      sourceCoreFloor: null,
      bounds: bRow2[0],
      heightY: 13,
      cycleTimeSec: 3.8,
      parallelUnits: 1,
      rateUnit: 'cs/hr',
      bufferCapacityValue: 8,
      bufferCapacityUnit: 'pallets',
      bufferDemandPerHr: config.streamBCasesPerHr,
      connectedToIds: ['TRD-Z03-BUF-LTL'],
      exceptionTriggers: ['EXC_BARCODE_FAIL'],
      traceabilityStageCode: 'LTL-WRP-LBL',
      engineeringNote: 'Heavy-gauge LTL cornerboard wrap + SSCC-18 / carrier PRO label application.',
    }
  );

  // ---------------------------------------------------------------------------
  // 6. STREAM C — EACH & PARCEL (L02 +54 ft -> PARCEL)
  // ---------------------------------------------------------------------------
  const cDischargeRect = makeBounds(colCMinX + 60, colCMaxX - 60, band1MinZ, band1MaxZ);
  const cRow1 = layoutHorizontalRow(4, colCMinX, colCMaxX, band2aMinZ, band2aMaxZ, 4.5);
  const cRow2 = layoutHorizontalRow(4, colCMinX, colCMaxX, band2bMinZ, band2bMaxZ, 4.5);

  drafts.push(
    {
      id: 'TRD-Z03-C01-DSC',
      code: 'C01',
      name: 'L02 Each-Picking Tote Decline Interface',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'l02_each_discharge',
      sourceCoreFloor: 'L02',
      bounds: cDischargeRect,
      heightY: 36,
      cycleTimeSec: 1.4,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 320,
      bufferCapacityUnit: 'totes',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C02-CON'],
      exceptionTriggers: [],
      traceabilityStageCode: 'L02-DSC',
      engineeringNote: 'High-speed tote spiral declining from Z02 L02 goods-to-person pods (+54 ft).',
    },
    {
      id: 'TRD-Z03-C02-CON',
      code: 'C02',
      name: 'Multi-Item Order Consolidation Wall',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'each_order_consolidation',
      sourceCoreFloor: null,
      bounds: cRow1[0],
      heightY: 14,
      cycleTimeSec: 1.5,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 260,
      bufferCapacityUnit: 'orders',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C03-BOX'],
      exceptionTriggers: ['EXC_INCOMPLETE_ORDER', 'EXC_QTY_MISMATCH'],
      traceabilityStageCode: 'EACH-CONS',
      engineeringNote: 'Put-wall consolidation matching split L02 picks into complete customer orders.',
    },
    {
      id: 'TRD-Z03-C03-BOX',
      code: 'C03',
      name: 'Automated Carton Size Selection Unit',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'automated_carton_selection',
      sourceCoreFloor: null,
      bounds: cRow1[1],
      heightY: 11,
      cycleTimeSec: 1.35,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 30,
      bufferCapacityUnit: 'cartons',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C04-ERC'],
      exceptionTriggers: ['EXC_DAMAGED'],
      traceabilityStageCode: 'CTN-SEL',
      engineeringNote: 'Volumetric cartonization optimizer selecting smallest DIM-weight box footprint.',
    },
    {
      id: 'TRD-Z03-C04-ERC',
      code: 'C04',
      name: 'High-Speed Automated Carton Erector',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'carton_erection',
      sourceCoreFloor: null,
      bounds: cRow1[2],
      heightY: 11,
      cycleTimeSec: 1.45,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 40,
      bufferCapacityUnit: 'cartons',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C05-PKG'],
      exceptionTriggers: ['EXC_DAMAGED'],
      traceabilityStageCode: 'CTN-ERECT',
      engineeringNote: 'Multi-hopper corrugated case erector + bottom tape applicator.',
    },
    {
      id: 'TRD-Z03-C05-PKG',
      code: 'C05',
      name: 'Protective Void-Fill & Dunnage Station',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'protective_packaging',
      sourceCoreFloor: null,
      bounds: cRow1[3],
      heightY: 11,
      cycleTimeSec: 1.55,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 40,
      bufferCapacityUnit: 'cartons',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C06-WGT'],
      exceptionTriggers: ['EXC_DAMAGED'],
      traceabilityStageCode: 'DUNNAGE',
      engineeringNote: 'Automated paper/air-pillow void fill + pack-slip insertion.',
    },
    {
      id: 'TRD-Z03-C06-WGT',
      code: 'C06',
      name: 'In-Motion Parcel Checkweigher',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'parcel_weight_verification',
      sourceCoreFloor: null,
      bounds: cRow2[3],
      heightY: 10,
      cycleTimeSec: 1.3,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 20,
      bufferCapacityUnit: 'cartons',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C07-SEL'],
      exceptionTriggers: ['EXC_WEIGHT_DISCREPANCY', 'EXC_QTY_MISMATCH'],
      traceabilityStageCode: 'PCL-CHKWT',
      engineeringNote: 'Compares measured gross parcel weight vs SKU catalog tolerance (+/- 0.08 lb).',
    },
    {
      id: 'TRD-Z03-C07-SEL',
      code: 'C07',
      name: 'Random-Size Automated Carton Sealer',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'carton_sealing',
      sourceCoreFloor: null,
      bounds: cRow2[2],
      heightY: 10,
      cycleTimeSec: 1.4,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 20,
      bufferCapacityUnit: 'cartons',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C08-LBL'],
      exceptionTriggers: ['EXC_DAMAGED'],
      traceabilityStageCode: 'CTN-SEAL',
      engineeringNote: 'Height-sensing top flap folder and tamper-evident water-activated taper.',
    },
    {
      id: 'TRD-Z03-C08-LBL',
      code: 'C08',
      name: 'Print-and-Apply Carrier Labeler',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'parcel_print_apply_label',
      sourceCoreFloor: null,
      bounds: cRow2[1],
      heightY: 11,
      cycleTimeSec: 1.35,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 20,
      bufferCapacityUnit: 'cartons',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-C09-SRT'],
      exceptionTriggers: ['EXC_BARCODE_FAIL'],
      traceabilityStageCode: 'PCL-LBL',
      engineeringNote: 'Applies carrier tracking barcode & rate-shopped manifest label with top camera check.',
    },
    {
      id: 'TRD-Z03-C09-SRT',
      code: 'C09',
      name: 'Bomb-Bay / Cross-Belt Parcel Sorter',
      streamId: 'STREAM_C_EACH_PARCEL',
      shippingMode: 'PARCEL',
      category: 'parcel_sortation',
      sourceCoreFloor: null,
      bounds: cRow2[0],
      heightY: 13,
      cycleTimeSec: 1.45,
      parallelUnits: 1,
      rateUnit: 'parcels/hr',
      bufferCapacityValue: 120,
      bufferCapacityUnit: 'cartons',
      bufferDemandPerHr: config.streamCParcelsPerHr,
      connectedToIds: ['TRD-Z03-BUF-PCL'],
      exceptionTriggers: ['EXC_BARCODE_FAIL'],
      traceabilityStageCode: 'PCL-SORT',
      engineeringNote: 'Routes sealed parcels into carrier manifest chutes & outbound buffer bank.',
    }
  );

  const assets = drafts.map(finalizeAsset);
  const assetById = new Map<string, OutboundAssetRecord>(assets.map((a) => [a.id, a]));
  const docks = assets.filter((a) => a.category === 'outbound_dock_door');

  // ---------------------------------------------------------------------------
  // 7. Stream Definitions & Bottleneck Calculations
  // ---------------------------------------------------------------------------
  const buildStreamSpec = (
    id: Exclude<OutboundStreamId, 'EXCEPTION_HANDLING'>,
    code: 'A' | 'B' | 'C',
    label: string,
    shippingMode: ShippingModeId,
    sourceFloor: FloorLevelId,
    sourceElevationFt: number,
    operationIds: string[],
    stagingAssetId: string,
    bufferAssetId: string,
    carrierLaneAssetId: string,
    dockIds: string[],
    targetDemandPerHr: number,
    rateUnit: string,
    colorHex: string
  ): OutboundStreamSpec => {
    const chainAssets = operationIds
      .map((oid) => assetById.get(oid))
      .filter((a): a is OutboundAssetRecord => Boolean(a));
    const coreStart = chainAssets[0];
    const lastDock = assetById.get(dockIds[Math.floor(dockIds.length / 2)]);
    const waypointsWorld: Array<readonly [number, number, number]> = [
      [coreStart.centerWorld[0], sourceElevationFt + 2, zMin - 18],
      [coreStart.centerWorld[0], sourceElevationFt + 2, coreStart.centerWorld[2]],
      ...chainAssets.map(
        (a): readonly [number, number, number] => [a.centerWorld[0], 4.5, a.centerWorld[2]]
      ),
      ...(lastDock
        ? [[lastDock.centerWorld[0], 4.5, lastDock.centerWorld[2]] as const]
        : []),
    ];

    let bottleneckOp = chainAssets[0];
    for (const op of chainAssets) {
      if (op.effectiveCapacityPerHr < bottleneckOp.effectiveCapacityPerHr) {
        bottleneckOp = op;
      }
    }
    const totalCycleSec = chainAssets.reduce((sum, op) => sum + op.cycleTimeSec, 0);
    const residencyMin = chainAssets.reduce(
      (sum, op) => sum + (op.bufferResidencyMin ?? 0.5),
      0
    );

    return {
      id,
      code,
      label,
      shippingMode,
      sourceFloor,
      sourceElevationFt,
      operationIds,
      stagingAssetId,
      bufferAssetId,
      carrierLaneAssetId,
      dockIds,
      waypointsWorld,
      targetDemandPerHr,
      bottleneckOperationId: bottleneckOp.id,
      bottleneckCapacityPerHr: bottleneckOp.effectiveCapacityPerHr,
      rateUnit,
      endToEndNominalLeadTimeMin: round2(totalCycleSec / 60 + residencyMin),
      colorHex,
    };
  };

  const streams: OutboundStreamSpec[] = [
    buildStreamSpec(
      'STREAM_A_PALLET',
      'A',
      'Stream A — Full Pallet (L00 -> FTL)',
      'FTL',
      'L00',
      0,
      [
        'TRD-Z03-A01-EXT',
        'TRD-Z03-A02-IDV',
        'TRD-Z03-A03-WDM',
        'TRD-Z03-A04-WRP',
        'TRD-Z03-A05-LBL',
        'TRD-Z03-BUF-FTL',
        'TRD-Z03-STG-FTL',
        'TRD-Z03-CLN-FTL',
      ],
      'TRD-Z03-STG-FTL',
      'TRD-Z03-BUF-FTL',
      'TRD-Z03-CLN-FTL',
      ftlDockIds,
      config.streamAPalletsPerHr,
      'plt/hr',
      '#16a34a'
    ),
    buildStreamSpec(
      'STREAM_B_CASE_LTL',
      'B',
      'Stream B — Case & LTL (L01 -> LTL)',
      'LTL',
      'L01',
      27,
      [
        'TRD-Z03-B01-DSC',
        'TRD-Z03-B02-SRT',
        'TRD-Z03-B03-CON',
        'TRD-Z03-B04-PLT',
        'TRD-Z03-B05-OPT',
        'TRD-Z03-B06-STB',
        'TRD-Z03-B07-WRP',
        'TRD-Z03-BUF-LTL',
        'TRD-Z03-STG-LTL',
        'TRD-Z03-CLN-LTL',
      ],
      'TRD-Z03-STG-LTL',
      'TRD-Z03-BUF-LTL',
      'TRD-Z03-CLN-LTL',
      ltlDockIds,
      config.streamBCasesPerHr,
      'cs/hr',
      '#0284c7'
    ),
    buildStreamSpec(
      'STREAM_C_EACH_PARCEL',
      'C',
      'Stream C — Each & Parcel (L02 -> Parcel)',
      'PARCEL',
      'L02',
      54,
      [
        'TRD-Z03-C01-DSC',
        'TRD-Z03-C02-CON',
        'TRD-Z03-C03-BOX',
        'TRD-Z03-C04-ERC',
        'TRD-Z03-C05-PKG',
        'TRD-Z03-C06-WGT',
        'TRD-Z03-C07-SEL',
        'TRD-Z03-C08-LBL',
        'TRD-Z03-C09-SRT',
        'TRD-Z03-BUF-PCL',
        'TRD-Z03-STG-PCL',
        'TRD-Z03-CLN-PCL',
      ],
      'TRD-Z03-STG-PCL',
      'TRD-Z03-BUF-PCL',
      'TRD-Z03-CLN-PCL',
      parcelDockIds,
      config.streamCParcelsPerHr,
      'parcels/hr',
      '#7c3aed'
    ),
  ];

  // ---------------------------------------------------------------------------
  // 8. Dedicated FTL, LTL & Parcel Shipping Area Summaries
  // ---------------------------------------------------------------------------
  const shippingAreas: OutboundShippingAreaSummary[] = [
    {
      mode: 'FTL',
      label: 'FTL Full-Pallet Shipping Area',
      boundsFt: makeBounds(colAMinX, colAMaxX, band3MinZ, dockMaxZ),
      dockIds: ftlDockIds,
      dockCount: ftlDockIds.length,
      carrierLaneIds: ['TRD-Z03-CLN-FTL'],
      stagingAssetIds: ['TRD-Z03-STG-FTL'],
      bufferAssetIds: ['TRD-Z03-BUF-FTL'],
      laneCount: config.ftlStagingLanes,
      totalBufferCapacity: config.ftlBufferCapacityPallets,
      bufferUnit: 'pallets',
      nominalDispatchPerHr: config.streamAPalletsPerHr,
      dispatchUnit: 'plt/hr',
      colorHex: '#16a34a',
    },
    {
      mode: 'LTL',
      label: 'LTL Mixed-Pallet Shipping Area',
      boundsFt: makeBounds(colBMinX, colBMaxX, band3MinZ, dockMaxZ),
      dockIds: ltlDockIds,
      dockCount: ltlDockIds.length,
      carrierLaneIds: ['TRD-Z03-CLN-LTL'],
      stagingAssetIds: ['TRD-Z03-STG-LTL'],
      bufferAssetIds: ['TRD-Z03-BUF-LTL'],
      laneCount: config.ltlStagingLanes,
      totalBufferCapacity: config.ltlBufferCapacityPallets,
      bufferUnit: 'pallets',
      nominalDispatchPerHr: estimatedLtlPalletsPerHr,
      dispatchUnit: 'plt/hr',
      colorHex: '#0284c7',
    },
    {
      mode: 'PARCEL',
      label: 'Parcel Small-Pack Shipping Area',
      boundsFt: makeBounds(colCMinX, colCMaxX, band3MinZ, dockMaxZ),
      dockIds: parcelDockIds,
      dockCount: parcelDockIds.length,
      carrierLaneIds: ['TRD-Z03-CLN-PCL'],
      stagingAssetIds: ['TRD-Z03-STG-PCL'],
      bufferAssetIds: ['TRD-Z03-BUF-PCL'],
      laneCount: config.parcelCarrierLanes,
      totalBufferCapacity: config.parcelBufferCapacityCartons,
      bufferUnit: 'cartons',
      nominalDispatchPerHr: config.streamCParcelsPerHr,
      dispatchUnit: 'cartons/hr',
      colorHex: '#7c3aed',
    },
  ];

  // ---------------------------------------------------------------------------
  // 9. Five Exception Diversion Pathways
  // ---------------------------------------------------------------------------
  const excW = assetById.get('TRD-Z03-EXC-W')!;
  const excE = assetById.get('TRD-Z03-EXC-E')!;
  const pctFactor = config.exceptionDiversionPct / 100;

  const mkExceptionPath = (
    type: ExceptionDiversionType,
    code: string,
    label: string,
    triggerRule: string,
    resolutionAction: string,
    sourceIds: string[],
    hospital: OutboundAssetRecord,
    diversionRate: number,
    reworkMin: number,
    colorHex: string
  ): ExceptionDiversionPath => {
    const src = assetById.get(sourceIds[0])!;
    return {
      type,
      code,
      label,
      triggerRule,
      resolutionAction,
      sourceAssetIds: sourceIds,
      targetHospitalAssetId: hospital.id,
      waypointsWorld: [
        [src.centerWorld[0], 5.5, src.centerWorld[2]],
        [hospital.centerWorld[0], 5.5, src.centerWorld[2]],
        [hospital.centerWorld[0], 5.5, hospital.centerWorld[2]],
      ],
      nominalDiversionRatePerHr: round2(Math.max(0.5, diversionRate)),
      nominalReworkMinutes: reworkMin,
      colorHex,
    };
  };

  const exceptionPaths: ExceptionDiversionPath[] = [
    mkExceptionPath(
      'EXC_DAMAGED',
      'E1',
      'Damaged Product Diversion',
      'Visual crush/puncture fault at wrapper, erector, or stability gate',
      'Re-palletize / re-pack undamaged goods & quarantine damaged SKUs',
      ['TRD-Z03-A04-WRP', 'TRD-Z03-B04-PLT', 'TRD-Z03-C07-SEL'],
      excW,
      (config.streamAPalletsPerHr + config.streamCParcelsPerHr * 0.05) * pctFactor,
      12,
      '#dc2626'
    ),
    mkExceptionPath(
      'EXC_QTY_MISMATCH',
      'E2',
      'Incorrect Quantity Diversion',
      'Picked item/case scan count != WMS order manifest',
      'Trigger hot-pick replenishment from Z02/Z04 or adjust ASN invoice',
      ['TRD-Z03-B03-CON', 'TRD-Z03-C02-CON', 'TRD-Z03-A02-IDV'],
      excE,
      (config.streamBCasesPerHr * 0.08 + config.streamCParcelsPerHr * 0.05) * pctFactor,
      9,
      '#ea580c'
    ),
    mkExceptionPath(
      'EXC_BARCODE_FAIL',
      'E3',
      'Barcode / No-Read Failure',
      'Unreadable GS1/SSCC-18 or carrier tracking label at scanner portal',
      'Manual print-and-apply label reprint & quality re-scan',
      ['TRD-Z03-A05-LBL', 'TRD-Z03-B02-SRT', 'TRD-Z03-C08-LBL'],
      excW,
      (config.streamAPalletsPerHr + config.streamBCasesPerHr * 0.05 + config.streamCParcelsPerHr * 0.1) * pctFactor,
      4,
      '#e11d48'
    ),
    mkExceptionPath(
      'EXC_WEIGHT_DISCREPANCY',
      'E4',
      'Weight Discrepancy Diversion',
      'Measured gross weight outside SKU master tolerance window',
      'Open audit & content count checkweigh verification',
      ['TRD-Z03-A03-WDM', 'TRD-Z03-B06-STB', 'TRD-Z03-C06-WGT'],
      excW,
      (config.streamAPalletsPerHr + config.streamCParcelsPerHr * 0.12) * pctFactor,
      7,
      '#f59e0b'
    ),
    mkExceptionPath(
      'EXC_INCOMPLETE_ORDER',
      'E5',
      'Incomplete Order Hold',
      'Multi-stream or multi-line order missing residual totes/cases at cutoff',
      'Stage partial order in East exception hold until remainder arrives',
      ['TRD-Z03-C02-CON', 'TRD-Z03-B03-CON', 'TRD-Z03-STG-LTL'],
      excE,
      config.streamCParcelsPerHr * 0.15 * pctFactor,
      15,
      '#b45309'
    ),
  ];

  // ---------------------------------------------------------------------------
  // 10. End-to-End Traceability Chains (Origin Location -> Final Handling Unit)
  // ---------------------------------------------------------------------------
  const buildChain = (stream: OutboundStreamSpec): OutboundTraceabilityChain => {
    let cumSec = 0;
    const checkpoints = stream.operationIds.map((id) => {
      const a = assetById.get(id)!;
      cumSec += a.cycleTimeSec;
      return {
        stationId: a.id,
        stageCode: a.traceabilityStageCode,
        verificationType:
          a.exceptionTriggers.length > 0 ? a.exceptionTriggers.join(' / ') : 'HANDOFF_SCAN',
        cumulativeSec: round2(cumSec),
      };
    });

    if (stream.code === 'A') {
      return {
        streamId: stream.id,
        shippingMode: 'FTL',
        sampleOriginZoneId: 'Z02',
        sampleOriginLocationId: 'TRD-Z02-L00-BAY18-POS042',
        sampleSourceUnitId: 'LPN-PAL-00084912',
        sampleOrderId: 'ORD-FTL-2026-9014',
        checkpoints,
        finalHandlingUnitType: 'GS1-128 SSCC-18 Full Pallet',
        sampleFinalHandlingUnitId: '00108142990008491204',
        shipmentBufferId: stream.bufferAssetId,
        carrierLaneId: stream.carrierLaneAssetId,
        dockDoorId: stream.dockIds[0],
        custodyContinuityVerified: checkpoints.length >= 6 && stream.dockIds.length > 0,
      };
    }
    if (stream.code === 'B') {
      return {
        streamId: stream.id,
        shippingMode: 'LTL',
        sampleOriginZoneId: 'Z02',
        sampleOriginLocationId: 'TRD-Z02-L01-BAY24-POS118',
        sampleSourceUnitId: 'CASE-MCU-00419283',
        sampleOrderId: 'ORD-LTL-2026-5521',
        checkpoints,
        finalHandlingUnitType: 'Mixed-SKU LTL SSCC-18 Pallet',
        sampleFinalHandlingUnitId: '00108142990055210088',
        shipmentBufferId: stream.bufferAssetId,
        carrierLaneId: stream.carrierLaneAssetId,
        dockDoorId: stream.dockIds[0],
        custodyContinuityVerified: checkpoints.length >= 8 && stream.dockIds.length > 0,
      };
    }
    return {
      streamId: stream.id,
      shippingMode: 'PARCEL',
      sampleOriginZoneId: 'Z04',
      sampleOriginLocationId: 'TRD-Z04-SEL-R02-B04-L02-P01',
      sampleSourceUnitId: 'TOTE-MSU-00921844',
      sampleOrderId: 'ORD-PCL-2026-77409',
      checkpoints,
      finalHandlingUnitType: 'Carrier Parcel Tracking Carton',
      sampleFinalHandlingUnitId: '1Z999AA10198273645',
      shipmentBufferId: stream.bufferAssetId,
      carrierLaneId: stream.carrierLaneAssetId,
      dockDoorId: stream.dockIds[0],
      custodyContinuityVerified: checkpoints.length >= 9 && stream.dockIds.length > 0,
    };
  };

  const traceabilityChains = streams.map(buildChain);

  // ---------------------------------------------------------------------------
  // 11. Separated MHE & Pedestrian Corridors
  // ---------------------------------------------------------------------------
  const corridors: OutboundCorridorSpec[] = [
    {
      id: 'TRD-Z03-COR-MHE-SHIP',
      label: 'South Shipping MHE Forklift & Tugger Cross-Aisle',
      trafficType: 'MHE',
      boundsFt: makeBounds(colAMinX, colCMaxX, corrMheMinZ, corrMheMaxZ, 0, 14),
      widthFt: round2(colCMaxX - colAMinX),
      lengthFt: round2(corrMheMaxZ - corrMheMinZ),
    },
    {
      id: 'TRD-Z03-COR-PED-SOUTH',
      label: 'Separated Dock Apron Pedestrian Safety Walkway',
      trafficType: 'PEDESTRIAN',
      boundsFt: makeBounds(colAMinX, colCMaxX, corrPedMinZ, corrPedMaxZ, 0, 9),
      widthFt: round2(colCMaxX - colAMinX),
      lengthFt: round2(corrPedMaxZ - corrPedMinZ),
    },
  ];

  // ---------------------------------------------------------------------------
  // 12. Engineering Validation Invariants
  // ---------------------------------------------------------------------------
  const seenIds = new Set<string>();
  let allIdsUnique = true;
  const outOfBoundsIds: string[] = [];
  for (const asset of assets) {
    if (seenIds.has(asset.id)) allIdsUnique = false;
    seenIds.add(asset.id);
    if (
      asset.worldBounds.minX < b.minX - 0.05 ||
      asset.worldBounds.maxX > b.maxX + 0.05 ||
      asset.worldBounds.minZ < b.minZ - 0.05 ||
      asset.worldBounds.maxZ > b.maxZ + 0.05
    ) {
      outOfBoundsIds.push(asset.id);
    }
  }

  const overlapPairs: Array<readonly [string, string]> = [];
  for (let i = 0; i < assets.length; i += 1) {
    for (let j = i + 1; j < assets.length; j += 1) {
      if (overlaps2D(assets[i].worldBounds, assets[j].worldBounds)) {
        overlapPairs.push([assets[i].id, assets[j].id]);
      }
    }
  }

  const validation = {
    allIdsUnique,
    allWithinZ03Bounds: outOfBoundsIds.length === 0,
    outOfBoundsIds,
    zeroAssetOverlaps: overlapPairs.length === 0,
    overlapPairs,
    allThreeStreamsComplete:
      streams.length === 3 &&
      streams[0].operationIds.length >= 8 &&
      streams[1].operationIds.length >= 10 &&
      streams[2].operationIds.length >= 12,
    allFiveExceptionsRouted: exceptionPaths.length === 5,
    allShippingAreasPresent: shippingAreas.length === 3,
    allTraceabilityChainsContinuous: traceabilityChains.every((c) => c.custodyContinuityVerified),
    allValid: false,
  };
  validation.allValid =
    validation.allIdsUnique &&
    validation.allWithinZ03Bounds &&
    validation.zeroAssetOverlaps &&
    validation.allThreeStreamsComplete &&
    validation.allFiveExceptionsRouted &&
    validation.allShippingAreasPresent &&
    validation.allTraceabilityChainsContinuous;

  return {
    zoneId: 'Z03',
    z03Bounds: b,
    z03ClearHeightFt: z03Zone.clearHeightFt,
    config,
    assets,
    assetById,
    docks,
    streams,
    shippingAreas,
    exceptionPaths,
    traceabilityChains,
    corridors,
    summary: {
      z03GrossAreaSqFt: round2((b.maxX - b.minX) * (b.maxZ - b.minZ)),
      totalAssets: assets.length,
      totalDockDoors: docks.length,
      ftlDockCount: config.ftlDockCount,
      ltlDockCount: config.ltlDockCount,
      parcelDockCount: config.parcelDockCount,
      streamABottleneckPalletsPerHr: streams[0].bottleneckCapacityPerHr,
      streamBBottleneckCasesPerHr: streams[1].bottleneckCapacityPerHr,
      streamCBottleneckParcelsPerHr: streams[2].bottleneckCapacityPerHr,
      totalBufferPositions:
        config.ftlBufferCapacityPallets +
        config.ltlBufferCapacityPallets +
        config.parcelBufferCapacityCartons,
      exceptionHospitalCount: 2,
      isVerifiedOperationalThroughput: false,
      disclaimer: OUTBOUND_DISCLAIMER,
    },
    validation,
  };
}
