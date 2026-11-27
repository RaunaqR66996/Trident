import type {
  PrimaryZoneDefinition,
  WorldBoundsFt,
} from '../facility/masterFacilityTypes';
import type {
  InboundAssetCategory,
  InboundAssetRecord,
  InboundAssumptionEntry,
  InboundCirculationCorridor,
  InboundOperationsConfig,
  InboundOperationsData,
  InboundPathwayId,
  InboundPathwaySpec,
  VerificationCapabilities,
} from './inboundOperationsTypes';

export const INBOUND_PARAM_LIMITS = {
  dockDoorCount: { min: 8, max: 36, step: 2 },
  palletStagingLaneCount: { min: 4, max: 10, step: 1 },
  depalletizerCount: { min: 1, max: 4, step: 1 },
  pathwayAPalletsPerHr: { min: 20, max: 300, step: 5 },
  bufferL00CapacityPallets: { min: 12, max: 160, step: 4 },
  pathwayBCasesPerHr: { min: 120, max: 2400, step: 40 },
  bufferL01CapacityCases: { min: 60, max: 1200, step: 20 },
  pathwayCUnitsPerHr: { min: 300, max: 6000, step: 100 },
  bufferL02CapacityTotes: { min: 80, max: 1800, step: 20 },
  mheMainAisleWidthFt: { min: 10, max: 20, step: 1 },
  defaultMaintenanceClearanceFt: { min: 3, max: 10, step: 0.5 },
} as const;

export const DEFAULT_INBOUND_OPERATIONS_CONFIG: InboundOperationsConfig = {
  dockDoorCount: 24,
  dockDoorWidthFt: 9,
  dockDoorHeightFt: 10,
  dockLevelerWidthFt: 7,
  dockLevelerLengthFt: 8,
  dockLevelerCapacityLbs: 40_000,

  palletStagingLaneCount: 6,
  palletsPerStagingLane: 16,
  depalletizerCount: 2,

  pathwayAPalletsPerHr: 90,
  bufferL00CapacityPallets: 48,

  pathwayBCasesPerHr: 720,
  bufferL01CapacityCases: 320,

  pathwayCUnitsPerHr: 1800,
  bufferL02CapacityTotes: 480,

  mheMainAisleWidthFt: 14,
  mheCrossAisleWidthFt: 12,
  pedestrianWalkwayWidthFt: 5,
  defaultMaintenanceClearanceFt: 5,
};

const NO_VERIFICATION: VerificationCapabilities = {
  barcodeScan: false,
  lpnVerify: false,
  dwsCubeWeight: false,
  lotNumber: false,
  serialNumber: false,
  countryOfOrigin: false,
  expirationDate: false,
  qualitySampling: false,
};

const CATEGORY_LABELS: Record<InboundAssetCategory, string> = {
  receiving_dock: 'Receiving Dock & Leveler',
  trailer_unloading: 'Trailer Unloading Apron',
  pallet_staging_lane: 'Full-Pallet Staging Lane',
  loose_carton_receiving: 'Loose Carton Receiving',
  lpn_verification: 'Barcode & LPN Verification',
  dws_system: 'Dimension, Weigh & Scan (DWS)',
  npi_station: 'New Product Intro (NPI)',
  qa_inspection: 'Receiving QA & Compliance',
  damaged_segregation: 'Damaged Product Segregation',
  quarantine_discrepancy: 'Discrepancy & Quarantine',
  depalletizer: 'Depalletization Cell',
  empty_pallet_collector: 'Empty Pallet Collection',
  induction_buffer: 'Core Induction Buffer',
};

function clampVal(v: number, min: number, max: number, integer = false): number {
  if (!Number.isFinite(v)) return min;
  const clamped = Math.min(max, Math.max(min, v));
  return integer ? Math.round(clamped) : clamped;
}

export function clampInboundConfig(cfg: InboundOperationsConfig): InboundOperationsConfig {
  return {
    ...cfg,
    dockDoorCount: clampVal(
      cfg.dockDoorCount,
      INBOUND_PARAM_LIMITS.dockDoorCount.min,
      INBOUND_PARAM_LIMITS.dockDoorCount.max,
      true,
    ),
    palletStagingLaneCount: clampVal(
      cfg.palletStagingLaneCount,
      INBOUND_PARAM_LIMITS.palletStagingLaneCount.min,
      INBOUND_PARAM_LIMITS.palletStagingLaneCount.max,
      true,
    ),
    depalletizerCount: clampVal(
      cfg.depalletizerCount,
      INBOUND_PARAM_LIMITS.depalletizerCount.min,
      INBOUND_PARAM_LIMITS.depalletizerCount.max,
      true,
    ),
    pathwayAPalletsPerHr: clampVal(
      cfg.pathwayAPalletsPerHr,
      INBOUND_PARAM_LIMITS.pathwayAPalletsPerHr.min,
      INBOUND_PARAM_LIMITS.pathwayAPalletsPerHr.max,
      true,
    ),
    bufferL00CapacityPallets: clampVal(
      cfg.bufferL00CapacityPallets,
      INBOUND_PARAM_LIMITS.bufferL00CapacityPallets.min,
      INBOUND_PARAM_LIMITS.bufferL00CapacityPallets.max,
      true,
    ),
    pathwayBCasesPerHr: clampVal(
      cfg.pathwayBCasesPerHr,
      INBOUND_PARAM_LIMITS.pathwayBCasesPerHr.min,
      INBOUND_PARAM_LIMITS.pathwayBCasesPerHr.max,
      true,
    ),
    bufferL01CapacityCases: clampVal(
      cfg.bufferL01CapacityCases,
      INBOUND_PARAM_LIMITS.bufferL01CapacityCases.min,
      INBOUND_PARAM_LIMITS.bufferL01CapacityCases.max,
      true,
    ),
    pathwayCUnitsPerHr: clampVal(
      cfg.pathwayCUnitsPerHr,
      INBOUND_PARAM_LIMITS.pathwayCUnitsPerHr.min,
      INBOUND_PARAM_LIMITS.pathwayCUnitsPerHr.max,
      true,
    ),
    bufferL02CapacityTotes: clampVal(
      cfg.bufferL02CapacityTotes,
      INBOUND_PARAM_LIMITS.bufferL02CapacityTotes.min,
      INBOUND_PARAM_LIMITS.bufferL02CapacityTotes.max,
      true,
    ),
    mheMainAisleWidthFt: clampVal(
      cfg.mheMainAisleWidthFt,
      INBOUND_PARAM_LIMITS.mheMainAisleWidthFt.min,
      INBOUND_PARAM_LIMITS.mheMainAisleWidthFt.max,
    ),
    defaultMaintenanceClearanceFt: clampVal(
      cfg.defaultMaintenanceClearanceFt,
      INBOUND_PARAM_LIMITS.defaultMaintenanceClearanceFt.min,
      INBOUND_PARAM_LIMITS.defaultMaintenanceClearanceFt.max,
    ),
  };
}

function makeAsset(params: {
  id: string;
  code: string;
  name: string;
  category: InboundAssetCategory;
  pathwayId: InboundPathwayId;
  targetCoreFloor: 'L00' | 'L01' | 'L02' | null;
  minX: number;
  maxX: number;
  minY?: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  maintenanceClearanceFt: number;
  z01Bounds: WorldBoundsFt;
  processingRateValue?: number | null;
  processingRateUnit?: string | null;
  bufferCapacityValue?: number | null;
  bufferCapacityUnit?: string | null;
  verification?: Partial<VerificationCapabilities>;
  dockSpecs?: InboundAssetRecord['dockSpecs'];
  connectedToIds: readonly string[];
  engineeringNote: string;
}): InboundAssetRecord {
  const minY = params.minY ?? 0;
  const maxY = params.maxY;
  const minX = Number(params.minX.toFixed(3));
  const maxX = Number(params.maxX.toFixed(3));
  const minZ = Number(params.minZ.toFixed(3));
  const maxZ = Number(params.maxZ.toFixed(3));
  const mClr = params.maintenanceClearanceFt;

  return {
    id: params.id,
    code: params.code,
    name: params.name,
    category: params.category,
    categoryLabel: CATEGORY_LABELS[params.category],
    pathwayId: params.pathwayId,
    targetCoreFloor: params.targetCoreFloor,
    worldBounds: { minX, maxX, minY, maxY, minZ, maxZ },
    centerWorld: [
      Number(((minX + maxX) / 2).toFixed(2)),
      Number(((minY + maxY) / 2).toFixed(2)),
      Number(((minZ + maxZ) / 2).toFixed(2)),
    ],
    envelopeFt: {
      lengthX: Number((maxX - minX).toFixed(2)),
      depthZ: Number((maxZ - minZ).toFixed(2)),
      heightY: Number((maxY - minY).toFixed(2)),
    },
    maintenanceClearanceFt: mClr,
    maintenanceEnvelopeBounds: {
      minX: Math.max(params.z01Bounds.minX, Number((minX - mClr).toFixed(3))),
      maxX: Math.min(params.z01Bounds.maxX, Number((maxX + mClr).toFixed(3))),
      minY,
      maxY,
      minZ: Math.max(params.z01Bounds.minZ, Number((minZ - mClr).toFixed(3))),
      maxZ: Math.min(params.z01Bounds.maxZ, Number((maxZ + mClr).toFixed(3))),
    },
    processingRateValue: params.processingRateValue ?? null,
    processingRateUnit: params.processingRateUnit ?? null,
    bufferCapacityValue: params.bufferCapacityValue ?? null,
    bufferCapacityUnit: params.bufferCapacityUnit ?? null,
    verification: { ...NO_VERIFICATION, ...params.verification },
    dockSpecs: params.dockSpecs,
    connectedToIds: params.connectedToIds,
    engineeringNote: params.engineeringNote,
  };
}

/**
 * Builds the Stage 05.2.2 North Inbound Operations subsystem strictly inside Z01 bounds
 * with 3 independent material pathways routing to Z02 Core L00, L01, and L02.
 */
export function buildInboundOperationsModel(
  z01Zone: PrimaryZoneDefinition,
  rawConfig: InboundOperationsConfig = DEFAULT_INBOUND_OPERATIONS_CONFIG,
): InboundOperationsData {
  const config = clampInboundConfig(rawConfig);
  const zb = z01Zone.worldBounds;
  const spanZ = zb.maxZ - zb.minZ;

  // Map normalized Z coordinates so all 5 operational bands fit cleanly regardless of Z01 depth
  const zAt = (frac: number) => zb.minZ + spanZ * frac;
  const xMinWork = zb.minX + 24;
  const xMaxWork = zb.maxX - 24;
  const workSpanX = xMaxWork - xMinWork;

  // Sector splits: Pathway A (West 48%), Pathway B (Center-East 27%), Pathway C (East 25%)
  const pathASplitEnd = xMinWork + workSpanX * 0.48;
  const pathBSplitStart = pathASplitEnd + 14;
  const pathBSplitEnd = xMinWork + workSpanX * 0.74;
  const pathCSplitStart = pathBSplitEnd + 14;

  const assets: InboundAssetRecord[] = [];
  const mClr = Math.min(config.defaultMaintenanceClearanceFt, Math.max(2, spanZ * 0.04));

  // 1. Receiving Docks & Dock Levelers (Band: fZ 0.015 .. 0.085)
  const dockCount = config.dockDoorCount;
  const dockPitch = workSpanX / dockCount;
  const dockAIds: string[] = [];
  const dockBIds: string[] = [];
  const dockCIds: string[] = [];

  for (let i = 0; i < dockCount; i += 1) {
    const bayMinX = xMinWork + i * dockPitch + 2;
    const bayMaxX = xMinWork + (i + 1) * dockPitch - 2;
    const midX = (bayMinX + bayMaxX) / 2;
    const pathwayId: InboundPathwayId =
      midX <= pathASplitEnd
        ? 'PATH_A_L00'
        : midX <= pathBSplitEnd
          ? 'PATH_B_L01'
          : 'PATH_C_L02';
    const targetFloor =
      pathwayId === 'PATH_A_L00' ? 'L00' : pathwayId === 'PATH_B_L01' ? 'L01' : 'L02';
    const dockId = `TRD-Z01-DOCK-${String(i + 1).padStart(2, '0')}`;
    const unloadId =
      pathwayId === 'PATH_A_L00'
        ? 'TRD-Z01-UNLOAD-A'
        : pathwayId === 'PATH_B_L01'
          ? 'TRD-Z01-UNLOAD-B'
          : 'TRD-Z01-UNLOAD-C';

    if (pathwayId === 'PATH_A_L00') dockAIds.push(dockId);
    else if (pathwayId === 'PATH_B_L01') dockBIds.push(dockId);
    else dockCIds.push(dockId);

    const doorHalfW = Math.min((bayMaxX - bayMinX) / 2, Math.max(config.dockDoorWidthFt / 2 + 4, 8));
    assets.push(
      makeAsset({
        id: dockId,
        code: `D-${String(i + 1).padStart(2, '0')}`,
        name: `Receiving Dock Door ${String(i + 1).padStart(2, '0')}`,
        category: 'receiving_dock',
        pathwayId,
        targetCoreFloor: targetFloor,
        minX: midX - doorHalfW,
        maxX: midX + doorHalfW,
        maxY: config.dockDoorHeightFt + 2,
        minZ: zAt(0.015),
        maxZ: zAt(0.085),
        maintenanceClearanceFt: Math.min(3, mClr),
        z01Bounds: zb,
        processingRateValue: pathwayId === 'PATH_A_L00' ? 18 : pathwayId === 'PATH_B_L01' ? 140 : 280,
        processingRateUnit: pathwayId === 'PATH_A_L00' ? 'pallets/hr' : pathwayId === 'PATH_B_L01' ? 'cases/hr' : 'units/hr',
        dockSpecs: {
          dockNumber: i + 1,
          doorWidthFt: config.dockDoorWidthFt,
          doorHeightFt: config.dockDoorHeightFt,
          levelerWidthFt: config.dockLevelerWidthFt,
          levelerLengthFt: config.dockLevelerLengthFt,
          levelerCapacityLbs: config.dockLevelerCapacityLbs,
          restraintType: 'Hydraulic Vehicle Restraint + Pit Leveler',
        },
        connectedToIds: [unloadId],
        engineeringNote: `Assigned to ${pathwayId}; hydraulic ${config.dockLevelerWidthFt}×${config.dockLevelerLengthFt} ft dock leveler (${config.dockLevelerCapacityLbs.toLocaleString()} lbs).`,
      }),
    );
  }

  // 2. Trailer Unloading Areas (Band: fZ 0.10 .. 0.23)
  assets.push(
    makeAsset({
      id: 'TRD-Z01-UNLOAD-A',
      code: 'UNL-A',
      name: 'West Trailer Unloading Apron (Pathway A)',
      category: 'trailer_unloading',
      pathwayId: 'PATH_A_L00',
      targetCoreFloor: 'L00',
      minX: xMinWork,
      maxX: pathASplitEnd,
      maxY: 4,
      minZ: zAt(0.1),
      maxZ: zAt(0.23),
      maintenanceClearanceFt: 3,
      z01Bounds: zb,
      processingRateValue: config.pathwayAPalletsPerHr,
      processingRateUnit: 'pallets/hr',
      bufferCapacityValue: dockAIds.length * 4,
      bufferCapacityUnit: 'pallets',
      connectedToIds: ['TRD-Z01-PSTG-01', 'TRD-Z01-LPN-01'],
      engineeringNote: `Services ${dockAIds.length} full-pallet receiving docks with stand-up reach/counterbalance forklift staging.`,
    }),
    makeAsset({
      id: 'TRD-Z01-UNLOAD-B',
      code: 'UNL-B',
      name: 'Center Trailer Unloading & Telescopic Apron (Pathway B)',
      category: 'trailer_unloading',
      pathwayId: 'PATH_B_L01',
      targetCoreFloor: 'L01',
      minX: pathBSplitStart,
      maxX: pathBSplitEnd,
      maxY: 4,
      minZ: zAt(0.1),
      maxZ: zAt(0.23),
      maintenanceClearanceFt: 3,
      z01Bounds: zb,
      processingRateValue: config.pathwayBCasesPerHr,
      processingRateUnit: 'cases/hr',
      bufferCapacityValue: dockBIds.length * 24,
      bufferCapacityUnit: 'cases',
      connectedToIds: ['TRD-Z01-LCR-01', 'TRD-Z01-DEPAL-01'],
      engineeringNote: `Services ${dockBIds.length} case/mixed-load docks feeding telescopic belt & depalletization lines.`,
    }),
    makeAsset({
      id: 'TRD-Z01-UNLOAD-C',
      code: 'UNL-C',
      name: 'East Trailer Unloading Apron (Pathway C)',
      category: 'trailer_unloading',
      pathwayId: 'PATH_C_L02',
      targetCoreFloor: 'L02',
      minX: pathCSplitStart,
      maxX: xMaxWork,
      maxY: 4,
      minZ: zAt(0.1),
      maxZ: zAt(0.23),
      maintenanceClearanceFt: 3,
      z01Bounds: zb,
      processingRateValue: config.pathwayCUnitsPerHr,
      processingRateUnit: 'units/hr',
      bufferCapacityValue: dockCIds.length * 30,
      bufferCapacityUnit: 'totes',
      connectedToIds: ['TRD-Z01-LCR-02', 'TRD-Z01-NPI-01'],
      engineeringNote: `Services ${dockCIds.length} small-parcel / tote receiving docks routing to L02 each-pick induction.`,
    }),
  );

  // 3A. Pathway A Processing Row 1: Full-Pallet Staging Lanes (fZ 0.34 .. 0.49)
  const laneCount = config.palletStagingLaneCount;
  const laneSlotW = (pathASplitEnd - xMinWork) / laneCount;
  const stagingLaneIds: string[] = [];
  for (let l = 0; l < laneCount; l += 1) {
    const lMinX = xMinWork + l * laneSlotW + 4;
    const lMaxX = xMinWork + (l + 1) * laneSlotW - 4;
    const lid = `TRD-Z01-PSTG-${String(l + 1).padStart(2, '0')}`;
    stagingLaneIds.push(lid);
    assets.push(
      makeAsset({
        id: lid,
        code: `PSTG-${l + 1}`,
        name: `Full-Pallet Staging Lane ${l + 1}`,
        category: 'pallet_staging_lane',
        pathwayId: 'PATH_A_L00',
        targetCoreFloor: 'L00',
        minX: lMinX,
        maxX: lMaxX,
        maxY: 8.5,
        minZ: zAt(0.34),
        maxZ: zAt(0.49),
        maintenanceClearanceFt: 3,
        z01Bounds: zb,
        processingRateValue: Math.round(config.pathwayAPalletsPerHr / laneCount),
        processingRateUnit: 'pallets/hr',
        bufferCapacityValue: config.palletsPerStagingLane,
        bufferCapacityUnit: 'pallets',
        connectedToIds: ['TRD-Z01-LPN-01', 'TRD-Z01-QA-01', 'TRD-Z01-BUF-L00'],
        engineeringNote: `Floor-striped unitized pallet queue lane holding up to ${config.palletsPerStagingLane} GMA pallets prior to LPN check.`,
      }),
    );
  }

  // 3A-Row2 (Pathway A + Exceptions, fZ 0.52 .. 0.67): LPN-01, QA-01, EPAL-01, DMG-01, QRN-01
  const row3ASpan = pathASplitEnd - xMinWork;
  const blocksA: ReadonlyArray<{
    id: string;
    code: string;
    name: string;
    category: InboundAssetCategory;
    pathwayId: InboundPathwayId;
    targetFloor: 'L00' | null;
    fx0: number;
    fx1: number;
    heightY: number;
    rate: number | null;
    rateUnit: string | null;
    cap: number | null;
    capUnit: string | null;
    ver: Partial<VerificationCapabilities>;
    next: string[];
    note: string;
  }> = [
    {
      id: 'TRD-Z01-LPN-01',
      code: 'LPN-01',
      name: 'Barcode Scan & LPN Verification Gate 1',
      category: 'lpn_verification',
      pathwayId: 'PATH_A_L00',
      targetFloor: 'L00',
      fx0: 0.0,
      fx1: 0.21,
      heightY: 11,
      rate: config.pathwayAPalletsPerHr,
      rateUnit: 'pallets/hr',
      cap: 12,
      capUnit: 'pallets',
      ver: { barcodeScan: true, lpnVerify: true },
      next: ['TRD-Z01-BUF-L00', 'TRD-Z01-QRN-01'],
      note: '4-sided pallet optical LPN portal + overhead RF/vision barcode reader.',
    },
    {
      id: 'TRD-Z01-QA-01',
      code: 'QA-01',
      name: 'Receiving Quality & Compliance Inspection 1',
      category: 'qa_inspection',
      pathwayId: 'PATH_A_L00',
      targetFloor: 'L00',
      fx0: 0.23,
      fx1: 0.46,
      heightY: 9,
      rate: 45,
      rateUnit: 'lots/hr',
      cap: 16,
      capUnit: 'pallets',
      ver: {
        barcodeScan: true,
        lpnVerify: true,
        lotNumber: true,
        serialNumber: true,
        countryOfOrigin: true,
        expirationDate: true,
        qualitySampling: true,
      },
      next: ['TRD-Z01-BUF-L00', 'TRD-Z01-QRN-01'],
      note: 'Lot/batch, serial capture, country-of-origin, expiration verification & QA audit bench.',
    },
    {
      id: 'TRD-Z01-EPAL-01',
      code: 'EPAL',
      name: 'Empty Pallet Collection & Dispenser',
      category: 'empty_pallet_collector',
      pathwayId: 'EXCEPTION_SUPPORT',
      targetFloor: null,
      fx0: 0.48,
      fx1: 0.64,
      heightY: 10,
      rate: 120,
      rateUnit: 'pallets/hr',
      cap: 96,
      capUnit: 'empty pallets',
      ver: {},
      next: [],
      note: 'Captures stripped GMA pallets from depalletizers & damaged rework for baling/return.',
    },
    {
      id: 'TRD-Z01-DMG-01',
      code: 'DMG',
      name: 'Damaged Product Segregation Zone',
      category: 'damaged_segregation',
      pathwayId: 'EXCEPTION_SUPPORT',
      targetFloor: null,
      fx0: 0.66,
      fx1: 0.82,
      heightY: 8,
      rate: null,
      rateUnit: null,
      cap: 20,
      capUnit: 'pallet positions',
      ver: { barcodeScan: true, lpnVerify: true, qualitySampling: true },
      next: ['TRD-Z01-QRN-01'],
      note: 'Forklift-accessible hazard-striped hold cell isolating crush/leak inbound freight.',
    },
    {
      id: 'TRD-Z01-QRN-01',
      code: 'QRN',
      name: 'Inventory Discrepancy & Quarantine Cage',
      category: 'quarantine_discrepancy',
      pathwayId: 'EXCEPTION_SUPPORT',
      targetFloor: null,
      fx0: 0.84,
      fx1: 1.0,
      heightY: 10,
      rate: null,
      rateUnit: null,
      cap: 24,
      capUnit: 'quarantine bins',
      ver: {
        barcodeScan: true,
        lpnVerify: true,
        lotNumber: true,
        serialNumber: true,
        countryOfOrigin: true,
        expirationDate: true,
        qualitySampling: true,
      },
      next: [],
      note: 'Locked wire-mesh security quarantine for PO over/short/damaged & expired-lot holds.',
    },
  ];

  for (const b of blocksA) {
    assets.push(
      makeAsset({
        id: b.id,
        code: b.code,
        name: b.name,
        category: b.category,
        pathwayId: b.pathwayId,
        targetCoreFloor: b.targetFloor,
        minX: xMinWork + row3ASpan * b.fx0,
        maxX: xMinWork + row3ASpan * b.fx1,
        maxY: b.heightY,
        minZ: zAt(0.52),
        maxZ: zAt(0.67),
        maintenanceClearanceFt: mClr,
        z01Bounds: zb,
        processingRateValue: b.rate,
        processingRateUnit: b.rateUnit,
        bufferCapacityValue: b.cap,
        bufferCapacityUnit: b.capUnit,
        verification: b.ver,
        connectedToIds: b.next,
        engineeringNote: b.note,
      }),
    );
  }

  // 3B. Pathway B Sector (Center-East: X pathBSplitStart .. pathBSplitEnd)
  const bSpan = pathBSplitEnd - pathBSplitStart;
  assets.push(
    makeAsset({
      id: 'TRD-Z01-LCR-01',
      code: 'LCR-B',
      name: 'Loose Carton Receiving Line B (Cases)',
      category: 'loose_carton_receiving',
      pathwayId: 'PATH_B_L01',
      targetCoreFloor: 'L01',
      minX: pathBSplitStart,
      maxX: pathBSplitStart + bSpan * 0.42,
      maxY: 6.5,
      minZ: zAt(0.34),
      maxZ: zAt(0.49),
      maintenanceClearanceFt: mClr,
      z01Bounds: zb,
      processingRateValue: Math.round(config.pathwayBCasesPerHr * 0.45),
      processingRateUnit: 'cases/hr',
      bufferCapacityValue: 64,
      bufferCapacityUnit: 'cases',
      verification: { barcodeScan: true },
      connectedToIds: ['TRD-Z01-DWS-01', 'TRD-Z01-LPN-02'],
      engineeringNote: 'Extendable floor-loaded carton take-away conveyor feeding DWS-01.',
    }),
  );

  // Depalletizers (configurable 1..4 placed across Pathway B Row 3A right slice)
  const depalZoneStart = pathBSplitStart + bSpan * 0.45;
  const depalZoneEnd = pathBSplitEnd;
  const depalW = (depalZoneEnd - depalZoneStart) / config.depalletizerCount;
  const depalIds: string[] = [];
  for (let d = 0; d < config.depalletizerCount; d += 1) {
    const did = `TRD-Z01-DEPAL-${String(d + 1).padStart(2, '0')}`;
    depalIds.push(did);
    assets.push(
      makeAsset({
        id: did,
        code: `DEP-${d + 1}`,
        name: `Robotic / Semi-Auto Depalletizer ${d + 1}`,
        category: 'depalletizer',
        pathwayId: 'PATH_B_L01',
        targetCoreFloor: 'L01',
        minX: depalZoneStart + d * depalW + 2,
        maxX: depalZoneStart + (d + 1) * depalW - 2,
        maxY: 13.5,
        minZ: zAt(0.34),
        maxZ: zAt(0.49),
        maintenanceClearanceFt: mClr,
        z01Bounds: zb,
        processingRateValue: Math.round(
          (config.pathwayBCasesPerHr * 0.55) / config.depalletizerCount,
        ),
        processingRateUnit: 'cases/hr',
        bufferCapacityValue: 4,
        bufferCapacityUnit: 'pallet infeed spots',
        verification: { barcodeScan: true, lotNumber: true },
        connectedToIds: ['TRD-Z01-DWS-01', 'TRD-Z01-EPAL-01'],
        engineeringNote: 'Breaks mixed-SKU / single-SKU full pallets into individual cases & discharges empty GMA bases to EPAL.',
      }),
    );
  }

  // Pathway B Row 3B: DWS-01 + LPN-02
  assets.push(
    makeAsset({
      id: 'TRD-Z01-DWS-01',
      code: 'DWS-01',
      name: 'In-Motion Case Dimension, Weigh & Scan System',
      category: 'dws_system',
      pathwayId: 'PATH_B_L01',
      targetCoreFloor: 'L01',
      minX: pathBSplitStart,
      maxX: pathBSplitStart + bSpan * 0.56,
      maxY: 9.5,
      minZ: zAt(0.52),
      maxZ: zAt(0.67),
      maintenanceClearanceFt: mClr,
      z01Bounds: zb,
      processingRateValue: config.pathwayBCasesPerHr,
      processingRateUnit: 'cases/hr',
      bufferCapacityValue: 40,
      bufferCapacityUnit: 'cases',
      verification: { barcodeScan: true, lpnVerify: true, dwsCubeWeight: true },
      connectedToIds: ['TRD-Z01-LPN-02', 'TRD-Z01-BUF-L01'],
      engineeringNote: 'High-speed overhead laser dimensioner, in-motion checkweigher & 5-sided barcode tunnel.',
    }),
    makeAsset({
      id: 'TRD-Z01-LPN-02',
      code: 'LPN-02',
      name: 'Case Print-and-Apply & LPN Verification 2',
      category: 'lpn_verification',
      pathwayId: 'PATH_B_L01',
      targetCoreFloor: 'L01',
      minX: pathBSplitStart + bSpan * 0.6,
      maxX: pathBSplitEnd,
      maxY: 8.5,
      minZ: zAt(0.52),
      maxZ: zAt(0.67),
      maintenanceClearanceFt: mClr,
      z01Bounds: zb,
      processingRateValue: config.pathwayBCasesPerHr,
      processingRateUnit: 'cases/hr',
      bufferCapacityValue: 32,
      bufferCapacityUnit: 'cases',
      verification: { barcodeScan: true, lpnVerify: true, lotNumber: true, expirationDate: true },
      connectedToIds: ['TRD-Z01-BUF-L01', 'TRD-Z01-QRN-01'],
      engineeringNote: 'Applies WMS license-plate labels to decanted cases and diverts unreadable cartons to QRN.',
    }),
  );

  // 3C. Pathway C Sector (East: X pathCSplitStart .. xMaxWork)
  const cSpan = xMaxWork - pathCSplitStart;
  assets.push(
    makeAsset({
      id: 'TRD-Z01-LCR-02',
      code: 'LCR-C',
      name: 'Loose Parcel / Tote Decant Receiving C',
      category: 'loose_carton_receiving',
      pathwayId: 'PATH_C_L02',
      targetCoreFloor: 'L02',
      minX: pathCSplitStart,
      maxX: pathCSplitStart + cSpan * 0.48,
      maxY: 6.5,
      minZ: zAt(0.34),
      maxZ: zAt(0.49),
      maintenanceClearanceFt: mClr,
      z01Bounds: zb,
      processingRateValue: config.pathwayCUnitsPerHr,
      processingRateUnit: 'units/hr',
      bufferCapacityValue: 80,
      bufferCapacityUnit: 'totes',
      verification: { barcodeScan: true, lpnVerify: true },
      connectedToIds: ['TRD-Z01-DWS-02', 'TRD-Z01-NPI-01'],
      engineeringNote: 'Ergonomic each-item decant benches transferring loose eaches into standardized L02 MSU induction totes.',
    }),
    makeAsset({
      id: 'TRD-Z01-NPI-01',
      code: 'NPI-01',
      name: 'New Product Introduction (NPI) Capture Cell',
      category: 'npi_station',
      pathwayId: 'PATH_C_L02',
      targetCoreFloor: 'L02',
      minX: pathCSplitStart + cSpan * 0.52,
      maxX: xMaxWork,
      maxY: 9.0,
      minZ: zAt(0.34),
      maxZ: zAt(0.49),
      maintenanceClearanceFt: mClr,
      z01Bounds: zb,
      processingRateValue: 180,
      processingRateUnit: 'new SKUs/hr',
      bufferCapacityValue: 24,
      bufferCapacityUnit: 'sample totes',
      verification: {
        barcodeScan: true,
        lpnVerify: true,
        dwsCubeWeight: true,
        lotNumber: true,
        serialNumber: true,
        countryOfOrigin: true,
        expirationDate: true,
        qualitySampling: true,
      },
      connectedToIds: ['TRD-Z01-DWS-02', 'TRD-Z01-QA-02'],
      engineeringNote: 'Master-data cubing hood, scale, imaging booth, COO/lot/serial registration for first-time SKUs.',
    }),
    makeAsset({
      id: 'TRD-Z01-DWS-02',
      code: 'DWS-02',
      name: 'Tote & Unit DWS Verification Tunnel',
      category: 'dws_system',
      pathwayId: 'PATH_C_L02',
      targetCoreFloor: 'L02',
      minX: pathCSplitStart,
      maxX: pathCSplitStart + cSpan * 0.48,
      maxY: 9.0,
      minZ: zAt(0.52),
      maxZ: zAt(0.67),
      maintenanceClearanceFt: mClr,
      z01Bounds: zb,
      processingRateValue: config.pathwayCUnitsPerHr,
      processingRateUnit: 'units/hr',
      bufferCapacityValue: 60,
      bufferCapacityUnit: 'totes',
      verification: { barcodeScan: true, lpnVerify: true, dwsCubeWeight: true },
      connectedToIds: ['TRD-Z01-QA-02', 'TRD-Z01-BUF-L02'],
      engineeringNote: 'Tote weight-audit tolerance check against master SKU cube prior to vertical L02 induction lift.',
    }),
    makeAsset({
      id: 'TRD-Z01-QA-02',
      code: 'QA-02',
      name: 'Lot / Serial / COO / Expiration Verification 2',
      category: 'qa_inspection',
      pathwayId: 'PATH_C_L02',
      targetCoreFloor: 'L02',
      minX: pathCSplitStart + cSpan * 0.52,
      maxX: xMaxWork,
      maxY: 8.5,
      minZ: zAt(0.52),
      maxZ: zAt(0.67),
      maintenanceClearanceFt: mClr,
      z01Bounds: zb,
      processingRateValue: 640,
      processingRateUnit: 'units/hr',
      bufferCapacityValue: 36,
      bufferCapacityUnit: 'totes',
      verification: {
        barcodeScan: true,
        lpnVerify: true,
        lotNumber: true,
        serialNumber: true,
        countryOfOrigin: true,
        expirationDate: true,
        qualitySampling: true,
      },
      connectedToIds: ['TRD-Z01-BUF-L02', 'TRD-Z01-QRN-01'],
      engineeringNote: 'Unit-level FDA/customs lot, serial scan, country-of-origin, and expiry validation gate.',
    }),
  );

  // 4. Induction Buffers & Core Elevation Interface Towers (fZ 0.78 .. 0.94)
  assets.push(
    makeAsset({
      id: 'TRD-Z01-BUF-L00',
      code: 'BUF-L00',
      name: 'L00 Full-Pallet Induction Buffer (Pathway A)',
      category: 'induction_buffer',
      pathwayId: 'PATH_A_L00',
      targetCoreFloor: 'L00',
      minX: xMinWork,
      maxX: pathASplitEnd,
      maxY: 11,
      minZ: zAt(0.78),
      maxZ: zAt(0.94),
      maintenanceClearanceFt: 3,
      z01Bounds: zb,
      processingRateValue: config.pathwayAPalletsPerHr,
      processingRateUnit: 'pallets/hr',
      bufferCapacityValue: config.bufferL00CapacityPallets,
      bufferCapacityUnit: 'pallets',
      verification: { barcodeScan: true, lpnVerify: true },
      connectedToIds: ['TRD-Z02-L00'],
      engineeringNote: `Ground-level chain/roller accumulation staging ${config.bufferL00CapacityPallets} pallets directly into Z02 L00 Pallet Induction.`,
    }),
    makeAsset({
      id: 'TRD-Z01-BUF-L01',
      code: 'BUF-L01',
      name: 'L01 Case Induction Buffer & Elevation Lift (Pathway B)',
      category: 'induction_buffer',
      pathwayId: 'PATH_B_L01',
      targetCoreFloor: 'L01',
      minX: pathBSplitStart,
      maxX: pathBSplitEnd,
      maxY: 29,
      minZ: zAt(0.78),
      maxZ: zAt(0.94),
      maintenanceClearanceFt: 3,
      z01Bounds: zb,
      processingRateValue: config.pathwayBCasesPerHr,
      processingRateUnit: 'cases/hr',
      bufferCapacityValue: config.bufferL01CapacityCases,
      bufferCapacityUnit: 'cases',
      verification: { barcodeScan: true, lpnVerify: true },
      connectedToIds: ['TRD-Z02-L01'],
      engineeringNote: `Case accumulation & inclined/vertical conveyor lift elevating ${config.bufferL01CapacityCases} buffered cases across TRD-IF-Z01-Z02 to L01 (+27 ft).`,
    }),
    makeAsset({
      id: 'TRD-Z01-BUF-L02',
      code: 'BUF-L02',
      name: 'L02 Each/Tote Induction Buffer & Spiral Lift (Pathway C)',
      category: 'induction_buffer',
      pathwayId: 'PATH_C_L02',
      targetCoreFloor: 'L02',
      minX: pathCSplitStart,
      maxX: xMaxWork,
      maxY: 56,
      minZ: zAt(0.78),
      maxZ: zAt(0.94),
      maintenanceClearanceFt: 3,
      z01Bounds: zb,
      processingRateValue: config.pathwayCUnitsPerHr,
      processingRateUnit: 'units/hr',
      bufferCapacityValue: config.bufferL02CapacityTotes,
      bufferCapacityUnit: 'totes',
      verification: { barcodeScan: true, lpnVerify: true },
      connectedToIds: ['TRD-Z02-L02'],
      engineeringNote: `High-speed tote accumulation & vertical spiral elevator routing ${config.bufferL02CapacityTotes} totes across TRD-IF-Z01-Z02 to L02 (+54 ft).`,
    }),
  );

  // Circulation Corridors (MHE vs Pedestrian separation)
  const corridors: readonly InboundCirculationCorridor[] = [
    {
      id: 'TRD-Z01-AISLE-N',
      label: 'North Dock MHE East-West Highway',
      trafficType: 'MHE',
      minX: zb.minX + 10,
      maxX: zb.maxX - 10,
      minZ: zAt(0.24),
      maxZ: zAt(0.325),
      widthFt: Number((zAt(0.325) - zAt(0.24)).toFixed(1)),
    },
    {
      id: 'TRD-Z01-AISLE-S',
      label: 'South Induction MHE Spine',
      trafficType: 'MHE',
      minX: zb.minX + 10,
      maxX: zb.maxX - 10,
      minZ: zAt(0.685),
      maxZ: zAt(0.765),
      widthFt: Number((zAt(0.765) - zAt(0.685)).toFixed(1)),
    },
    {
      id: 'TRD-Z01-AISLE-W',
      label: 'West Cross-Circulation MHE Corridor',
      trafficType: 'MHE',
      minX: zb.minX + 4,
      maxX: xMinWork - 3,
      minZ: zAt(0.08),
      maxZ: zAt(0.94),
      widthFt: Number((xMinWork - 3 - (zb.minX + 4)).toFixed(1)),
    },
    {
      id: 'TRD-Z01-PED-CORE',
      label: 'Protected South Pedestrian Walkway',
      trafficType: 'PEDESTRIAN',
      minX: zb.minX + 8,
      maxX: zb.maxX - 8,
      minZ: zAt(0.955),
      maxZ: zAt(0.988),
      widthFt: Number((zAt(0.988) - zAt(0.955)).toFixed(1)),
    },
  ];

  // Build 3 independent material pathways with continuous 3D waypoints -> Z02 Portal
  const portAx = (xMinWork + pathASplitEnd) / 2;
  const portBx = (pathBSplitStart + pathBSplitEnd) / 2;
  const portCx = (pathCSplitStart + xMaxWork) / 2;

  const pathways: readonly InboundPathwaySpec[] = [
    {
      id: 'PATH_A_L00',
      code: 'A',
      label: 'Pathway A — Full Pallets to L00',
      materialType: 'Unitized GMA Pallets',
      targetFloor: 'L00',
      targetElevationFt: 0,
      colorHex: '#16a34a',
      dockIds: dockAIds,
      stationIds: [...stagingLaneIds, 'TRD-Z01-LPN-01', 'TRD-Z01-QA-01'],
      bufferId: 'TRD-Z01-BUF-L00',
      portalWorldXZ: [Number(portAx.toFixed(2)), zb.maxZ],
      waypointsWorld: [
        [portAx, 1.5, zAt(0.05)],
        [portAx, 1.5, zAt(0.28)],
        [portAx - 65, 1.5, zAt(0.42)],
        [portAx - 110, 1.5, zAt(0.6)],
        [portAx, 1.5, zAt(0.86)],
        [portAx, 0.8, zb.maxZ + 28],
      ],
      processingRatePerHr: config.pathwayAPalletsPerHr,
      processingRateUnit: 'pallets/hr',
      bufferCapacity: config.bufferL00CapacityPallets,
      bufferCapacityUnit: 'pallets',
      bufferResidencyMinutes: Number(
        ((config.bufferL00CapacityPallets / config.pathwayAPalletsPerHr) * 60).toFixed(1),
      ),
    },
    {
      id: 'PATH_B_L01',
      code: 'B',
      label: 'Pathway B — Cases to L01 (+27 ft)',
      materialType: 'Corrugated Cases / Cartons',
      targetFloor: 'L01',
      targetElevationFt: 27,
      colorHex: '#0284c7',
      dockIds: dockBIds,
      stationIds: ['TRD-Z01-LCR-01', ...depalIds, 'TRD-Z01-DWS-01', 'TRD-Z01-LPN-02'],
      bufferId: 'TRD-Z01-BUF-L01',
      portalWorldXZ: [Number(portBx.toFixed(2)), zb.maxZ],
      waypointsWorld: [
        [portBx, 3.0, zAt(0.05)],
        [portBx, 3.0, zAt(0.28)],
        [portBx, 4.0, zAt(0.42)],
        [portBx - 30, 4.0, zAt(0.6)],
        [portBx, 6.0, zAt(0.84)],
        [portBx, 27.8, zAt(0.94)],
        [portBx, 27.8, zb.maxZ + 28],
      ],
      processingRatePerHr: config.pathwayBCasesPerHr,
      processingRateUnit: 'cases/hr',
      bufferCapacity: config.bufferL01CapacityCases,
      bufferCapacityUnit: 'cases',
      bufferResidencyMinutes: Number(
        ((config.bufferL01CapacityCases / config.pathwayBCasesPerHr) * 60).toFixed(1),
      ),
    },
    {
      id: 'PATH_C_L02',
      code: 'C',
      label: 'Pathway C — Units & Totes to L02 (+54 ft)',
      materialType: 'Each-Level Units & MSU Totes',
      targetFloor: 'L02',
      targetElevationFt: 54,
      colorHex: '#7c3aed',
      dockIds: dockCIds,
      stationIds: ['TRD-Z01-LCR-02', 'TRD-Z01-NPI-01', 'TRD-Z01-DWS-02', 'TRD-Z01-QA-02'],
      bufferId: 'TRD-Z01-BUF-L02',
      portalWorldXZ: [Number(portCx.toFixed(2)), zb.maxZ],
      waypointsWorld: [
        [portCx, 3.0, zAt(0.05)],
        [portCx, 3.0, zAt(0.28)],
        [portCx, 4.0, zAt(0.42)],
        [portCx + 20, 4.0, zAt(0.6)],
        [portCx, 6.0, zAt(0.84)],
        [portCx, 54.8, zAt(0.94)],
        [portCx, 54.8, zb.maxZ + 28],
      ],
      processingRatePerHr: config.pathwayCUnitsPerHr,
      processingRateUnit: 'units/hr',
      bufferCapacity: config.bufferL02CapacityTotes,
      bufferCapacityUnit: 'totes',
      bufferResidencyMinutes: Number(
        ((config.bufferL02CapacityTotes / config.pathwayCUnitsPerHr) * 60).toFixed(1),
      ),
    },
  ];

  // Validate bounds, zero overlaps, ID uniqueness, pathway linkage, and maintenance envelopes
  const EPS = 1e-4;
  const outOfBoundsIds: string[] = [];
  for (const a of assets) {
    const b = a.worldBounds;
    if (
      b.minX < zb.minX - EPS ||
      b.maxX > zb.maxX + EPS ||
      b.minZ < zb.minZ - EPS ||
      b.maxZ > zb.maxZ + EPS
    ) {
      outOfBoundsIds.push(a.id);
    }
  }

  const overlapPairs: Array<readonly [string, string]> = [];
  for (let i = 0; i < assets.length; i += 1) {
    const a = assets[i].worldBounds;
    for (let j = i + 1; j < assets.length; j += 1) {
      const b = assets[j].worldBounds;
      const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      if (ox > EPS && oz > EPS) {
        overlapPairs.push([assets[i].id, assets[j].id]);
      }
    }
  }

  const idSet = new Set(assets.map((a) => a.id));
  const assetById = new Map<string, InboundAssetRecord>(assets.map((a) => [a.id, a]));
  const allPathwaysConnectedToCore = pathways.every(
    (pw) =>
      pw.dockIds.length > 0 &&
      pw.stationIds.length > 0 &&
      assetById.has(pw.bufferId) &&
      pw.waypointsWorld.length >= 4,
  );
  const circulationClearanceValid = corridors.every((c) => c.widthFt >= 5);
  const maintenanceAccessValid = assets.every(
    (a) =>
      a.maintenanceClearanceFt >= 2 &&
      a.maintenanceEnvelopeBounds.maxX >= a.worldBounds.maxX &&
      a.maintenanceEnvelopeBounds.maxZ >= a.worldBounds.maxZ,
  );

  const equipmentFootprintSqFt = Math.round(
    assets.reduce((acc, a) => acc + a.envelopeFt.lengthX * a.envelopeFt.depthZ, 0),
  );
  const maintenanceEnvelopeSqFt = Math.round(
    assets.reduce((acc, a) => {
      const mb = a.maintenanceEnvelopeBounds;
      return acc + (mb.maxX - mb.minX) * (mb.maxZ - mb.minZ);
    }, 0),
  );

  const docks = assets.filter((a) => a.category === 'receiving_dock');

  const assumptionsRegister: readonly InboundAssumptionEntry[] = [
    {
      code: 'INB-01',
      parameter: 'Receiving Dock Doors & Levelers',
      value: `${config.dockDoorCount} bays (${config.dockDoorWidthFt}×${config.dockDoorHeightFt} ft doors, ${config.dockLevelerWidthFt}×${config.dockLevelerLengthFt} ft @ ${config.dockLevelerCapacityLbs.toLocaleString()} lbs levelers)`,
      note: 'Configurable dock count distributed proportionally across Pathways A (48%), B (27%), and C (25%).',
    },
    {
      code: 'INB-02',
      parameter: 'Pathway A (L00 Full Pallets)',
      value: `${config.pathwayAPalletsPerHr} pallets/hr · ${config.bufferL00CapacityPallets}-pallet L00 buffer (${pathways[0].bufferResidencyMinutes} min residency)`,
      note: 'Direct ground-level unitized pallet flow through staging lanes, LPN scan, QA, and Z02 L00 portal.',
    },
    {
      code: 'INB-03',
      parameter: 'Pathway B (L01 Cases)',
      value: `${config.pathwayBCasesPerHr} cases/hr · ${config.bufferL01CapacityCases}-case L01 incline buffer (${pathways[1].bufferResidencyMinutes} min residency)`,
      note: 'Loose carton & robotic depalletizer streams routed through DWS-01 & LPN-02 up to Z02 L01 (+27 ft).',
    },
    {
      code: 'INB-04',
      parameter: 'Pathway C (L02 Each/Totes)',
      value: `${config.pathwayCUnitsPerHr} units/hr · ${config.bufferL02CapacityTotes}-tote L02 spiral buffer (${pathways[2].bufferResidencyMinutes} min residency)`,
      note: 'Decanted tote & NPI streams audited at DWS-02 & QA-02 before vertical spiral elevation to L02 (+54 ft).',
    },
    {
      code: 'INB-05',
      parameter: 'Compliance & Exception Verification',
      value: 'Barcode, LPN, DWS, Lot #, Serial #, Country of Origin, Expiration Date + Damaged & Quarantine Hold',
      note: 'QA-01, QA-02, NPI-01 & QRN-01 enforce compliance holds with segregated damaged/quarantine zones.',
    },
    {
      code: 'INB-06',
      parameter: 'MHE Circulation & Maintenance Envelopes',
      value: `${corridors[0].widthFt} ft main MHE aisle, ${corridors[3].widthFt} ft separated pedestrian walk, ${mClr.toFixed(1)} ft station service access`,
      note: 'Preliminary ergonomic, forklift turning, and conveyor/depalletizer service envelope assumptions.',
    },
  ];

  return {
    zoneId: 'TRD-Z01',
    config,
    z01Bounds: zb,
    assets,
    assetById,
    docks,
    pathways,
    corridors,
    summary: {
      totalAssets: assets.length,
      dockCount: docks.length,
      stagingLaneCount: config.palletStagingLaneCount,
      workstationCount: assets.filter((a) =>
        ['lpn_verification', 'dws_system', 'npi_station', 'qa_inspection'].includes(a.category),
      ).length,
      depalletizerCount: config.depalletizerCount,
      exceptionZoneCount: assets.filter((a) =>
        ['damaged_segregation', 'quarantine_discrepancy', 'empty_pallet_collector'].includes(a.category),
      ).length,
      bufferCount: 3,
      equipmentFootprintSqFt,
      maintenanceEnvelopeSqFt,
      combinedRateLabel: `${config.pathwayAPalletsPerHr} plt/hr · ${config.pathwayBCasesPerHr} cs/hr · ${config.pathwayCUnitsPerHr} u/hr`,
    },
    validation: {
      allWithinZ01Bounds: outOfBoundsIds.length === 0,
      outOfBoundsIds,
      zeroEquipmentOverlaps: overlapPairs.length === 0,
      overlapPairs,
      allIdsUnique: idSet.size === assets.length,
      allPathwaysConnectedToCore,
      circulationClearanceValid,
      maintenanceAccessValid,
      allValid:
        outOfBoundsIds.length === 0 &&
        overlapPairs.length === 0 &&
        idSet.size === assets.length &&
        allPathwaysConnectedToCore &&
        circulationClearanceValid &&
        maintenanceAccessValid,
    },
    assumptionsRegister,
  };
}
