import type { FloorLevelId } from '../types/viewport';

/** Five primary macro distribution-center zones in Stage 05.2.1. */
export type PrimaryZoneId = 'Z01' | 'Z02' | 'Z03' | 'Z04' | 'Z05';

export type MacroZoneSelection = 'ALL_FACILITY' | PrimaryZoneId;

export type FitScopeMode = 'facility' | 'section';

/** World-space axis-aligned bounding box in feet (centered on Z02 core origin). */
export interface WorldBoundsFt {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Plan-space rectangle measured from overall Facility NW exterior origin (0..L, 0..W). */
export interface FacilityPlanRectFt {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

/**
 * Unified Project TRIDENT engineering coordinate system.
 * World origin (0, 0, 0) remains locked at the center of the Z02 Automation Core
 * at Ground Datum EL. +0.0 ft so all existing structural columns, grids, rack slots,
 * and navigation nodes retain exact immutable coordinates.
 */
export interface MasterFacilityCoordinateSystem {
  readonly units: 'ft';
  readonly worldOriginDescription: string;
  readonly coreOriginWorldFt: readonly [number, number, number];
  readonly facilityPlanOriginWorldFt: readonly [number, number, number];
  readonly totalLengthFt: number;
  readonly totalWidthFt: number;
  readonly maxRoofElevationFt: number;
  readonly cardinalAxes: {
    readonly north: '-Z';
    readonly south: '+Z';
    readonly east: '+X';
    readonly west: '-X';
    readonly vertical: '+Y';
  };
}

/**
 * Preliminary architectural envelope & sizing assumptions (all conceptual;
 * stored as configurable parameters rather than invented final PE specs).
 */
export interface MasterFacilityAssumptionsConfig {
  readonly northInboundDepthFt: number;
  readonly southOutboundDepthFt: number;
  readonly westReserveWidthFt: number;
  readonly eastAdminWidthFt: number;

  readonly inboundClearHeightFt: number;
  readonly outboundClearHeightFt: number;
  readonly reserveClearHeightFt: number;
  readonly adminLevel1ClearHeightFt: number;
  readonly adminLevel2ClearHeightFt: number;
  readonly wingRoofStructureDepthFt: number;

  readonly exteriorWallThicknessFt: number;
  readonly interiorWallThicknessFt: number;
  readonly foundationDepthFt: number;
  readonly slabThicknessFt: number;
  readonly foundationOverhangFt: number;
  readonly sitePaddingFt: number;

  readonly inboundUsableRatio: number;
  readonly inboundAllocatedRatio: number;
  readonly outboundUsableRatio: number;
  readonly outboundAllocatedRatio: number;
  readonly reserveUsableRatio: number;
  readonly reserveAllocatedRatio: number;
  readonly adminUsableRatio: number;
  readonly adminAllocatedRatio: number;
}

export interface ZoneFloorHierarchyDef {
  readonly id: string;
  readonly floorCode: string;
  readonly elevationFt: number;
  readonly clearHeightFt: number;
  readonly grossAreaSqFt: number;
}

export interface ZoneSectionHierarchyDef {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly worldBounds: WorldBoundsFt;
}

export interface ZoneOperationalAreaDef {
  readonly id: string;
  readonly floorId: string;
  readonly code: string;
  readonly label: string;
  readonly worldBounds: WorldBoundsFt;
  readonly areaSqFt: number;
}

/** Independent per-zone and facility area accounting metrics. */
export interface ZoneAreaMetrics {
  readonly footprintSqFt: number;
  readonly levelCount: number;
  readonly grossAreaSqFt: number;
  readonly usableAreaSqFt: number;
  readonly allocatedAreaSqFt: number;
  readonly unallocatedUsableSqFt: number;
  readonly structuralDeductionSqFt: number;
}

export interface PrimaryZoneDefinition {
  readonly zoneId: PrimaryZoneId;
  readonly uniqueId: string;
  readonly buildingId: string;
  readonly shortCode: PrimaryZoneId;
  readonly name: string;
  readonly roleSummary: string;
  readonly isAutomationCore: boolean;
  readonly colorHex: string;
  readonly accentHex: string;
  readonly worldBounds: WorldBoundsFt;
  readonly planRect: FacilityPlanRectFt;
  readonly lengthXFt: number;
  readonly widthZFt: number;
  readonly clearHeightFt: number;
  readonly roofTopElevationFt: number;
  readonly areaMetrics: ZoneAreaMetrics;
  readonly floors: readonly ZoneFloorHierarchyDef[];
  readonly sections: readonly ZoneSectionHierarchyDef[];
  readonly operationalAreas: readonly ZoneOperationalAreaDef[];
}

export type RetainedEnclosureKind =
  | 'fire_rated_mep'
  | 'enclosed_office'
  | 'glazed_control_tower';

export interface RetainedEnclosureDef {
  readonly id: string;
  readonly zoneId: PrimaryZoneId;
  readonly floorId: FloorLevelId;
  readonly kind: RetainedEnclosureKind;
  readonly label: string;
  readonly fireRatedHours: number | null;
  readonly worldBounds: WorldBoundsFt;
  readonly doorOpening: {
    readonly wall: 'north' | 'south' | 'east' | 'west';
    readonly centerAlongFt: number;
    readonly widthFt: number;
    readonly heightFt: number;
  };
  readonly hasGlazedOverlook?: boolean;
}

export interface StructuralInterfaceDef {
  readonly id: string;
  readonly fromZoneId: PrimaryZoneId;
  readonly toZoneId: PrimaryZoneId;
  readonly orientation: 'east_west' | 'north_south';
  readonly label: string;
  readonly startWorld: readonly [number, number];
  readonly endWorld: readonly [number, number];
  readonly wallHeightFt: number;
  readonly wallThicknessFt: number;
  readonly portalCount: number;
  readonly portalWidthFt: number;
  readonly portalHeightFt: number;
  readonly openPlanByDefault: boolean;
  readonly demarcationStyle: 'painted_floor_and_guarding' | 'open_concourse_boundary';
  readonly structuralNote: string;
}

export interface FacilityAssumptionEntry {
  readonly code: string;
  readonly category: 'Dimensions' | 'Heights & Envelope' | 'Area Accounting' | 'Structural Interface';
  readonly parameter: string;
  readonly assumptionValue: string;
  readonly source: string;
  readonly status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION';
  readonly certificationClaimed: false;
}

export interface MasterFacilityValidation {
  readonly zeroOverlaps: boolean;
  readonly overlapPairs: readonly (readonly [PrimaryZoneId, PrimaryZoneId])[];
  readonly allIdsUnique: boolean;
  readonly duplicateIds: readonly string[];
  readonly footprintExact: boolean;
  readonly areaHierarchyValid: boolean;
  readonly corePreservedAtOrigin: boolean;
  readonly allValid: boolean;
}

export interface MasterFacilityInventory {
  readonly facilityId: string;
  readonly buildingId: string;
  readonly primaryZoneCount: number;
  readonly totalFloorRecords: number;
  readonly totalSectionRecords: number;
  readonly totalOperationalAreaRecords: number;
  readonly totalInterfaceWalls: number;
  readonly retainedEnclosureCount: number;
  readonly totalUniqueIdentifiers: number;
  readonly coreColumnsCount: number;
  readonly coreBaysPerFloor: number;
  readonly coreNavigationNodes: number;
  readonly zonedCoreRackSlots: number;
}

export interface MasterFacilityData {
  readonly facilityId: string;
  readonly facilityName: string;
  readonly buildingId: string;
  readonly stage: string;
  readonly coordinateSystem: MasterFacilityCoordinateSystem;
  readonly assumptions: MasterFacilityAssumptionsConfig;
  readonly bounds: WorldBoundsFt;
  readonly foundationBounds: WorldBoundsFt;
  readonly siteBounds: WorldBoundsFt;
  readonly zones: readonly PrimaryZoneDefinition[];
  readonly zoneById: Readonly<Record<PrimaryZoneId, PrimaryZoneDefinition>>;
  readonly interfaces: readonly StructuralInterfaceDef[];
  readonly retainedEnclosures: readonly RetainedEnclosureDef[];
  readonly totals: ZoneAreaMetrics;
  readonly validation: MasterFacilityValidation;
  readonly inventory: MasterFacilityInventory;
  readonly assumptionRegister: readonly FacilityAssumptionEntry[];
}

export type ZoneVisibilityMap = Readonly<Record<PrimaryZoneId, boolean>>;

export type CoreFloorId = FloorLevelId;
