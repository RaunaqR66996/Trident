import type { FloorLevelId } from '../types/viewport';

/** All 19 master facility zone types (16 multi-floor + 3 ground-floor dock/truck types). */
export type FacilityZoneType =
  | 'automated_rack_storage'
  | 'induction_stations'
  | 'outbound_picking_stations'
  | 'packing_consolidation'
  | 'internal_robot_highways'
  | 'external_robot_highways'
  | 'inbound_staging'
  | 'outbound_staging'
  | 'bulk_reserve_storage'
  | 'vertical_transportation'
  | 'charging_infrastructure'
  | 'maintenance_recovery'
  | 'inventory_exception'
  | 'office_employee_facilities'
  | 'pedestrian_circulation'
  | 'building_services'
  | 'inbound_dock_doors'
  | 'outbound_dock_doors'
  | 'truck_loading_unloading';

export type AreaScheduleBucket =
  | FacilityZoneType
  | 'structural_columns_reserved'
  | 'unallocated_space';

export interface FacilityZoneTypeMetadata {
  readonly id: FacilityZoneType;
  readonly label: string;
  readonly shortCode: string;
  readonly category:
    | 'automation_storage'
    | 'automation_stations'
    | 'robot_circulation'
    | 'staging_and_bulk'
    | 'support_and_vrc'
    | 'non_automation'
    | 'ground_dock_truck';
  readonly fillColor: string;
  readonly strokeColor: string;
  readonly groundFloorOnly: boolean;
  readonly isRobotZone: boolean;
  readonly isPedestrianOrVehicleZone: boolean;
  readonly allowsAutomatedRacks: boolean;
  readonly description: string;
}

/** Plan-space rectangle in feet (X: 0..1000 West->East, Y: 0..500 North->South). */
export interface ZoneRectPlanFt {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface FacilityZoneDefinition {
  readonly id: string;
  readonly floorId: FloorLevelId;
  readonly name: string;
  readonly zoneType: FacilityZoneType;
  readonly rect: ZoneRectPlanFt;
  readonly bayIds: readonly string[];
}

export interface FloorZoningPlan {
  readonly floorId: FloorLevelId;
  readonly zones: readonly FacilityZoneDefinition[];
}

export interface MasterFacilityZoningConfig {
  readonly version: string;
  readonly name: string;
  readonly floors: Readonly<Record<FloorLevelId, FloorZoningPlan>>;
}

export interface SavedZoningPreset {
  readonly id: string;
  readonly name: string;
  readonly savedAtIso: string;
  readonly config: MasterFacilityZoningConfig;
}

export interface ZoneNodeImpact {
  readonly zoneId: string;
  readonly floorId: FloorLevelId;
  readonly name: string;
  readonly zoneType: FacilityZoneType;
  readonly grossAreaSqFt: number;
  readonly netCellAreaSqFt: number;
  readonly structuralColumnDeductionSqFt: number;
  readonly totalAffectedNodes: number;
  readonly storageNodes: number;
  readonly bufferNodes: number;
  readonly highwayNodes: number;
  readonly travelNodes: number;
  readonly restrictedNodes: number;
  readonly recalculatedRackPositions: number;
}

export interface AreaScheduleRow {
  readonly key: AreaScheduleBucket;
  readonly label: string;
  readonly shortCode: string;
  readonly zoneCount: number;
  readonly grossAreaSqFt: number;
  readonly scheduleAreaSqFt: number;
  readonly pctOfFloor: number;
  readonly color: string;
  readonly isAllocated: boolean;
}

export interface FloorZoningValidation {
  readonly zeroOverlaps: boolean;
  readonly overlapPairs: readonly (readonly [string, string])[];
  readonly areaExact500k: boolean;
  readonly groundOnlyTypesValid: boolean;
  readonly robotHighwayContinuous: boolean;
  readonly disconnectedRobotZones: readonly string[];
  readonly pedestrianRobotSeparated: boolean;
  readonly separationViolations: readonly string[];
  readonly allValid: boolean;
}

export interface FloorZoningAnalysis {
  readonly floorId: FloorLevelId;
  readonly grossFloorSqFt: number;
  readonly allocatedZoneAreaSqFt: number;
  readonly structuralReservedSqFt: number;
  readonly unallocatedAreaSqFt: number;
  readonly totalScheduleAreaSqFt: number;
  readonly storageZoneGrossSqFt: number;
  readonly recalculatedAvailableRackPositions: number;
  readonly baselineStorageNodes: number;
  readonly scheduleRows: readonly AreaScheduleRow[];
  readonly zoneImpacts: readonly ZoneNodeImpact[];
  readonly zoneImpactById: ReadonlyMap<string, ZoneNodeImpact>;
  readonly validation: FloorZoningValidation;
}

export interface MasterZoningAnalysis {
  readonly floors: Readonly<Record<FloorLevelId, FloorZoningAnalysis>>;
  readonly totalGrossAreaSqFt: number;
  readonly totalAllocatedSqFt: number;
  readonly totalUnallocatedSqFt: number;
  readonly totalAvailableRackPositions: number;
  readonly allFloorsValid: boolean;
}

export interface ZoningMutationResult {
  readonly ok: boolean;
  readonly config: MasterFacilityZoningConfig;
  readonly error?: string;
  readonly createdOrUpdatedZoneId?: string;
}
