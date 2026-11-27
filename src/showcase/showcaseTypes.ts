import type { PrimaryZoneId } from '../facility/masterFacilityTypes';
import type { FloorLevelId } from '../types/viewport';

export type ShowcaseOverlayMode = 'closed' | 'showcase' | 'presentation';

export type ShowcaseTargetId =
  | 'facility_isometric'
  | 'master_layout_top'
  | 'exploded_floors'
  | 'level_l00'
  | 'level_l01'
  | 'level_l02'
  | 'structural_steel'
  | 'automation_equipment'
  | 'inbound_zone'
  | 'outbound_zone'
  | 'reserve_storage'
  | 'amr_highways'
  | 'equipment_inspection'
  | 'walk_street_view'
  | 'walk_fly_mode'
  | 'open_plan_interior'
  | 'walk_minimap';

export type ShowcaseGalleryCategory =
  | 'All'
  | 'Overview'
  | 'Structure'
  | 'Levels'
  | 'Automation'
  | 'Operations'
  | 'Immersive';

export interface ShowcaseGalleryMetadata {
  readonly id: string;
  readonly targetId: ShowcaseTargetId;
  readonly filename: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: Exclude<ShowcaseGalleryCategory, 'All'>;
  readonly stageTag: string;
  readonly caption: string;
  readonly cameraNote: string;
}

export interface ShowcaseGalleryItem extends ShowcaseGalleryMetadata {
  readonly imageUrl: string;
}

export interface ShowcaseZoneSpecRow {
  readonly zoneId: PrimaryZoneId;
  readonly uniqueId: string;
  readonly name: string;
  readonly lengthXFt: number;
  readonly widthZFt: number;
  readonly clearHeightFt: number;
  readonly footprintSqFt: number;
  readonly grossAreaSqFt: number;
  readonly usableAreaSqFt: number;
  readonly allocatedAreaSqFt: number;
  readonly levelCount: number;
}

export interface ShowcaseFloorSpecRow {
  readonly floorId: FloorLevelId;
  readonly label: string;
  readonly handlingUnit: string;
  readonly elevationFt: number;
  readonly grossAreaSqFt: number;
  readonly racks: number;
  readonly robots: number;
  readonly inductionStations: number;
  readonly outboundStations: number;
  readonly chargers: number;
  readonly maintenanceBays: number;
  readonly navigationNodes: number;
}

export interface ShowcaseLiveSpecs {
  readonly generatedFromLiveModel: true;
  readonly isValidatedOperatingCapacity: false;
  readonly facility: {
    readonly facilityId: string;
    readonly buildingId: string;
    readonly totalLengthFt: number;
    readonly totalWidthFt: number;
    readonly maxRoofElevationFt: number;
    readonly totalFootprintSqFt: number;
    readonly totalGrossAreaSqFt: number;
    readonly totalUsableAreaSqFt: number;
    readonly totalAllocatedAreaSqFt: number;
    readonly zoneCount: number;
    readonly retainedEnclosureCount: number;
    readonly interfaceCount: number;
    readonly openPlanDefault: boolean;
  };
  readonly zones: readonly ShowcaseZoneSpecRow[];
  readonly structure: {
    readonly coreLengthFt: number;
    readonly coreWidthFt: number;
    readonly baySizeFt: string;
    readonly baysPerFloor: number;
    readonly columnsCount: number;
    readonly framingMembersCount: number;
    readonly slabShaftsCount: number;
    readonly coreFloorCount: number;
    readonly zoningCoreGrossSqFt: number;
  };
  readonly floors: readonly ShowcaseFloorSpecRow[];
  readonly automation: {
    readonly totalRacks: number;
    readonly racksMpu: number;
    readonly racksMcu: number;
    readonly racksMsu: number;
    readonly totalRobots: number;
    readonly robotsHeavyPallet: number;
    readonly robotsMobileRack: number;
    readonly totalInductionStations: number;
    readonly totalOutboundStations: number;
    readonly totalChargers: number;
    readonly totalMaintenanceBays: number;
    readonly totalNavigationNodes: number;
    readonly allPilotChecksPassed: boolean;
  };
  readonly operations: {
    readonly inboundDockCount: number;
    readonly inboundPathwayCount: number;
    readonly inboundAssetsCount: number;
    readonly reserveSystemsCount: number;
    readonly reserveTheoreticalPositions: number;
    readonly reserveUsablePositions: number;
    readonly reserveOccupiedPositions: number;
    readonly reserveUsableDensityPer1000SqFt: number;
    readonly outboundDockCount: number;
    readonly outboundFtlDocks: number;
    readonly outboundLtlDocks: number;
    readonly outboundParcelDocks: number;
    readonly outboundExceptionHospitals: number;
    readonly outboundAssetsCount: number;
    readonly verticalLiftCount: number;
    readonly verticalTransferConveyorCount: number;
    readonly verticalFloorOpeningsCount: number;
    readonly walkNodesCount: number;
    readonly walkPersonnelConnectorsCount: number;
    readonly walkCollidersCount: number;
  };
  readonly disclaimers: {
    readonly overall: string;
    readonly reserve: string;
    readonly outbound: string;
    readonly vertical: string;
  };
}

export interface ShowcaseTimelineMilestone {
  readonly stage: string;
  readonly phase: string;
  readonly title: string;
  readonly summary: string;
  readonly docFile: string;
  readonly status: 'Implemented' | 'Planned';
}

export interface ShowcasePresentationSlide {
  readonly id: string;
  readonly slideNumber: number;
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly targetId: ShowcaseTargetId;
  readonly targetLabel: string;
  readonly layout:
    | 'hero'
    | 'metrics'
    | 'gallery'
    | 'architecture'
    | 'operations'
    | 'walk'
    | 'roadmap';
  readonly bullets: readonly string[];
  readonly imageIds: readonly string[];
  readonly demoKey?: 'overview' | 'walk';
}
