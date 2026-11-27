import type { WorldBoundsFt } from '../facility/masterFacilityTypes';
import type { FloorLevelId } from '../types/viewport';

export type OutboundStreamId =
  | 'STREAM_A_PALLET'
  | 'STREAM_B_CASE_LTL'
  | 'STREAM_C_EACH_PARCEL'
  | 'EXCEPTION_HANDLING';

export type ShippingModeId = 'FTL' | 'LTL' | 'PARCEL';

export type ExceptionDiversionType =
  | 'EXC_DAMAGED'
  | 'EXC_QTY_MISMATCH'
  | 'EXC_BARCODE_FAIL'
  | 'EXC_WEIGHT_DISCREPANCY'
  | 'EXC_INCOMPLETE_ORDER';

export type OutboundOperationCategory =
  // Stream A — Full Pallet
  | 'l00_pallet_extraction'
  | 'pallet_id_verification'
  | 'pallet_weight_dim_verification'
  | 'pallet_stretch_wrap'
  | 'pallet_shipping_label'
  | 'ftl_pallet_staging'
  // Stream B — Case & LTL
  | 'l01_case_discharge'
  | 'automated_case_sortation'
  | 'case_order_consolidation'
  | 'robotic_mixed_palletization'
  | 'pallet_pattern_optimization'
  | 'pallet_stability_verification'
  | 'ltl_wrap_and_label'
  | 'ltl_shipment_staging'
  // Stream C — Each & Parcel
  | 'l02_each_discharge'
  | 'each_order_consolidation'
  | 'automated_carton_selection'
  | 'carton_erection'
  | 'protective_packaging'
  | 'parcel_weight_verification'
  | 'carton_sealing'
  | 'parcel_print_apply_label'
  | 'parcel_sortation'
  | 'parcel_shipment_staging'
  // Shared Shipping & Exceptions
  | 'outbound_dock_door'
  | 'carrier_lane'
  | 'shipment_buffer'
  | 'exception_hospital';

export interface OutboundOperationsConfig {
  readonly ftlDockCount: number;
  readonly ltlDockCount: number;
  readonly parcelDockCount: number;
  readonly ftlStagingLanes: number;
  readonly ltlStagingLanes: number;
  readonly parcelCarrierLanes: number;
  readonly streamAPalletsPerHr: number;
  readonly streamBCasesPerHr: number;
  readonly streamCParcelsPerHr: number;
  readonly ftlBufferCapacityPallets: number;
  readonly ltlBufferCapacityPallets: number;
  readonly parcelBufferCapacityCartons: number;
  readonly exceptionDiversionPct: number;
}

export interface OutboundAssetRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly streamId: OutboundStreamId;
  readonly shippingMode: ShippingModeId | null;
  readonly category: OutboundOperationCategory;
  readonly categoryLabel: string;
  readonly sourceCoreFloor: FloorLevelId | null;
  readonly worldBounds: WorldBoundsFt;
  readonly centerWorld: readonly [number, number, number];
  readonly envelopeFt: {
    readonly lengthX: number;
    readonly depthZ: number;
    readonly heightY: number;
  };
  readonly cycleTimeSec: number;
  readonly parallelUnits: number;
  readonly nominalRatePerHr: number;
  readonly effectiveCapacityPerHr: number;
  readonly rateUnit: string;
  readonly bufferCapacityValue: number | null;
  readonly bufferCapacityUnit: string | null;
  readonly bufferResidencyMin: number | null;
  readonly connectedToIds: readonly string[];
  readonly exceptionTriggers: readonly ExceptionDiversionType[];
  readonly traceabilityStageCode: string;
  readonly engineeringNote: string;
}

export interface OutboundStreamSpec {
  readonly id: Exclude<OutboundStreamId, 'EXCEPTION_HANDLING'>;
  readonly code: 'A' | 'B' | 'C';
  readonly label: string;
  readonly shippingMode: ShippingModeId;
  readonly sourceFloor: FloorLevelId;
  readonly sourceElevationFt: number;
  readonly operationIds: readonly string[];
  readonly stagingAssetId: string;
  readonly bufferAssetId: string;
  readonly carrierLaneAssetId: string;
  readonly dockIds: readonly string[];
  readonly waypointsWorld: readonly (readonly [number, number, number])[];
  readonly targetDemandPerHr: number;
  readonly bottleneckOperationId: string;
  readonly bottleneckCapacityPerHr: number;
  readonly rateUnit: string;
  readonly endToEndNominalLeadTimeMin: number;
  readonly colorHex: string;
}

export interface ExceptionDiversionPath {
  readonly type: ExceptionDiversionType;
  readonly code: string;
  readonly label: string;
  readonly triggerRule: string;
  readonly resolutionAction: string;
  readonly sourceAssetIds: readonly string[];
  readonly targetHospitalAssetId: string;
  readonly waypointsWorld: readonly (readonly [number, number, number])[];
  readonly nominalDiversionRatePerHr: number;
  readonly nominalReworkMinutes: number;
  readonly colorHex: string;
}

export interface OutboundShippingAreaSummary {
  readonly mode: ShippingModeId;
  readonly label: string;
  readonly boundsFt: WorldBoundsFt;
  readonly dockIds: readonly string[];
  readonly dockCount: number;
  readonly carrierLaneIds: readonly string[];
  readonly stagingAssetIds: readonly string[];
  readonly bufferAssetIds: readonly string[];
  readonly laneCount: number;
  readonly totalBufferCapacity: number;
  readonly bufferUnit: string;
  readonly nominalDispatchPerHr: number;
  readonly dispatchUnit: string;
  readonly colorHex: string;
}

export interface OutboundTraceabilityCheckpoint {
  readonly stationId: string;
  readonly stageCode: string;
  readonly verificationType: string;
  readonly cumulativeSec: number;
}

export interface OutboundTraceabilityChain {
  readonly streamId: Exclude<OutboundStreamId, 'EXCEPTION_HANDLING'>;
  readonly shippingMode: ShippingModeId;
  readonly sampleOriginZoneId: 'Z02' | 'Z04';
  readonly sampleOriginLocationId: string;
  readonly sampleSourceUnitId: string;
  readonly sampleOrderId: string;
  readonly checkpoints: readonly OutboundTraceabilityCheckpoint[];
  readonly finalHandlingUnitType: string;
  readonly sampleFinalHandlingUnitId: string;
  readonly shipmentBufferId: string;
  readonly carrierLaneId: string;
  readonly dockDoorId: string;
  readonly custodyContinuityVerified: boolean;
}

export interface OutboundCorridorSpec {
  readonly id: string;
  readonly label: string;
  readonly trafficType: 'MHE' | 'PEDESTRIAN';
  readonly boundsFt: WorldBoundsFt;
  readonly widthFt: number;
  readonly lengthFt: number;
}

export interface OutboundValidationResult {
  readonly allIdsUnique: boolean;
  readonly allWithinZ03Bounds: boolean;
  readonly outOfBoundsIds: readonly string[];
  readonly zeroAssetOverlaps: boolean;
  readonly overlapPairs: readonly (readonly [string, string])[];
  readonly allThreeStreamsComplete: boolean;
  readonly allFiveExceptionsRouted: boolean;
  readonly allShippingAreasPresent: boolean;
  readonly allTraceabilityChainsContinuous: boolean;
  readonly allValid: boolean;
}

export interface OutboundOperationsSummary {
  readonly z03GrossAreaSqFt: number;
  readonly totalAssets: number;
  readonly totalDockDoors: number;
  readonly ftlDockCount: number;
  readonly ltlDockCount: number;
  readonly parcelDockCount: number;
  readonly streamABottleneckPalletsPerHr: number;
  readonly streamBBottleneckCasesPerHr: number;
  readonly streamCBottleneckParcelsPerHr: number;
  readonly totalBufferPositions: number;
  readonly exceptionHospitalCount: number;
  readonly isVerifiedOperationalThroughput: false;
  readonly disclaimer: string;
}

export interface OutboundOperationsData {
  readonly zoneId: 'Z03';
  readonly z03Bounds: WorldBoundsFt;
  readonly z03ClearHeightFt: number;
  readonly config: OutboundOperationsConfig;
  readonly assets: readonly OutboundAssetRecord[];
  readonly assetById: ReadonlyMap<string, OutboundAssetRecord>;
  readonly docks: readonly OutboundAssetRecord[];
  readonly streams: readonly OutboundStreamSpec[];
  readonly shippingAreas: readonly OutboundShippingAreaSummary[];
  readonly exceptionPaths: readonly ExceptionDiversionPath[];
  readonly traceabilityChains: readonly OutboundTraceabilityChain[];
  readonly corridors: readonly OutboundCorridorSpec[];
  readonly summary: OutboundOperationsSummary;
  readonly validation: OutboundValidationResult;
}
