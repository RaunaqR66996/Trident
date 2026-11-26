import type { ParamRange } from '../config/buildingConfig';
import type { FloorLevelId, SectionId } from '../types/viewport';
import type { AmrRobotModelKey } from './amrRobotTypes';
import type { FloorNavigationClearanceEnvelope } from './navigationClearanceModel';
import type { StorageRackFamily } from './storageRackTypes';

export type DeploymentScope = 'full_facility' | 'pilot_only';

export type OperationalZoneRole =
  | 'storage_rack_field'
  | 'induction_zone'
  | 'outbound_zone'
  | 'charging_zone'
  | 'maintenance_zone'
  | 'vertical_transfer_support';

export interface FloorDeploymentParams {
  readonly rackUtilizationPct: number;
  readonly robotCount: number;
  readonly inductionStationCount: number;
  readonly outboundStationCount: number;
  readonly chargerCount: number;
  readonly maintenanceBayCount: number;
}

export interface FacilityDeploymentConfig {
  readonly scope: DeploymentScope;
  readonly showLoadedRacks: boolean;
  readonly pilotModuleId: string;
  readonly floors: Readonly<Record<FloorLevelId, FloorDeploymentParams>>;
}

export interface FloorDeploymentParamLimits {
  readonly rackUtilizationPct: ParamRange;
  readonly robotCount: ParamRange;
  readonly inductionStationCount: ParamRange;
  readonly outboundStationCount: ParamRange;
  readonly chargerCount: ParamRange;
  readonly maintenanceBayCount: ParamRange;
}

export interface DeployedRackInstance {
  readonly id: string;
  readonly floorId: FloorLevelId;
  readonly moduleId: string;
  readonly sectionId: SectionId;
  readonly family: StorageRackFamily;
  readonly nodeId: string;
  readonly worldX: number;
  readonly worldZ: number;
  readonly widthFt: number;
  readonly depthFt: number;
  readonly heightFt: number;
}

export interface DeployedRobotInstance {
  readonly id: string;
  readonly floorId: FloorLevelId;
  readonly moduleId: string;
  readonly sectionId: SectionId;
  readonly amrKey: AmrRobotModelKey;
  readonly nodeId: string;
  readonly worldX: number;
  readonly worldZ: number;
  readonly rotY: number;
}

export interface DeployedStationPlacement {
  readonly id: string;
  readonly floorId: FloorLevelId;
  readonly moduleId: string;
  readonly sectionId: SectionId;
  readonly kind: 'induction' | 'outbound' | 'charging' | 'maintenance';
  readonly subKey: string;
  readonly label: string;
  readonly worldX: number;
  readonly worldZ: number;
  readonly rotY: number;
  readonly widthFt: number;
  readonly depthFt: number;
  readonly footprintSqFt: number;
}

export interface ModuleZoneAllocation {
  readonly floorId: FloorLevelId;
  readonly moduleId: string;
  readonly sectionId: SectionId;
  readonly role: OperationalZoneRole;
  readonly hasShaft: boolean;
  readonly baselineStorageNodes: number;
  readonly allocatedEquipmentNodes: number;
  readonly availableRackPositions: number;
  readonly placedRacks: number;
  readonly placedRobots: number;
  readonly stations: readonly DeployedStationPlacement[];
}

export interface PilotValidationCheck {
  readonly code: string;
  readonly label: string;
  readonly passed: boolean;
  readonly actual: string;
  readonly required: string;
}

export type TurningZoneCategory =
  | 'highway_intersection'
  | 'workstation_approach'
  | 'transfer_handover';

export interface DeployedTurningZone {
  readonly id: string;
  readonly floorId: FloorLevelId;
  readonly moduleId: string;
  readonly category: TurningZoneCategory;
  readonly worldX: number;
  readonly worldZ: number;
  readonly requiredClearRadiusFt: number;
  readonly requiredDiameterFt: number;
  readonly excludedStorageCount: number;
}

export interface FloorAreaBreakdown {
  readonly grossFloorSqFt: number;
  readonly supportStationsSqFt: number;
  readonly excludedByStationsSqFt: number;
  readonly excludedByTurningZonesSqFt: number;
  readonly excludedByShaftHandoverSqFt: number;
  readonly remainingUsableStorageSqFt: number;
  readonly occupiedStorageCellSqFt: number;
  readonly reserveStorageCellSqFt: number;
  /** Physical steel rack projection (strictly a subset of occupiedStorageCellSqFt). */
  readonly rackSteelFootprintSqFt: number;
  /** Residual single-lane aisles, highways, pillars, shafts & wall setbacks outside usable storage. */
  readonly highwaysAislesAndStructureSqFt: number;
}

export interface CapacityTierClassification {
  readonly planningTargetBaselineSlots: number;
  readonly planningTargetFillRacks: number;
  readonly modeledPostClearanceAvailableSlots: number;
  readonly modeledPostClearancePlacedRacks: number;
  readonly simulatedCapacityStatus: 'PENDING_STAGE_05_SIMULATION';
  readonly simulatedCapacity: null;
  readonly independentlyValidatedStatus: 'PENDING_INDEPENDENT_AUDIT_AND_OEM_SIGN_OFF';
  readonly independentlyValidatedCapacity: null;
  readonly capacityReductionFromClearancesPct: number;
}

export interface FloorDeploymentData {
  readonly floorId: FloorLevelId;
  readonly elevationFt: number;
  readonly rackFamily: StorageRackFamily;
  readonly amrKey: AmrRobotModelKey;
  readonly navigationEnvelope: FloorNavigationClearanceEnvelope;
  readonly turningZones: readonly DeployedTurningZone[];
  readonly zoneAllocations: readonly ModuleZoneAllocation[];
  readonly racks: readonly DeployedRackInstance[];
  readonly robots: readonly DeployedRobotInstance[];
  readonly stations: readonly DeployedStationPlacement[];
  readonly baselineStorageNodes: number;
  readonly excludedByStationsNodes: number;
  readonly excludedByTurningZonesNodes: number;
  readonly excludedByShaftHandoverNodes: number;
  readonly excludedByMaintenanceAccessNodes: number;
  readonly availableRackPositions: number;
  readonly placedRackCount: number;
  readonly placedRobotCount: number;
  readonly inductionCount: number;
  readonly outboundCount: number;
  readonly chargerCount: number;
  readonly maintenanceBayCount: number;
  readonly supportStationsFootprintSqFt: number;
  readonly equipmentFootprintSqFt: number;
  readonly remainingUsableStorageSqFt: number;
  readonly areaBreakdown: FloorAreaBreakdown;
  readonly capacityTiers: CapacityTierClassification;
  readonly pilotChecks: readonly PilotValidationCheck[];
  readonly pilotPassed: boolean;
}

export interface FacilityDeploymentSummary {
  readonly racksByType: {
    readonly mpu: number;
    readonly mcu: number;
    readonly msu: number;
    readonly total: number;
  };
  readonly robotsByType: {
    readonly heavy_pallet_amr: number;
    readonly mobile_rack_amr: number;
    readonly total: number;
  };
  readonly inductionByFloor: Readonly<Record<FloorLevelId, number>>;
  readonly outboundByFloor: Readonly<Record<FloorLevelId, number>>;
  readonly totalInductionStations: number;
  readonly totalOutboundStations: number;
  readonly totalChargers: number;
  readonly totalMaintenanceBays: number;
  readonly totalBaselineStorageNodes: number;
  readonly totalExcludedByStationsNodes: number;
  readonly totalExcludedByTurningZonesNodes: number;
  readonly totalExcludedByShaftHandoverNodes: number;
  readonly totalTurningZones: number;
  readonly totalAvailableRackPositions: number;
  readonly totalSupportStationsFootprintSqFt: number;
  readonly totalEquipmentFootprintSqFt: number;
  readonly totalRemainingUsableStorageSqFt: number;
  readonly totalRackSteelFootprintSqFt: number;
  readonly totalGrossAreaSqFt: number;
  readonly capacityTiers: CapacityTierClassification;
  readonly computeMs: number;
  readonly allPilotChecksPassed: boolean;
  readonly pilotValidationSummary: string;
}

export interface FacilityDeploymentData {
  readonly config: FacilityDeploymentConfig;
  readonly floors: Readonly<Record<FloorLevelId, FloorDeploymentData>>;
  readonly summary: FacilityDeploymentSummary;
}
