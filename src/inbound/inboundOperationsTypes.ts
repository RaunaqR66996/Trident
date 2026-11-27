import type { WorldBoundsFt } from '../facility/masterFacilityTypes';
import type { FloorLevelId } from '../types/viewport';

export type InboundPathwayId =
  | 'PATH_A_L00'
  | 'PATH_B_L01'
  | 'PATH_C_L02'
  | 'EXCEPTION_SUPPORT';

export type InboundAssetCategory =
  | 'receiving_dock'
  | 'trailer_unloading'
  | 'pallet_staging_lane'
  | 'loose_carton_receiving'
  | 'lpn_verification'
  | 'dws_system'
  | 'npi_station'
  | 'qa_inspection'
  | 'damaged_segregation'
  | 'quarantine_discrepancy'
  | 'depalletizer'
  | 'empty_pallet_collector'
  | 'induction_buffer';

export interface VerificationCapabilities {
  readonly barcodeScan: boolean;
  readonly lpnVerify: boolean;
  readonly dwsCubeWeight: boolean;
  readonly lotNumber: boolean;
  readonly serialNumber: boolean;
  readonly countryOfOrigin: boolean;
  readonly expirationDate: boolean;
  readonly qualitySampling: boolean;
}

export interface DockEngineeringSpecs {
  readonly dockNumber: number;
  readonly doorWidthFt: number;
  readonly doorHeightFt: number;
  readonly levelerWidthFt: number;
  readonly levelerLengthFt: number;
  readonly levelerCapacityLbs: number;
  readonly restraintType: string;
}

export interface InboundOperationsConfig {
  readonly dockDoorCount: number;
  readonly dockDoorWidthFt: number;
  readonly dockDoorHeightFt: number;
  readonly dockLevelerWidthFt: number;
  readonly dockLevelerLengthFt: number;
  readonly dockLevelerCapacityLbs: number;

  readonly palletStagingLaneCount: number;
  readonly palletsPerStagingLane: number;
  readonly depalletizerCount: number;

  readonly pathwayAPalletsPerHr: number;
  readonly bufferL00CapacityPallets: number;

  readonly pathwayBCasesPerHr: number;
  readonly bufferL01CapacityCases: number;

  readonly pathwayCUnitsPerHr: number;
  readonly bufferL02CapacityTotes: number;

  readonly mheMainAisleWidthFt: number;
  readonly mheCrossAisleWidthFt: number;
  readonly pedestrianWalkwayWidthFt: number;
  readonly defaultMaintenanceClearanceFt: number;
}

export interface InboundAssetRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly category: InboundAssetCategory;
  readonly categoryLabel: string;
  readonly pathwayId: InboundPathwayId;
  readonly targetCoreFloor: FloorLevelId | null;
  readonly worldBounds: WorldBoundsFt;
  readonly centerWorld: readonly [number, number, number];
  readonly envelopeFt: {
    readonly lengthX: number;
    readonly depthZ: number;
    readonly heightY: number;
  };
  readonly maintenanceClearanceFt: number;
  readonly maintenanceEnvelopeBounds: WorldBoundsFt;
  readonly processingRateValue: number | null;
  readonly processingRateUnit: string | null;
  readonly bufferCapacityValue: number | null;
  readonly bufferCapacityUnit: string | null;
  readonly verification: VerificationCapabilities;
  readonly dockSpecs?: DockEngineeringSpecs;
  readonly connectedToIds: readonly string[];
  readonly engineeringNote: string;
}

export interface InboundPathwaySpec {
  readonly id: Exclude<InboundPathwayId, 'EXCEPTION_SUPPORT'>;
  readonly code: 'A' | 'B' | 'C';
  readonly label: string;
  readonly materialType: string;
  readonly targetFloor: FloorLevelId;
  readonly targetElevationFt: number;
  readonly colorHex: string;
  readonly dockIds: readonly string[];
  readonly stationIds: readonly string[];
  readonly bufferId: string;
  readonly portalWorldXZ: readonly [number, number];
  readonly waypointsWorld: readonly (readonly [number, number, number])[];
  readonly processingRatePerHr: number;
  readonly processingRateUnit: string;
  readonly bufferCapacity: number;
  readonly bufferCapacityUnit: string;
  readonly bufferResidencyMinutes: number;
}

export interface InboundCirculationCorridor {
  readonly id: string;
  readonly label: string;
  readonly trafficType: 'MHE' | 'PEDESTRIAN';
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly widthFt: number;
}

export interface InboundAssumptionEntry {
  readonly code: string;
  readonly parameter: string;
  readonly value: string;
  readonly note: string;
}

export interface InboundOperationsValidation {
  readonly allWithinZ01Bounds: boolean;
  readonly outOfBoundsIds: readonly string[];
  readonly zeroEquipmentOverlaps: boolean;
  readonly overlapPairs: readonly (readonly [string, string])[];
  readonly allIdsUnique: boolean;
  readonly allPathwaysConnectedToCore: boolean;
  readonly circulationClearanceValid: boolean;
  readonly maintenanceAccessValid: boolean;
  readonly allValid: boolean;
}

export interface InboundOperationsSummary {
  readonly totalAssets: number;
  readonly dockCount: number;
  readonly stagingLaneCount: number;
  readonly workstationCount: number;
  readonly depalletizerCount: number;
  readonly exceptionZoneCount: number;
  readonly bufferCount: number;
  readonly equipmentFootprintSqFt: number;
  readonly maintenanceEnvelopeSqFt: number;
  readonly combinedRateLabel: string;
}

export interface InboundOperationsData {
  readonly zoneId: 'TRD-Z01';
  readonly config: InboundOperationsConfig;
  readonly z01Bounds: WorldBoundsFt;
  readonly assets: readonly InboundAssetRecord[];
  readonly assetById: ReadonlyMap<string, InboundAssetRecord>;
  readonly docks: readonly InboundAssetRecord[];
  readonly pathways: readonly InboundPathwaySpec[];
  readonly corridors: readonly InboundCirculationCorridor[];
  readonly summary: InboundOperationsSummary;
  readonly validation: InboundOperationsValidation;
  readonly assumptionsRegister: readonly InboundAssumptionEntry[];
}
