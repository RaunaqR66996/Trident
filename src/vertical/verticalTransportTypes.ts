import type { WorldBoundsFt } from '../facility/masterFacilityTypes';
import type { FloorLevelId } from '../types/viewport';

export type VerticalEquipmentType =
  | 'vrc'
  | 'pallet_lift'
  | 'carton_lift'
  | 'tote_lift'
  | 'continuous_vertical_conveyor'
  | 'transfer_conveyor'
  | 'service_lift';

export type VerticalFlowDirection =
  | 'INBOUND_UP'
  | 'OUTBOUND_DOWN'
  | 'BIDIRECTIONAL_SERVICE'
  | 'HORIZONTAL_TRANSFER';

export type VerticalPathwayGroup = 'INBOUND' | 'OUTBOUND' | 'SERVICE';

export type VerticalConfigPresetId =
  | 'baseline_balanced'
  | 'high_throughput_cvc'
  | 'redundant_n_plus_1';

export type VerticalDowntimeScenarioId =
  | 'none'
  | 'single_inbound_lift_out'
  | 'single_outbound_lift_out'
  | 'pallet_vrc_maintenance'
  | 'dual_peak_degraded';

export interface VerticalEquipmentCatalogEntry {
  readonly type: VerticalEquipmentType;
  readonly label: string;
  readonly shortCode: string;
  readonly supportedHandlingUnit: string;
  readonly defaultPayloadLb: number;
  readonly defaultSpeedFpm: number;
  readonly defaultLoadUnloadSec: number;
  readonly isContinuous: boolean;
  readonly continuousPitchSec: number | null;
  readonly unitsPerCycle: number;
  readonly defaultBufferCapacity: number;
  readonly bufferUnit: string;
  readonly defaultAvailabilityPct: number;
  readonly shaftFootprintFt: readonly [number, number];
  readonly defaultMaintenanceClearanceFt: number;
  readonly loadingInterface: string;
  readonly unloadingInterface: string;
  readonly rateUnit: string;
  readonly colorHex: string;
}

export interface VerticalTransportConfig {
  readonly activePreset: VerticalConfigPresetId;
  readonly downtimeScenario: VerticalDowntimeScenarioId;
  readonly availabilityOverridePct: number;
  readonly speedScalePct: number;
  readonly bufferScalePct: number;
  readonly maintenanceClearanceFt: number;
}

export interface FloorOpeningRecord {
  readonly floorId: FloorLevelId;
  readonly elevationFt: number;
  readonly boundsFt: WorldBoundsFt;
  readonly frameworkShaftId: string | null;
  readonly alignmentDeviationFt: number;
}

export interface FloorInterfaceRecord {
  readonly floorId: FloorLevelId;
  readonly elevationFt: number;
  readonly role: 'LOADING' | 'UNLOADING' | 'SERVICE_DOOR';
  readonly interfaceType: string;
  readonly worldPos: readonly [number, number, number];
}

export interface VerticalTransportAsset {
  readonly equipmentId: string;
  readonly code: string;
  readonly name: string;
  readonly equipmentType: VerticalEquipmentType;
  readonly equipmentTypeLabel: string;
  readonly flowDirection: VerticalFlowDirection;
  readonly pathwayGroup: VerticalPathwayGroup;
  readonly originFloor: FloorLevelId;
  readonly destinationFloor: FloorLevelId;
  readonly servedFloors: readonly FloorLevelId[];
  readonly supportedHandlingUnit: string;
  readonly nominalPayloadLb: number;
  readonly loadingInterface: string;
  readonly unloadingInterface: string;
  readonly travelDistanceFt: number;
  readonly cycleTimeSec: number;
  readonly bufferCapacity: number;
  readonly bufferUnit: string;
  readonly availabilityPct: number;
  readonly nominalThroughputPerHr: number;
  readonly effectiveThroughputPerHr: number;
  readonly rateUnit: string;
  readonly isOfflineInScenario: boolean;
  readonly shaftBounds: WorldBoundsFt;
  readonly centerWorld: readonly [number, number, number];
  readonly floorOpenings: readonly FloorOpeningRecord[];
  readonly floorInterfaces: readonly FloorInterfaceRecord[];
  readonly maintenanceEnvelopeBounds: WorldBoundsFt;
  readonly hostModuleId: string | null;
  readonly colorHex: string;
  readonly engineeringNote: string;
}

export interface VerticalQueueChannelResult {
  readonly channelId: string;
  readonly label: string;
  readonly pathwayGroup: VerticalPathwayGroup;
  readonly unitLabel: string;
  readonly demandPerHr: number;
  readonly activeLiftCount: number;
  readonly offlineLiftCount: number;
  readonly nominalCapacityPerHr: number;
  readonly effectiveCapacityPerHr: number;
  readonly utilizationRho: number;
  readonly avgQueueLengthUnits: number;
  readonly avgWaitTimeSec: number;
  readonly totalBufferCapacity: number;
  readonly bufferSufficient: boolean;
  readonly status: 'OK' | 'TIGHT' | 'SATURATED';
}

export interface VerticalScenarioComparisonRow {
  readonly presetId: VerticalConfigPresetId;
  readonly label: string;
  readonly totalVerticalLifts: number;
  readonly transferConveyorCount: number;
  readonly activeLiftsUnderDowntime: number;
  readonly worstChannelUtilizationRho: number;
  readonly peakQueueUnits: number;
  readonly anyChannelSaturated: boolean;
  readonly estimatedHeadroomPct: number;
  readonly downtimeResilienceRating: 'PASS' | 'DEGRADED' | 'FAIL';
}

export interface VerticalTransportValidation {
  readonly allEquipmentIdsUnique: boolean;
  readonly allSevenEquipmentTypesPresent: boolean;
  readonly inboundOutboundSeparated: boolean;
  readonly crossFloorShaftAlignmentValid: boolean;
  readonly maxAlignmentDeviationFt: number;
  readonly zeroColumnClashes: boolean;
  readonly columnClashIds: readonly string[];
  readonly zeroShaftOverlaps: boolean;
  readonly shaftOverlapPairs: readonly (readonly [string, string])[];
  readonly allValid: boolean;
}

export interface VerticalTransportSummary {
  readonly totalAssets: number;
  readonly verticalLiftCount: number;
  readonly activeLiftCount: number;
  readonly offlineLiftCount: number;
  readonly transferConveyorCount: number;
  readonly inboundLiftCount: number;
  readonly outboundLiftCount: number;
  readonly serviceLiftCount: number;
  readonly totalFloorOpenings: number;
  readonly worstChannelUtilizationRho: number;
  readonly peakQueueUnits: number;
  readonly isLiftCountFinalized: false;
  readonly nonFinalizedDisclaimer: string;
}

export interface VerticalTransportDemandInputs {
  readonly inboundPalletsPerHr?: number;
  readonly inboundCasesPerHr?: number;
  readonly inboundUnitsPerHr?: number;
  readonly outboundPalletsPerHr?: number;
  readonly outboundCasesPerHr?: number;
  readonly outboundParcelsPerHr?: number;
}

export interface VerticalTransportModel {
  readonly config: VerticalTransportConfig;
  readonly catalog: Readonly<Record<VerticalEquipmentType, VerticalEquipmentCatalogEntry>>;
  readonly assets: readonly VerticalTransportAsset[];
  readonly assetById: ReadonlyMap<string, VerticalTransportAsset>;
  readonly verticalLifts: readonly VerticalTransportAsset[];
  readonly transferConveyors: readonly VerticalTransportAsset[];
  readonly queueChannels: readonly VerticalQueueChannelResult[];
  readonly presetComparisons: readonly VerticalScenarioComparisonRow[];
  readonly summary: VerticalTransportSummary;
  readonly validation: VerticalTransportValidation;
}
