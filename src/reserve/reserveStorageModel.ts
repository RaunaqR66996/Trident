import type { WorldBoundsFt } from '../facility/masterFacilityTypes';
import type { FloorLevelId } from '../types/viewport';
import type {
  ReserveAisleType,
  ReserveRackGeometryBay,
  ReserveReplenishmentInterface,
  ReserveSkuAllocationPct,
  ReserveSkuBreakdownRow,
  ReserveSkuClass,
  ReserveStorageBlock,
  ReserveStorageConfig,
  ReserveStorageModel,
  ReserveStoragePosition,
  ReserveStorageSummary,
  ReserveStorageValidation,
  ReserveSystemSummaryRow,
  ReserveSystemType,
  ReserveTrafficCorridor,
} from './reserveStorageTypes';

export const RESERVE_AISLE_WIDTH_FT: Record<ReserveAisleType, number> = {
  standard_counterbalance: 12.0,
  reach_truck: 10.5,
  vna_turret: 6.5,
};

export const RESERVE_AISLE_LABELS: Record<ReserveAisleType, string> = {
  standard_counterbalance: 'Counterbalance (12.0 ft)',
  reach_truck: 'Reach Truck (10.5 ft)',
  vna_turret: 'VNA Turret (6.5 ft)',
};

export const RESERVE_SKU_META: Record<
  ReserveSkuClass,
  { label: string; colorHex: string }
> = {
  A_FAST_PALLET: { label: 'Class A · Fast Pallet', colorHex: '#2563eb' },
  B_MEDIUM_CASE: { label: 'Class B · Case Flow', colorHex: '#0ea5e9' },
  C_SLOW_ARCHIVE: { label: 'Class C · Slow Reserve', colorHex: '#6366f1' },
  SEASONAL_SURGE: { label: 'Seasonal Overflow', colorHex: '#f59e0b' },
  OVERSIZED_BULK: { label: 'Oversized / Bulk', colorHex: '#10b981' },
};

export const RESERVE_SYSTEM_META: Record<
  ReserveSystemType,
  { label: string; shortCode: string; colorHex: string }
> = {
  SELECTIVE_PALLET: {
    label: 'Selective Pallet Racking',
    shortCode: 'SEL',
    colorHex: '#2563eb',
  },
  DOUBLE_DEEP: {
    label: 'Double-Deep Racking',
    shortCode: 'DBL',
    colorHex: '#4f46e5',
  },
  SLOW_MOVING: {
    label: 'Slow-Moving Storage',
    shortCode: 'SLW',
    colorHex: '#0284c7',
  },
  SEASONAL_OVERFLOW: {
    label: 'Seasonal Overflow Storage',
    shortCode: 'SEA',
    colorHex: '#d97706',
  },
  FLOOR_BULK: {
    label: 'Floor-Stacked Bulk',
    shortCode: 'BLK',
    colorHex: '#059669',
  },
  OVERSIZED: {
    label: 'Oversized Product Storage',
    shortCode: 'OVR',
    colorHex: '#0d9488',
  },
  REPLENISHMENT_BUFFER: {
    label: 'Replenishment Buffers',
    shortCode: 'BUF',
    colorHex: '#e11d48',
  },
  EMPTY_RACK_PALLET: {
    label: 'Empty Rack & Pallet Pool',
    shortCode: 'EMP',
    colorHex: '#64748b',
  },
};

export const DEFAULT_RESERVE_STORAGE_CONFIG: ReserveStorageConfig = {
  rackRows: 4,
  baysPerRow: 10,
  storageLevels: 5,
  positionsPerLevel: 2,
  rackDepth: 'single',
  beamElevationStepFt: 6.5,
  palletDimensionsFt: {
    lengthFt: 4.0,
    widthFt: 3.33,
    heightFt: 5.0,
  },
  loadEnvelopeFt: {
    widthMarginFt: 0.35,
    depthMarginFt: 0.5,
    heightClearanceFt: 0.5,
    maxPalletWeightLb: 2200,
  },
  aisleType: 'reach_truck',
  rackFillPct: 78,
  skuAllocation: {
    A_FAST_PALLET: 35,
    B_MEDIUM_CASE: 25,
    C_SLOW_ARCHIVE: 18,
    SEASONAL_SURGE: 12,
    OVERSIZED_BULK: 10,
  },
  casesPerPalletAssumption: 48,
  unitsPerCaseAssumption: 12,
};

export const RESERVE_STORAGE_DISCLAIMER =
  'PRELIMINARY CONCEPT ESTIMATES ONLY — Theoretical & simulated inventory capacities are NOT verified structural slab/rack load-bearing ratings or certified operational throughput.';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function makeBounds(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  minY = 0,
  maxY = 40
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

function boundsOverlap2D(a: WorldBoundsFt, b: WorldBoundsFt, eps = 0.05): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

function normalizeSkuAllocation(raw: ReserveSkuAllocationPct): Record<ReserveSkuClass, number> {
  const keys: ReserveSkuClass[] = [
    'A_FAST_PALLET',
    'B_MEDIUM_CASE',
    'C_SLOW_ARCHIVE',
    'SEASONAL_SURGE',
    'OVERSIZED_BULK',
  ];
  const clamped: Record<ReserveSkuClass, number> = {
    A_FAST_PALLET: Math.max(0, raw.A_FAST_PALLET),
    B_MEDIUM_CASE: Math.max(0, raw.B_MEDIUM_CASE),
    C_SLOW_ARCHIVE: Math.max(0, raw.C_SLOW_ARCHIVE),
    SEASONAL_SURGE: Math.max(0, raw.SEASONAL_SURGE),
    OVERSIZED_BULK: Math.max(0, raw.OVERSIZED_BULK),
  };
  const total = keys.reduce((sum, key) => sum + clamped[key], 0);
  if (total <= 0) {
    return {
      A_FAST_PALLET: 0.35,
      B_MEDIUM_CASE: 0.25,
      C_SLOW_ARCHIVE: 0.18,
      SEASONAL_SURGE: 0.12,
      OVERSIZED_BULK: 0.1,
    };
  }
  return {
    A_FAST_PALLET: clamped.A_FAST_PALLET / total,
    B_MEDIUM_CASE: clamped.B_MEDIUM_CASE / total,
    C_SLOW_ARCHIVE: clamped.C_SLOW_ARCHIVE / total,
    SEASONAL_SURGE: clamped.SEASONAL_SURGE / total,
    OVERSIZED_BULK: clamped.OVERSIZED_BULK / total,
  };
}

function pickWeightedSku(
  sequenceIndex: number,
  normalizedWeights: Record<ReserveSkuClass, number>,
  preferredBias?: ReserveSkuClass
): ReserveSkuClass {
  // Deterministic stratified assignment keeps SKU totals aligned closely with config ratios
  if (preferredBias && normalizedWeights[preferredBias] > 0 && sequenceIndex % 2 === 0) {
    return preferredBias;
  }
  const classes: ReserveSkuClass[] = [
    'A_FAST_PALLET',
    'B_MEDIUM_CASE',
    'C_SLOW_ARCHIVE',
    'SEASONAL_SURGE',
    'OVERSIZED_BULK',
  ];
  const cursor = ((sequenceIndex * 37) % 1000) / 1000;
  let accum = 0;
  for (const skuClass of classes) {
    accum += normalizedWeights[skuClass];
    if (cursor <= accum) return skuClass;
  }
  return 'A_FAST_PALLET';
}

function sanitizeConfig(input?: Partial<ReserveStorageConfig>): ReserveStorageConfig {
  const base = DEFAULT_RESERVE_STORAGE_CONFIG;
  return {
    rackRows: Math.round(clamp(input?.rackRows ?? base.rackRows, 1, 10)),
    baysPerRow: Math.round(clamp(input?.baysPerRow ?? base.baysPerRow, 2, 18)),
    storageLevels: Math.round(clamp(input?.storageLevels ?? base.storageLevels, 1, 8)),
    positionsPerLevel: Math.round(clamp(input?.positionsPerLevel ?? base.positionsPerLevel, 1, 4)),
    rackDepth: input?.rackDepth ?? base.rackDepth,
    beamElevationStepFt: round2(clamp(input?.beamElevationStepFt ?? base.beamElevationStepFt, 4.5, 9.0)),
    palletDimensionsFt: {
      lengthFt: round2(clamp(input?.palletDimensionsFt?.lengthFt ?? base.palletDimensionsFt.lengthFt, 3.0, 6.0)),
      widthFt: round2(clamp(input?.palletDimensionsFt?.widthFt ?? base.palletDimensionsFt.widthFt, 2.5, 5.0)),
      heightFt: round2(clamp(input?.palletDimensionsFt?.heightFt ?? base.palletDimensionsFt.heightFt, 3.0, 7.5)),
    },
    loadEnvelopeFt: {
      widthMarginFt: round2(clamp(input?.loadEnvelopeFt?.widthMarginFt ?? base.loadEnvelopeFt.widthMarginFt, 0.2, 1.0)),
      depthMarginFt: round2(clamp(input?.loadEnvelopeFt?.depthMarginFt ?? base.loadEnvelopeFt.depthMarginFt, 0.25, 1.0)),
      heightClearanceFt: round2(clamp(input?.loadEnvelopeFt?.heightClearanceFt ?? base.loadEnvelopeFt.heightClearanceFt, 0.25, 1.5)),
      maxPalletWeightLb: Math.round(clamp(input?.loadEnvelopeFt?.maxPalletWeightLb ?? base.loadEnvelopeFt.maxPalletWeightLb, 500, 4500)),
    },
    aisleType: input?.aisleType ?? base.aisleType,
    rackFillPct: round2(clamp(input?.rackFillPct ?? base.rackFillPct, 0, 100)),
    skuAllocation: {
      A_FAST_PALLET: clamp(input?.skuAllocation?.A_FAST_PALLET ?? base.skuAllocation.A_FAST_PALLET, 0, 100),
      B_MEDIUM_CASE: clamp(input?.skuAllocation?.B_MEDIUM_CASE ?? base.skuAllocation.B_MEDIUM_CASE, 0, 100),
      C_SLOW_ARCHIVE: clamp(input?.skuAllocation?.C_SLOW_ARCHIVE ?? base.skuAllocation.C_SLOW_ARCHIVE, 0, 100),
      SEASONAL_SURGE: clamp(input?.skuAllocation?.SEASONAL_SURGE ?? base.skuAllocation.SEASONAL_SURGE, 0, 100),
      OVERSIZED_BULK: clamp(input?.skuAllocation?.OVERSIZED_BULK ?? base.skuAllocation.OVERSIZED_BULK, 0, 100),
    },
    casesPerPalletAssumption: Math.round(clamp(input?.casesPerPalletAssumption ?? base.casesPerPalletAssumption, 1, 200)),
    unitsPerCaseAssumption: Math.round(clamp(input?.unitsPerCaseAssumption ?? base.unitsPerCaseAssumption, 1, 100)),
  };
}

interface BuildBlockSpec {
  blockId: string;
  shortCode: string;
  name: string;
  systemType: ReserveSystemType;
  description: string;
  boundsFt: WorldBoundsFt;
  z04ClearHeightFt: number;
  requestedRows: number;
  baysPerRow: number;
  storageLevels: number;
  positionsPerLevel: number;
  rackDepthDeep: number;
  beamElevationStepFt: number;
  aisleType: ReserveAisleType;
  aisleWidthFt: number;
  palletDimensionsFt: { lengthFt: number; widthFt: number; heightFt: number };
  loadEnvelopeFt: { widthMarginFt: number; depthMarginFt: number; heightClearanceFt: number };
  usableFraction: number;
  fillFraction: number;
  dominantSkuClass: ReserveSkuClass | 'EMPTY_POOL';
  normalizedSkuWeights: Record<ReserveSkuClass, number>;
  primaryTrafficMode: 'FORKLIFT' | 'AMR' | 'PEDESTRIAN';
  targetReplenishmentFloor?: FloorLevelId;
  colorHex: string;
  assumptionNotes: string[];
  globalSequenceOffset: number;
}

function buildParametricBlock(spec: BuildBlockSpec): ReserveStorageBlock {
  const widthFt = round2(spec.boundsFt.maxX - spec.boundsFt.minX);
  const lengthFt = round2(spec.boundsFt.maxZ - spec.boundsFt.minZ);
  const areaSqFt = round2(widthFt * lengthFt);

  const slotDepthFt =
    spec.palletDimensionsFt.lengthFt + spec.loadEnvelopeFt.depthMarginFt;
  const rowFootprintW = slotDepthFt * spec.rackDepthDeep + 0.35;
  const maxFitRows = Math.max(
    1,
    Math.floor((widthFt + spec.aisleWidthFt * 0.55) / (rowFootprintW + spec.aisleWidthFt * 0.65))
  );
  const fittedRows = Math.max(1, Math.min(spec.requestedRows, maxFitRows));

  // Enforce roof / sprinkler clear-height cap cleanly (leave 3.5 ft top clearance)
  const maxSafeLevels = Math.max(
    1,
    Math.floor((spec.z04ClearHeightFt - 3.5) / spec.beamElevationStepFt)
  );
  const effectiveLevels = Math.min(spec.storageLevels, maxSafeLevels);
  const blockHeightFt = round2(
    Math.min(
      spec.z04ClearHeightFt - 2.0,
      (effectiveLevels - 1) * spec.beamElevationStepFt +
        spec.palletDimensionsFt.heightFt +
        spec.loadEnvelopeFt.heightClearanceFt +
        0.5
    )
  );

  // Lay out rows evenly within [minX, maxX] so zero overhang ever happens
  const totalRowsWidth = fittedRows * rowFootprintW;
  const remainingGapX = Math.max(0.5, widthFt - totalRowsWidth);
  const stepAisleGapX = fittedRows > 1 ? remainingGapX / (fittedRows + 1) : remainingGapX / 2;
  const actualRowStartOffset = fittedRows > 1 ? stepAisleGapX : (widthFt - rowFootprintW) / 2;

  const usableBayStepZ = Math.max(
    4.0,
    (lengthFt - 2.0) / Math.max(1, spec.baysPerRow)
  );
  const baySpanZ = Math.min(
    usableBayStepZ - 0.35,
    spec.positionsPerLevel * (spec.palletDimensionsFt.widthFt + spec.loadEnvelopeFt.widthMarginFt) +
      0.5
  );

  const bays: ReserveRackGeometryBay[] = [];
  const positions: ReserveStoragePosition[] = [];

  for (let r = 0; r < fittedRows; r += 1) {
    const rowMinX =
      spec.boundsFt.minX + actualRowStartOffset + r * (rowFootprintW + stepAisleGapX);
    const rowCenterX = round2(rowMinX + rowFootprintW / 2);

    for (let b = 0; b < spec.baysPerRow; b += 1) {
      const bayCenterZ = round2(spec.boundsFt.minZ + 1.0 + (b + 0.5) * usableBayStepZ);
      const bayId = `${spec.blockId}-R${String(r + 1).padStart(2, '0')}-B${String(b + 1).padStart(2, '0')}`;

      bays.push({
        bayId,
        blockId: spec.blockId,
        rowIndex: r + 1,
        bayIndex: b + 1,
        centerWorld: [rowCenterX, round2(blockHeightFt / 2), bayCenterZ],
        bayWidthFt: round2(baySpanZ),
        bayDepthFt: round2(rowFootprintW),
        bayHeightFt: blockHeightFt,
        levelCount: effectiveLevels,
        beamElevationStepFt: spec.beamElevationStepFt,
      });

      for (let l = 0; l < effectiveLevels; l += 1) {
        const elevationFt = round2(l * spec.beamElevationStepFt + (l === 0 ? 0.35 : 0.45));
        const posCenterY = round2(elevationFt + spec.palletDimensionsFt.heightFt / 2);

        for (let p = 0; p < spec.positionsPerLevel; p += 1) {
          const slotOffsetZ =
            (p - (spec.positionsPerLevel - 1) / 2) *
            ((baySpanZ - 0.3) / Math.max(1, spec.positionsPerLevel));

          for (let d = 0; d < spec.rackDepthDeep; d += 1) {
            const depthOffsetX =
              spec.rackDepthDeep > 1
                ? (d - (spec.rackDepthDeep - 1) / 2) * (slotDepthFt + 0.15)
                : 0;
            const slotNumber = d * spec.positionsPerLevel + p + 1;
            const locationId = `TRD-Z04-${spec.shortCode}-R${String(r + 1).padStart(2, '0')}-B${String(b + 1).padStart(2, '0')}-L${String(l + 1).padStart(2, '0')}-P${String(slotNumber).padStart(2, '0')}`;

            positions.push({
              locationId,
              blockId: spec.blockId,
              systemType: spec.systemType,
              rowIndex: r + 1,
              bayIndex: b + 1,
              levelIndex: l + 1,
              slotIndex: p + 1,
              depthIndex: d + 1,
              elevationFt,
              worldX: round2(rowCenterX + depthOffsetX),
              worldY: posCenterY,
              worldZ: round2(bayCenterZ + slotOffsetZ),
              palletSizeFt: [
                spec.palletDimensionsFt.lengthFt,
                spec.palletDimensionsFt.heightFt,
                spec.palletDimensionsFt.widthFt,
              ],
              envelopeSizeFt: [
                round2(spec.palletDimensionsFt.lengthFt + spec.loadEnvelopeFt.depthMarginFt),
                round2(spec.palletDimensionsFt.heightFt + spec.loadEnvelopeFt.heightClearanceFt),
                round2(spec.palletDimensionsFt.widthFt + spec.loadEnvelopeFt.widthMarginFt),
              ],
              usable: false,
              occupied: false,
              skuClass:
                spec.dominantSkuClass === 'EMPTY_POOL'
                  ? 'EMPTY_POOL'
                  : 'A_FAST_PALLET',
            });
          }
        }
      }
    }
  }

  const theoreticalPositions = positions.length;
  const usablePositions = Math.round(theoreticalPositions * spec.usableFraction);
  const occupiedPositions = Math.min(
    usablePositions,
    Math.round(usablePositions * spec.fillFraction)
  );

  // Assign usable / occupied flags & stratified SKU classification deterministically
  const usableIndices: number[] = [];
  for (let i = 0; i < theoreticalPositions; i += 1) {
    // Reserve small honeycombing / flue allowance uniformly via index threshold
    const isUsable =
      Math.floor((i * usablePositions) / Math.max(1, theoreticalPositions)) !==
      Math.floor(((i - 1) * usablePositions) / Math.max(1, theoreticalPositions));
    if (isUsable && usableIndices.length < usablePositions) {
      positions[i].usable = true;
      usableIndices.push(i);
    }
  }
  for (let i = 0; usableIndices.length < usablePositions && i < theoreticalPositions; i += 1) {
    if (!positions[i].usable) {
      positions[i].usable = true;
      usableIndices.push(i);
    }
  }

  // Spread occupied pallets bottom-up & evenly across bays so visuals look authentic
  usableIndices.sort((ia, ib) => {
    const a = positions[ia];
    const b = positions[ib];
    if (a.levelIndex !== b.levelIndex) return a.levelIndex - b.levelIndex;
    return ia - ib;
  });

  for (let u = 0; u < occupiedPositions; u += 1) {
    const pos = positions[usableIndices[u]];
    pos.occupied = true;
    pos.skuClass =
      spec.dominantSkuClass === 'EMPTY_POOL'
        ? 'EMPTY_POOL'
        : pickWeightedSku(
            spec.globalSequenceOffset + u,
            spec.normalizedSkuWeights,
            spec.dominantSkuClass
          );
  }

  return {
    blockId: spec.blockId,
    shortCode: spec.shortCode,
    name: spec.name,
    systemType: spec.systemType,
    description: spec.description,
    boundsFt: spec.boundsFt,
    centerWorld: [
      round2((spec.boundsFt.minX + spec.boundsFt.maxX) / 2),
      round2(blockHeightFt / 2),
      round2((spec.boundsFt.minZ + spec.boundsFt.maxZ) / 2),
    ],
    widthFt,
    lengthFt,
    heightFt: blockHeightFt,
    areaSqFt,
    requestedRows: spec.requestedRows,
    fittedRows,
    baysPerRow: spec.baysPerRow,
    storageLevels: effectiveLevels,
    positionsPerLevel: spec.positionsPerLevel,
    rackDepthDeep: spec.rackDepthDeep,
    beamElevationStepFt: spec.beamElevationStepFt,
    aisleType: spec.aisleType,
    aisleWidthFt: spec.aisleWidthFt,
    theoreticalPositions,
    usablePositions,
    occupiedPositions,
    emptyPositions: Math.max(0, usablePositions - occupiedPositions),
    fillPctApplied:
      usablePositions > 0 ? round2((occupiedPositions / usablePositions) * 100) : 0,
    dominantSkuClass: spec.dominantSkuClass,
    primaryTrafficMode: spec.primaryTrafficMode,
    targetReplenishmentFloor: spec.targetReplenishmentFloor,
    colorHex: spec.colorHex,
    isVerifiedLoadBearingCapacity: false,
    isVerifiedOperationalCapacity: false,
    assumptionNotes: spec.assumptionNotes,
    bays,
    positions,
  };
}

/**
 * Generates the Stage 05.2.3 Z04 West Reserve Storage & Replenishment subsystem
 * strictly inside the Z04 footprint bounds supplied by the Master Facility Model.
 */
export function buildReserveStorageModel(
  z04Bounds: WorldBoundsFt,
  z04ClearHeightFt = 40,
  partialConfig?: Partial<ReserveStorageConfig>
): ReserveStorageModel {
  const config = sanitizeConfig(partialConfig);
  const normalizedWeights = normalizeSkuAllocation(config.skuAllocation);
  const primaryAisleWidth = RESERVE_AISLE_WIDTH_FT[config.aisleType];
  const fillFraction = config.rackFillPct / 100;

  const minX = z04Bounds.minX;
  const maxX = z04Bounds.maxX;
  const minZ = z04Bounds.minZ;
  const maxZ = z04Bounds.maxZ;
  const totalWidthFt = maxX - minX;
  const totalLengthFt = maxZ - minZ;

  // 1. Disjoint Circulation Channels inside Z04 (Pedestrian vs Forklift vs AMR)
  const pedWidth = totalWidthFt >= 110 ? 5.0 : 4.0;
  const pedNorthBounds = makeBounds(minX + 1, maxX - 2, minZ + 1, minZ + 1 + pedWidth);
  const topSafeZ = pedNorthBounds.maxZ + 3.0;

  const pedWestBounds = makeBounds(minX + 1, minX + 1 + pedWidth, topSafeZ, maxZ - 2);
  const westInnerMinX = pedWestBounds.maxX + 2.0;

  const amrCorrW = clamp(totalWidthFt * 0.055, 8.0, 12.0);
  const amrEastBounds = makeBounds(maxX - amrCorrW - 2.0, maxX - 2.0, topSafeZ, maxZ - 2);

  const bufWidth = clamp(totalWidthFt * 0.11, 14.0, 24.0);
  const bufMaxX = amrEastBounds.minX - 2.0;
  const bufMinX = bufMaxX - bufWidth;

  const storageMaxX = bufMinX - 2.0;
  const storageSpanX = Math.max(24.0, storageMaxX - westInnerMinX);

  const fltSpineW = clamp(storageSpanX * 0.11, 9.0, 14.0);
  const fltMainBounds = makeBounds(storageMaxX - fltSpineW, storageMaxX, topSafeZ, maxZ - 2);

  const fieldMinX = westInnerMinX;
  const fieldMaxX = fltMainBounds.minX - 2.0;
  const fieldW = Math.max(18.0, fieldMaxX - fieldMinX);

  // Partition field N-S into 3 primary bands separated by 2 east-west forklift cross aisles
  const usableLengthZ = Math.max(120.0, maxZ - 4.0 - topSafeZ);
  const crossAisleW = clamp(usableLengthZ * 0.018, 10.0, 14.0);
  const netBandsZ = usableLengthZ - 2 * crossAisleW;

  const band1MinZ = topSafeZ;
  const band1MaxZ = band1MinZ + netBandsZ * 0.50;
  const crossNBounds = makeBounds(fieldMinX, fieldMaxX, band1MaxZ, band1MaxZ + crossAisleW);

  const band2MinZ = crossNBounds.maxZ;
  const band2MaxZ = band2MinZ + netBandsZ * 0.25;
  const crossSBounds = makeBounds(fieldMinX, fieldMaxX, band2MaxZ, band2MaxZ + crossAisleW);

  const band3MinZ = crossSBounds.maxZ;
  const band3MaxZ = maxZ - 4.0;

  const trafficCorridors: ReserveTrafficCorridor[] = [
    {
      corridorId: 'TRD-Z04-COR-PED-NORTH',
      name: 'North Perimeter Pedestrian Safety Walkway',
      mode: 'PEDESTRIAN',
      boundsFt: pedNorthBounds,
      centerWorld: [
        round2((pedNorthBounds.minX + pedNorthBounds.maxX) / 2),
        0.15,
        round2((pedNorthBounds.minZ + pedNorthBounds.maxZ) / 2),
      ],
      widthFt: round2(pedNorthBounds.maxX - pedNorthBounds.minX),
      lengthFt: round2(pedNorthBounds.maxZ - pedNorthBounds.minZ),
      speedLimitMph: 3.0,
      clearanceHeightFt: 9.0,
      colorHex: '#22c55e',
    },
    {
      corridorId: 'TRD-Z04-COR-PED-WEST',
      name: 'West Wall Pedestrian Emergency & Inspection Path',
      mode: 'PEDESTRIAN',
      boundsFt: pedWestBounds,
      centerWorld: [
        round2((pedWestBounds.minX + pedWestBounds.maxX) / 2),
        0.15,
        round2((pedWestBounds.minZ + pedWestBounds.maxZ) / 2),
      ],
      widthFt: round2(pedWestBounds.maxX - pedWestBounds.minX),
      lengthFt: round2(pedWestBounds.maxZ - pedWestBounds.minZ),
      speedLimitMph: 3.0,
      clearanceHeightFt: 9.0,
      colorHex: '#22c55e',
    },
    {
      corridorId: 'TRD-Z04-COR-FLT-MAIN',
      name: 'Main North-South Forklift Arterial Spine',
      mode: 'FORKLIFT',
      boundsFt: fltMainBounds,
      centerWorld: [
        round2((fltMainBounds.minX + fltMainBounds.maxX) / 2),
        0.18,
        round2((fltMainBounds.minZ + fltMainBounds.maxZ) / 2),
      ],
      widthFt: round2(fltMainBounds.maxX - fltMainBounds.minX),
      lengthFt: round2(fltMainBounds.maxZ - fltMainBounds.minZ),
      speedLimitMph: 6.0,
      clearanceHeightFt: z04ClearHeightFt,
      colorHex: '#f97316',
    },
    {
      corridorId: 'TRD-Z04-COR-FLT-CROSS-N',
      name: 'North Reserve Forklift Cross-Transfer Aisle',
      mode: 'FORKLIFT',
      boundsFt: crossNBounds,
      centerWorld: [
        round2((crossNBounds.minX + crossNBounds.maxX) / 2),
        0.18,
        round2((crossNBounds.minZ + crossNBounds.maxZ) / 2),
      ],
      widthFt: round2(crossNBounds.maxX - crossNBounds.minX),
      lengthFt: round2(crossNBounds.maxZ - crossNBounds.minZ),
      speedLimitMph: 5.0,
      clearanceHeightFt: z04ClearHeightFt,
      colorHex: '#f97316',
    },
    {
      corridorId: 'TRD-Z04-COR-FLT-CROSS-S',
      name: 'South Bulk Forklift Cross-Transfer Aisle',
      mode: 'FORKLIFT',
      boundsFt: crossSBounds,
      centerWorld: [
        round2((crossSBounds.minX + crossSBounds.maxX) / 2),
        0.18,
        round2((crossSBounds.minZ + crossSBounds.maxZ) / 2),
      ],
      widthFt: round2(crossSBounds.maxX - crossSBounds.minX),
      lengthFt: round2(crossSBounds.maxZ - crossSBounds.minZ),
      speedLimitMph: 5.0,
      clearanceHeightFt: z04ClearHeightFt,
      colorHex: '#f97316',
    },
    {
      corridorId: 'TRD-Z04-COR-AMR-EAST',
      name: 'East Reserve-to-Core AMR Replenishment Corridor',
      mode: 'AMR',
      boundsFt: amrEastBounds,
      centerWorld: [
        round2((amrEastBounds.minX + amrEastBounds.maxX) / 2),
        0.2,
        round2((amrEastBounds.minZ + amrEastBounds.maxZ) / 2),
      ],
      widthFt: round2(amrEastBounds.maxX - amrEastBounds.minX),
      lengthFt: round2(amrEastBounds.maxZ - amrEastBounds.minZ),
      speedLimitMph: 4.5,
      clearanceHeightFt: 16.0,
      colorHex: '#06b6d4',
    },
  ];

  // 2. Parametric & Support Storage Blocks across all 8 required systems
  const fieldMidX = fieldMinX + fieldW * 0.5;
  const band3Col1MaxX = fieldMinX + fieldW * 0.34;
  const band3Col2MaxX = fieldMinX + fieldW * 0.68;

  const bufBandStep = (maxZ - 12.0 - (topSafeZ + 8.0)) / 3;
  const bufZ0 = topSafeZ + 8.0;

  const blockSpecs: BuildBlockSpec[] = [
    {
      blockId: 'TRD-Z04-BLK-SEL',
      shortCode: 'SEL',
      name: 'Selective Pallet Racking Bank',
      systemType: 'SELECTIVE_PALLET',
      description: 'Direct single-selectivity adjustable pallet racking for high-SKU reserve replenishment.',
      boundsFt: makeBounds(fieldMinX, fieldMidX - 1.5, band1MinZ + 1, band1MaxZ - 1),
      z04ClearHeightFt,
      requestedRows: config.rackRows,
      baysPerRow: config.baysPerRow,
      storageLevels: config.storageLevels,
      positionsPerLevel: config.positionsPerLevel,
      rackDepthDeep: config.rackDepth === 'double' ? 2 : 1,
      beamElevationStepFt: config.beamElevationStepFt,
      aisleType: config.aisleType,
      aisleWidthFt: primaryAisleWidth,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.96,
      fillFraction,
      dominantSkuClass: 'A_FAST_PALLET',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'FORKLIFT',
      colorHex: RESERVE_SYSTEM_META.SELECTIVE_PALLET.colorHex,
      assumptionNotes: [
        `Single/configurable ${config.rackDepth} depth selective bank`,
        `Aisle class: ${RESERVE_AISLE_LABELS[config.aisleType]}`,
        `Preliminary max assumed pallet weight: ${config.loadEnvelopeFt.maxPalletWeightLb.toLocaleString()} lb`,
      ],
      globalSequenceOffset: 0,
    },
    {
      blockId: 'TRD-Z04-BLK-DBL',
      shortCode: 'DBL',
      name: 'Double-Deep Racking Bank',
      systemType: 'DOUBLE_DEEP',
      description: 'High-density 2-deep LIFO racking serviced by pantograph/deep-reach forklifts.',
      boundsFt: makeBounds(fieldMidX + 1.5, fieldMaxX, band1MinZ + 1, band1MaxZ - 1),
      z04ClearHeightFt,
      requestedRows: Math.max(1, Math.round(config.rackRows * 0.75)),
      baysPerRow: config.baysPerRow,
      storageLevels: config.storageLevels,
      positionsPerLevel: config.positionsPerLevel,
      rackDepthDeep: 2,
      beamElevationStepFt: config.beamElevationStepFt,
      aisleType: config.aisleType,
      aisleWidthFt: primaryAisleWidth,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.88, // accounts for ~12% double-deep honeycombing loss
      fillFraction,
      dominantSkuClass: 'B_MEDIUM_CASE',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'FORKLIFT',
      colorHex: RESERVE_SYSTEM_META.DOUBLE_DEEP.colorHex,
      assumptionNotes: [
        '2-deep reach racking with 12% assumed honeycombing accessibility loss',
        `Aisle class: ${RESERVE_AISLE_LABELS[config.aisleType]}`,
        'Not certified for slab shear or seismic baseplate uplift',
      ],
      globalSequenceOffset: 400,
    },
    {
      blockId: 'TRD-Z04-BLK-SLW',
      shortCode: 'SLW',
      name: 'Slow-Moving Archive Racking',
      systemType: 'SLOW_MOVING',
      description: 'Low-velocity reserve storage for C-class and long-tail reserve stock.',
      boundsFt: makeBounds(fieldMinX, fieldMidX - 1.5, band2MinZ + 1, band2MaxZ - 1),
      z04ClearHeightFt,
      requestedRows: Math.max(1, Math.min(config.rackRows, 3)),
      baysPerRow: Math.max(3, Math.round(config.baysPerRow * 0.55)),
      storageLevels: Math.min(6, config.storageLevels + 1),
      positionsPerLevel: config.positionsPerLevel,
      rackDepthDeep: 1,
      beamElevationStepFt: Math.max(5.0, config.beamElevationStepFt - 0.5),
      aisleType: 'vna_turret',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.vna_turret,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.94,
      fillFraction,
      dominantSkuClass: 'C_SLOW_ARCHIVE',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'FORKLIFT',
      colorHex: RESERVE_SYSTEM_META.SLOW_MOVING.colorHex,
      assumptionNotes: [
        'Compressed VNA lane geometry for low-turn archive pallets',
        'High static dwell duration assumed (preliminary only)',
      ],
      globalSequenceOffset: 900,
    },
    {
      blockId: 'TRD-Z04-BLK-SEA',
      shortCode: 'SEA',
      name: 'Seasonal Overflow Block',
      systemType: 'SEASONAL_OVERFLOW',
      description: 'Peak-season surge reserve storage with flexible pallet lane staging.',
      boundsFt: makeBounds(fieldMidX + 1.5, fieldMaxX, band2MinZ + 1, band2MaxZ - 1),
      z04ClearHeightFt,
      requestedRows: Math.max(1, Math.min(config.rackRows, 3)),
      baysPerRow: Math.max(3, Math.round(config.baysPerRow * 0.55)),
      storageLevels: Math.max(2, config.storageLevels - 1),
      positionsPerLevel: config.positionsPerLevel,
      rackDepthDeep: 2,
      beamElevationStepFt: config.beamElevationStepFt,
      aisleType: 'reach_truck',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.reach_truck,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.9,
      fillFraction: clamp(fillFraction * 0.95, 0, 1),
      dominantSkuClass: 'SEASONAL_SURGE',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'FORKLIFT',
      colorHex: RESERVE_SYSTEM_META.SEASONAL_OVERFLOW.colorHex,
      assumptionNotes: [
        'Seasonal promotional surge buffer with 10% re-slotting allowance',
        'Conceptual layout only; HVAC/fire demand unverified',
      ],
      globalSequenceOffset: 1400,
    },
    {
      blockId: 'TRD-Z04-BLK-BLK',
      shortCode: 'BLK',
      name: 'Floor-Stacked Bulk Inventory',
      systemType: 'FLOOR_BULK',
      description: 'Rackless block-stacked pallet lanes for stackable homogeneous bulk freight.',
      boundsFt: makeBounds(fieldMinX, band3Col1MaxX - 1.5, band3MinZ + 1, band3MaxZ - 1),
      z04ClearHeightFt,
      requestedRows: 2,
      baysPerRow: 5,
      storageLevels: 3, // max 3-high floor stack assumption
      positionsPerLevel: 2,
      rackDepthDeep: 1,
      beamElevationStepFt: config.palletDimensionsFt.heightFt + 0.25,
      aisleType: 'standard_counterbalance',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.standard_counterbalance,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.85,
      fillFraction,
      dominantSkuClass: 'OVERSIZED_BULK',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'FORKLIFT',
      colorHex: RESERVE_SYSTEM_META.FLOOR_BULK.colorHex,
      assumptionNotes: [
        'Max 3-high floor stacking assumption; crush resistance unverified',
        'Counterbalance 12.0 ft turning access preserved',
      ],
      globalSequenceOffset: 1900,
    },
    {
      blockId: 'TRD-Z04-BLK-OVR',
      shortCode: 'OVR',
      name: 'Oversized & Non-Standard Storage',
      systemType: 'OVERSIZED',
      description: 'Wide-bay cantilever/heavy storage for irregular, long, or overweight unit loads.',
      boundsFt: makeBounds(band3Col1MaxX + 1.5, band3Col2MaxX - 1.5, band3MinZ + 1, band3MaxZ - 1),
      z04ClearHeightFt,
      requestedRows: 2,
      baysPerRow: 4,
      storageLevels: 2,
      positionsPerLevel: 1,
      rackDepthDeep: 1,
      beamElevationStepFt: 8.5,
      aisleType: 'standard_counterbalance',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.standard_counterbalance,
      palletDimensionsFt: {
        lengthFt: Math.min(6.0, config.palletDimensionsFt.lengthFt + 1.4),
        widthFt: Math.min(5.0, config.palletDimensionsFt.widthFt + 1.4),
        heightFt: Math.min(7.5, config.palletDimensionsFt.heightFt + 1.2),
      },
      loadEnvelopeFt: {
        widthMarginFt: 0.65,
        depthMarginFt: 0.75,
        heightClearanceFt: 0.75,
      },
      usableFraction: 0.88,
      fillFraction,
      dominantSkuClass: 'OVERSIZED_BULK',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'FORKLIFT',
      colorHex: RESERVE_SYSTEM_META.OVERSIZED.colorHex,
      assumptionNotes: [
        'Expanded oversized load envelope; requires verified floor slab point-load review',
      ],
      globalSequenceOffset: 2200,
    },
    {
      blockId: 'TRD-Z04-BLK-EMP',
      shortCode: 'EMP',
      name: 'Empty Rack & Pallet Pool',
      systemType: 'EMPTY_RACK_PALLET',
      description: 'Staging and recovery pool for empty GMA pallets, totes, and spare rack beams.',
      boundsFt: makeBounds(band3Col2MaxX + 1.5, fieldMaxX, band3MinZ + 1, band3MaxZ - 1),
      z04ClearHeightFt,
      requestedRows: 2,
      baysPerRow: 4,
      storageLevels: 3,
      positionsPerLevel: 2,
      rackDepthDeep: 1,
      beamElevationStepFt: 5.5,
      aisleType: 'standard_counterbalance',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.standard_counterbalance,
      palletDimensionsFt: { lengthFt: 4.0, widthFt: 3.33, heightFt: 4.2 },
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.92,
      fillFraction: clamp(fillFraction * 0.65, 0.25, 0.9),
      dominantSkuClass: 'EMPTY_POOL',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'FORKLIFT',
      colorHex: RESERVE_SYSTEM_META.EMPTY_RACK_PALLET.colorHex,
      assumptionNotes: [
        'Dedicated empty pallet & spare rack recovery pool outside active inventory valuation',
      ],
      globalSequenceOffset: 2500,
    },
    // Three dedicated Reserve Replenishment Buffers feeding Z02 L00 / L01 / L02
    {
      blockId: 'TRD-Z04-BUF-L00',
      shortCode: 'B00',
      name: 'L00 Replenishment Buffer (Full Pallet)',
      systemType: 'REPLENISHMENT_BUFFER',
      description: 'Forklift-to-AMR pallet handoff buffer staging full pallets bound for Z02 Level L00 (+0 ft).',
      boundsFt: makeBounds(bufMinX, bufMaxX, bufZ0, bufZ0 + bufBandStep * 0.82),
      z04ClearHeightFt,
      requestedRows: 1,
      baysPerRow: 5,
      storageLevels: 2,
      positionsPerLevel: 2,
      rackDepthDeep: 1,
      beamElevationStepFt: 6.5,
      aisleType: 'reach_truck',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.reach_truck,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.95,
      fillFraction: clamp(fillFraction * 0.85, 0.2, 0.95),
      dominantSkuClass: 'A_FAST_PALLET',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'AMR',
      targetReplenishmentFloor: 'L00',
      colorHex: '#e11d48',
      assumptionNotes: [
        'Ground-level interface into Z02 L00 heavy AMR pallet network',
      ],
      globalSequenceOffset: 2800,
    },
    {
      blockId: 'TRD-Z04-BUF-L01',
      shortCode: 'B01',
      name: 'L01 Replenishment Buffer (Case Transfer)',
      systemType: 'REPLENISHMENT_BUFFER',
      description: 'Mid-level vertical lift interface staging pallets/cases bound for Z02 Level L01 (+27 ft).',
      boundsFt: makeBounds(
        bufMinX,
        bufMaxX,
        bufZ0 + bufBandStep,
        bufZ0 + bufBandStep * 1.82
      ),
      z04ClearHeightFt,
      requestedRows: 1,
      baysPerRow: 5,
      storageLevels: 3,
      positionsPerLevel: 2,
      rackDepthDeep: 1,
      beamElevationStepFt: 6.5,
      aisleType: 'reach_truck',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.reach_truck,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.95,
      fillFraction: clamp(fillFraction * 0.85, 0.2, 0.95),
      dominantSkuClass: 'B_MEDIUM_CASE',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'AMR',
      targetReplenishmentFloor: 'L01',
      colorHex: '#f97316',
      assumptionNotes: [
        'Linked to Z02 L01 (+27 ft) via West Reserve vertical reciprocating lift',
      ],
      globalSequenceOffset: 3000,
    },
    {
      blockId: 'TRD-Z04-BUF-L02',
      shortCode: 'B02',
      name: 'L02 Replenishment Buffer (Goods-to-Person)',
      systemType: 'REPLENISHMENT_BUFFER',
      description: 'Upper replenishment buffer feeding decant/tote elevators to Z02 Level L02 (+54 ft).',
      boundsFt: makeBounds(
        bufMinX,
        bufMaxX,
        bufZ0 + bufBandStep * 2,
        bufZ0 + bufBandStep * 2.82
      ),
      z04ClearHeightFt,
      requestedRows: 1,
      baysPerRow: 5,
      storageLevels: 3,
      positionsPerLevel: 2,
      rackDepthDeep: 1,
      beamElevationStepFt: 6.5,
      aisleType: 'reach_truck',
      aisleWidthFt: RESERVE_AISLE_WIDTH_FT.reach_truck,
      palletDimensionsFt: config.palletDimensionsFt,
      loadEnvelopeFt: config.loadEnvelopeFt,
      usableFraction: 0.95,
      fillFraction: clamp(fillFraction * 0.85, 0.2, 0.95),
      dominantSkuClass: 'A_FAST_PALLET',
      normalizedSkuWeights: normalizedWeights,
      primaryTrafficMode: 'AMR',
      targetReplenishmentFloor: 'L02',
      colorHex: '#a855f7',
      assumptionNotes: [
        'Linked to Z02 L02 (+54 ft) via high-bay tote replenishment lift',
      ],
      globalSequenceOffset: 3200,
    },
  ];

  const blocks = blockSpecs.map(buildParametricBlock);
  const blockById: Record<string, ReserveStorageBlock> = {};
  const allPositions: ReserveStoragePosition[] = [];
  const positionByLocationId: Record<string, ReserveStoragePosition> = {};
  let duplicateLocationIdCount = 0;

  for (const block of blocks) {
    blockById[block.blockId] = block;
    for (const pos of block.positions) {
      allPositions.push(pos);
      if (positionByLocationId[pos.locationId]) {
        duplicateLocationIdCount += 1;
      } else {
        positionByLocationId[pos.locationId] = pos;
      }
    }
  }

  // 3. Replenishment Interfaces (Z04 -> Z02 Core across Floor Levels L00 / L01 / L02)
  const bufL00 = blockById['TRD-Z04-BUF-L00'];
  const bufL01 = blockById['TRD-Z04-BUF-L01'];
  const bufL02 = blockById['TRD-Z04-BUF-L02'];
  const coreEntryX = round2(maxX + 28.0);

  const replenishmentInterfaces: ReserveReplenishmentInterface[] = [
    {
      interfaceId: 'TRD-Z04-RPL-L00',
      name: 'Reserve → Core L00 Full-Pallet Shuttle Link',
      sourceBlockId: bufL00.blockId,
      targetZoneId: 'Z02',
      targetFloorId: 'L00',
      targetElevationFt: 0,
      transferMechanism: 'Grade-Level AMR Pallet Transfer Portal',
      waypointsWorld: [
        [bufL00.centerWorld[0], 2.0, bufL00.centerWorld[2]],
        [round2(maxX - 4), 2.0, bufL00.centerWorld[2]],
        [coreEntryX, 2.0, bufL00.centerWorld[2]],
      ],
      bufferPositions: bufL00.usablePositions,
      designPalletsPerHr: 42,
      colorHex: '#e11d48',
    },
    {
      interfaceId: 'TRD-Z04-RPL-L01',
      name: 'Reserve → Core L01 Vertical Case Elevator',
      sourceBlockId: bufL01.blockId,
      targetZoneId: 'Z02',
      targetFloorId: 'L01',
      targetElevationFt: 27,
      transferMechanism: 'Twin-Mast Vertical Reciprocating Conveyor (+27 ft)',
      waypointsWorld: [
        [bufL01.centerWorld[0], 2.0, bufL01.centerWorld[2]],
        [round2(maxX - 8), 2.0, bufL01.centerWorld[2]],
        [round2(maxX - 2), 29.0, bufL01.centerWorld[2]],
        [coreEntryX, 29.0, bufL01.centerWorld[2]],
      ],
      bufferPositions: bufL01.usablePositions,
      designPalletsPerHr: 36,
      colorHex: '#f97316',
    },
    {
      interfaceId: 'TRD-Z04-RPL-L02',
      name: 'Reserve → Core L02 High-Bay Tote/Decant Lift',
      sourceBlockId: bufL02.blockId,
      targetZoneId: 'Z02',
      targetFloorId: 'L02',
      targetElevationFt: 54,
      transferMechanism: 'High-Lift Replenishment Spiral / VRC (+54 ft)',
      waypointsWorld: [
        [bufL02.centerWorld[0], 2.0, bufL02.centerWorld[2]],
        [round2(maxX - 8), 2.0, bufL02.centerWorld[2]],
        [round2(maxX - 2), 56.0, bufL02.centerWorld[2]],
        [coreEntryX, 56.0, bufL02.centerWorld[2]],
      ],
      bufferPositions: bufL02.usablePositions,
      designPalletsPerHr: 28,
      colorHex: '#a855f7',
    },
  ];

  // 4. Aggregated System & SKU Metrics (excluding Empty Pool from inventory tonnage/unit volume)
  const systemOrder: ReserveSystemType[] = [
    'SELECTIVE_PALLET',
    'DOUBLE_DEEP',
    'SLOW_MOVING',
    'SEASONAL_OVERFLOW',
    'FLOOR_BULK',
    'OVERSIZED',
    'REPLENISHMENT_BUFFER',
    'EMPTY_RACK_PALLET',
  ];

  const systemBreakdown: ReserveSystemSummaryRow[] = systemOrder.map((sysType) => {
    const matching = blocks.filter((b) => b.systemType === sysType);
    const areaSqFt = round2(matching.reduce((s, b) => s + b.areaSqFt, 0));
    const theoreticalPositions = matching.reduce((s, b) => s + b.theoreticalPositions, 0);
    const usablePositions = matching.reduce((s, b) => s + b.usablePositions, 0);
    const occupiedPositions = matching.reduce((s, b) => s + b.occupiedPositions, 0);
    return {
      systemType: sysType,
      label: RESERVE_SYSTEM_META[sysType].label,
      blockCount: matching.length,
      areaSqFt,
      theoreticalPositions,
      usablePositions,
      occupiedPositions,
      fillPct: usablePositions > 0 ? round2((occupiedPositions / usablePositions) * 100) : 0,
    };
  });

  const skuKeys: ReserveSkuClass[] = [
    'A_FAST_PALLET',
    'B_MEDIUM_CASE',
    'C_SLOW_ARCHIVE',
    'SEASONAL_SURGE',
    'OVERSIZED_BULK',
  ];
  const skuBreakdown: ReserveSkuBreakdownRow[] = skuKeys.map((skuClass) => {
    const occupiedForSku = allPositions.filter(
      (p) => p.occupied && p.skuClass === skuClass
    ).length;
    const cases = occupiedForSku * config.casesPerPalletAssumption;
    const units = cases * config.unitsPerCaseAssumption;
    return {
      skuClass,
      label: RESERVE_SKU_META[skuClass].label,
      targetSharePct: round2(config.skuAllocation[skuClass]),
      normalizedSharePct: round2(normalizedWeights[skuClass] * 100),
      occupiedPositions: occupiedForSku,
      estimatedCases: cases,
      estimatedUnits: units,
      colorHex: RESERVE_SKU_META[skuClass].colorHex,
    };
  });

  const z04GrossAreaSqFt = round2(totalWidthFt * totalLengthFt);
  const storageFootprintSqFt = round2(blocks.reduce((s, b) => s + b.areaSqFt, 0));
  const trafficCorridorSqFt = round2(
    trafficCorridors.reduce((s, c) => s + c.widthFt * c.lengthFt, 0)
  );
  const theoreticalPositions = blocks.reduce((s, b) => s + b.theoreticalPositions, 0);
  const usablePositions = blocks.reduce((s, b) => s + b.usablePositions, 0);
  const occupiedPositions = blocks.reduce((s, b) => s + b.occupiedPositions, 0);
  const emptyAvailablePositions = Math.max(0, usablePositions - occupiedPositions);

  // Exclude EMPTY_RACK_PALLET from salable inventory capacity estimates
  const activeOccupiedInventoryPallets = blocks
    .filter((b) => b.systemType !== 'EMPTY_RACK_PALLET')
    .reduce((s, b) => s + b.occupiedPositions, 0);

  const estimatedCaseCapacity =
    activeOccupiedInventoryPallets * config.casesPerPalletAssumption;
  const estimatedUnitCapacity =
    estimatedCaseCapacity * config.unitsPerCaseAssumption;
  const estimatedActiveInventoryTons = round2(
    (activeOccupiedInventoryPallets * config.loadEnvelopeFt.maxPalletWeightLb) / 2000
  );

  const summary: ReserveStorageSummary = {
    z04GrossAreaSqFt,
    storageFootprintSqFt,
    trafficCorridorSqFt,
    theoreticalPositions,
    usablePositions,
    occupiedPositions,
    emptyAvailablePositions,
    overallFillPct:
      usablePositions > 0 ? round2((occupiedPositions / usablePositions) * 100) : 0,
    theoreticalDensityPer1000SqFt:
      z04GrossAreaSqFt > 0
        ? round2((theoreticalPositions / z04GrossAreaSqFt) * 1000)
        : 0,
    usableDensityPer1000SqFt:
      z04GrossAreaSqFt > 0
        ? round2((usablePositions / z04GrossAreaSqFt) * 1000)
        : 0,
    sqFtPerUsablePosition:
      usablePositions > 0 ? round2(z04GrossAreaSqFt / usablePositions) : 0,
    estimatedPalletCapacity: activeOccupiedInventoryPallets,
    estimatedCaseCapacity,
    estimatedUnitCapacity,
    estimatedActiveInventoryTons,
    isVerifiedLoadBearingCapacity: false,
    isVerifiedOperationalCapacity: false,
    disclaimer: RESERVE_STORAGE_DISCLAIMER,
  };

  // 5. Validation Invariants
  const allBlocksWithinZ04Bounds = blocks.every(
    (b) =>
      b.boundsFt.minX >= minX - 0.05 &&
      b.boundsFt.maxX <= maxX + 0.05 &&
      b.boundsFt.minZ >= minZ - 0.05 &&
      b.boundsFt.maxZ <= maxZ + 0.05
  );

  let blockOverlapCount = 0;
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      if (boundsOverlap2D(blocks[i].boundsFt, blocks[j].boundsFt)) {
        blockOverlapCount += 1;
      }
    }
  }

  let trafficOverlapCount = 0;
  for (let i = 0; i < trafficCorridors.length; i += 1) {
    for (let j = i + 1; j < trafficCorridors.length; j += 1) {
      if (
        trafficCorridors[i].mode !== trafficCorridors[j].mode &&
        boundsOverlap2D(trafficCorridors[i].boundsFt, trafficCorridors[j].boundsFt)
      ) {
        trafficOverlapCount += 1;
      }
    }
    for (const block of blocks) {
      if (boundsOverlap2D(trafficCorridors[i].boundsFt, block.boundsFt)) {
        trafficOverlapCount += 1;
      }
    }
  }

  const systemSet = new Set(blocks.map((b) => b.systemType));
  const validation: ReserveStorageValidation = {
    uniqueLocationIds: duplicateLocationIdCount === 0,
    duplicateLocationIdCount,
    allBlocksWithinZ04Bounds,
    zeroBlockOverlaps: blockOverlapCount === 0,
    trafficModesSeparated: trafficOverlapCount === 0,
    trafficOverlapCount,
    allEightSystemsPresent: systemOrder.every((s) => systemSet.has(s)),
    replenishmentInterfacesCount: replenishmentInterfaces.length,
    skuAllocationNormalizedPct: round2(
      skuBreakdown.reduce((s, r) => s + r.normalizedSharePct, 0)
    ),
  };

  return {
    zoneId: 'Z04',
    z04Bounds,
    z04ClearHeightFt,
    config,
    blocks,
    blockById,
    trafficCorridors,
    replenishmentInterfaces,
    positions: allPositions,
    positionByLocationId,
    systemBreakdown,
    skuBreakdown,
    summary,
    validation,
  };
}
