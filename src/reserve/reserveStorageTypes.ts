import type { WorldBoundsFt } from '../facility/masterFacilityTypes';
import type { FloorLevelId } from '../types/viewport';

export type ReserveSystemType =
  | 'SELECTIVE_PALLET'
  | 'DOUBLE_DEEP'
  | 'FLOOR_BULK'
  | 'OVERSIZED'
  | 'SLOW_MOVING'
  | 'SEASONAL_OVERFLOW'
  | 'REPLENISHMENT_BUFFER'
  | 'EMPTY_RACK_PALLET';

export type ReserveAisleType = 'standard_counterbalance' | 'reach_truck' | 'vna_turret';

export type ReserveRackDepthMode = 'single' | 'double';

export type ReserveTrafficMode = 'FORKLIFT' | 'AMR' | 'PEDESTRIAN';

export type ReserveSkuClass =
  | 'A_FAST_PALLET'
  | 'B_MEDIUM_CASE'
  | 'C_SLOW_ARCHIVE'
  | 'SEASONAL_SURGE'
  | 'OVERSIZED_BULK';

export interface ReservePalletDimensionsFt {
  lengthFt: number;
  widthFt: number;
  heightFt: number;
}

export interface ReserveLoadEnvelopeFt {
  widthMarginFt: number;
  depthMarginFt: number;
  heightClearanceFt: number;
  maxPalletWeightLb: number;
}

export interface ReserveSkuAllocationPct {
  A_FAST_PALLET: number;
  B_MEDIUM_CASE: number;
  C_SLOW_ARCHIVE: number;
  SEASONAL_SURGE: number;
  OVERSIZED_BULK: number;
}

export interface ReserveStorageConfig {
  /** Requested parametric rack rows per racked bank (auto-clamped to Z04 bounds). */
  rackRows: number;
  /** Parametric structural bays along each rack row. */
  baysPerRow: number;
  /** Vertical beam tiers per rack bay. */
  storageLevels: number;
  /** Pallet positions horizontally per bay per level. */
  positionsPerLevel: number;
  /** Single-deep vs double-deep primary racking depth configuration. */
  rackDepth: ReserveRackDepthMode;
  /** Vertical center-to-center elevation step between rack beams in feet. */
  beamElevationStepFt: number;
  /** Unit load pallet footprint & height assumptions (ft). */
  palletDimensionsFt: ReservePalletDimensionsFt;
  /** Required flue, upright clearance, and assumed preliminary load weight. */
  loadEnvelopeFt: ReserveLoadEnvelopeFt;
  /** MHE aisle width class governing reach vs counterbalance vs VNA density. */
  aisleType: ReserveAisleType;
  /** Target inventory fill percentage across usable storage positions (0..100). */
  rackFillPct: number;
  /** Target SKU class share percentages across occupied inventory. */
  skuAllocation: ReserveSkuAllocationPct;
  /** Preliminary case & unit conversion assumptions for capacity estimates. */
  casesPerPalletAssumption: number;
  unitsPerCaseAssumption: number;
}

export interface ReserveStoragePosition {
  locationId: string;
  blockId: string;
  systemType: ReserveSystemType;
  rowIndex: number;
  bayIndex: number;
  levelIndex: number;
  slotIndex: number;
  depthIndex: number;
  elevationFt: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  palletSizeFt: [number, number, number];
  envelopeSizeFt: [number, number, number];
  usable: boolean;
  occupied: boolean;
  skuClass: ReserveSkuClass | 'EMPTY_POOL';
}

export interface ReserveRackGeometryBay {
  bayId: string;
  blockId: string;
  rowIndex: number;
  bayIndex: number;
  centerWorld: [number, number, number];
  bayWidthFt: number;
  bayDepthFt: number;
  bayHeightFt: number;
  levelCount: number;
  beamElevationStepFt: number;
}

export interface ReserveStorageBlock {
  blockId: string;
  shortCode: string;
  name: string;
  systemType: ReserveSystemType;
  description: string;
  boundsFt: WorldBoundsFt;
  centerWorld: [number, number, number];
  widthFt: number;
  lengthFt: number;
  heightFt: number;
  areaSqFt: number;
  requestedRows: number;
  fittedRows: number;
  baysPerRow: number;
  storageLevels: number;
  positionsPerLevel: number;
  rackDepthDeep: number;
  beamElevationStepFt: number;
  aisleType: ReserveAisleType;
  aisleWidthFt: number;
  theoreticalPositions: number;
  usablePositions: number;
  occupiedPositions: number;
  emptyPositions: number;
  fillPctApplied: number;
  dominantSkuClass: ReserveSkuClass | 'EMPTY_POOL';
  primaryTrafficMode: ReserveTrafficMode;
  targetReplenishmentFloor?: FloorLevelId;
  colorHex: string;
  /** Explicitly marks that engineering capacity is preliminary/non-certified. */
  isVerifiedLoadBearingCapacity: false;
  isVerifiedOperationalCapacity: false;
  assumptionNotes: string[];
  bays: ReserveRackGeometryBay[];
  positions: ReserveStoragePosition[];
}

export interface ReserveTrafficCorridor {
  corridorId: string;
  name: string;
  mode: ReserveTrafficMode;
  boundsFt: WorldBoundsFt;
  centerWorld: [number, number, number];
  widthFt: number;
  lengthFt: number;
  speedLimitMph: number;
  clearanceHeightFt: number;
  colorHex: string;
}

export interface ReserveReplenishmentInterface {
  interfaceId: string;
  name: string;
  sourceBlockId: string;
  targetZoneId: 'Z02';
  targetFloorId: FloorLevelId;
  targetElevationFt: number;
  transferMechanism: string;
  waypointsWorld: [number, number, number][];
  bufferPositions: number;
  designPalletsPerHr: number;
  colorHex: string;
}

export interface ReserveSkuBreakdownRow {
  skuClass: ReserveSkuClass;
  label: string;
  targetSharePct: number;
  normalizedSharePct: number;
  occupiedPositions: number;
  estimatedCases: number;
  estimatedUnits: number;
  colorHex: string;
}

export interface ReserveSystemSummaryRow {
  systemType: ReserveSystemType;
  label: string;
  blockCount: number;
  areaSqFt: number;
  theoreticalPositions: number;
  usablePositions: number;
  occupiedPositions: number;
  fillPct: number;
}

export interface ReserveStorageSummary {
  z04GrossAreaSqFt: number;
  storageFootprintSqFt: number;
  trafficCorridorSqFt: number;
  theoreticalPositions: number;
  usablePositions: number;
  occupiedPositions: number;
  emptyAvailablePositions: number;
  overallFillPct: number;
  theoreticalDensityPer1000SqFt: number;
  usableDensityPer1000SqFt: number;
  sqFtPerUsablePosition: number;
  estimatedPalletCapacity: number;
  estimatedCaseCapacity: number;
  estimatedUnitCapacity: number;
  estimatedActiveInventoryTons: number;
  isVerifiedLoadBearingCapacity: false;
  isVerifiedOperationalCapacity: false;
  disclaimer: string;
}

export interface ReserveStorageValidation {
  uniqueLocationIds: boolean;
  duplicateLocationIdCount: number;
  allBlocksWithinZ04Bounds: boolean;
  zeroBlockOverlaps: boolean;
  trafficModesSeparated: boolean;
  trafficOverlapCount: number;
  allEightSystemsPresent: boolean;
  replenishmentInterfacesCount: number;
  skuAllocationNormalizedPct: number;
}

export interface ReserveStorageModel {
  zoneId: 'Z04';
  z04Bounds: WorldBoundsFt;
  z04ClearHeightFt: number;
  config: ReserveStorageConfig;
  blocks: ReserveStorageBlock[];
  blockById: Record<string, ReserveStorageBlock>;
  trafficCorridors: ReserveTrafficCorridor[];
  replenishmentInterfaces: ReserveReplenishmentInterface[];
  positions: ReserveStoragePosition[];
  positionByLocationId: Record<string, ReserveStoragePosition>;
  systemBreakdown: ReserveSystemSummaryRow[];
  skuBreakdown: ReserveSkuBreakdownRow[];
  summary: ReserveStorageSummary;
  validation: ReserveStorageValidation;
}
