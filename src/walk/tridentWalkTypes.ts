import type { PrimaryZoneId, WorldBoundsFt } from '../facility/masterFacilityTypes';
import type { FloorLevelId, ProjectionMode, SectionId, ViewPreset } from '../types/viewport';

export type WalkNavigationMode =
  | 'engineering'
  | 'street_view'
  | 'walk'
  | 'fly'
  | 'robot_pov'
  | 'guided_tour';

export type WalkAccessibilityClass =
  | 'pedestrian_open'
  | 'pedestrian_walkway'
  | 'amr_highway'
  | 'mhe_restricted'
  | 'exterior_yard'
  | 'vertical_personnel'
  | 'control_tower';

export type WalkVisualPresetId = 'engineering' | 'balanced' | 'presentation';

export type WalkFloorVisibilityMode =
  | 'full_facility'
  | 'current_floor_only'
  | 'transparent_upper'
  | 'structural_view'
  | 'cutaway_view';

export type WalkLightingMode = 'daylight' | 'industrial_artificial';

export interface WalkNode {
  readonly id: string;
  readonly label: string;
  readonly worldPos: readonly [number, number, number];
  readonly floorId: FloorLevelId;
  readonly zoneId: PrimaryZoneId | 'EXTERIOR';
  readonly sectionId: SectionId | null;
  readonly moduleId: string | null;
  readonly accessibility: WalkAccessibilityClass;
  readonly connectedNodeIds: readonly string[];
  readonly defaultYawRad: number;
  readonly areaTag: string;
}

export interface WalkVerticalConnector {
  readonly id: string;
  readonly name: string;
  readonly connectorType: 'personnel_stair' | 'personnel_elevator';
  readonly isMaterialOnlyLift: false;
  readonly servedFloors: readonly FloorLevelId[];
  readonly worldX: number;
  readonly worldZ: number;
  readonly widthFt: number;
  readonly depthFt: number;
  readonly nodeIdsByFloor: Readonly<Partial<Record<FloorLevelId, string>>>;
}

export interface WalkNavigationGraph {
  readonly nodes: readonly WalkNode[];
  readonly nodeById: ReadonlyMap<string, WalkNode>;
  readonly connectors: readonly WalkVerticalConnector[];
  readonly nodesByFloor: Readonly<Record<FloorLevelId, readonly WalkNode[]>>;
}

export interface WalkRouteResult {
  readonly reachable: boolean;
  readonly unreachableReason: string | null;
  readonly nodeIds: readonly string[];
  readonly waypointsWorld: readonly (readonly [number, number, number])[];
  readonly totalDistanceFt: number;
  readonly floorTransitions: readonly string[];
}

export interface WalkColliderBox {
  readonly id: string;
  readonly label: string;
  readonly floorId: FloorLevelId;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly minY: number;
  readonly maxY: number;
  readonly category:
    | 'column'
    | 'rack'
    | 'station'
    | 'reserve'
    | 'inbound'
    | 'outbound'
    | 'wall'
    | 'shaft'
    | 'enclosure';
}

export interface WalkSpatialCollisionGrid {
  readonly cellSizeFt: number;
  readonly floorElevations: Readonly<Record<FloorLevelId, number>>;
  readonly facilityBounds: WorldBoundsFt;
  readonly cellsByFloor: Readonly<Record<FloorLevelId, Map<string, WalkColliderBox[]>>>;
  readonly collidersByFloorCount: Readonly<Record<FloorLevelId, number>>;
  readonly totalColliders: number;
}

export type WalkSearchCategory =
  | 'rack'
  | 'storage_location'
  | 'equipment'
  | 'amr'
  | 'induction_station'
  | 'picking_station'
  | 'dock_door'
  | 'floor_section'
  | 'structural_bay'
  | 'office_room'
  | 'charging_station'
  | 'maintenance_bay';

export type WalkInspectTargetKind =
  | 'column'
  | 'module'
  | 'inbound_asset'
  | 'reserve_block'
  | 'outbound_asset'
  | 'vertical_asset'
  | 'deployed_station'
  | 'deployed_rack'
  | 'deployed_robot'
  | 'office';

export interface WalkSearchItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: WalkSearchCategory;
  readonly floorId: FloorLevelId;
  readonly zoneId: PrimaryZoneId | 'EXTERIOR';
  readonly sectionId: SectionId | null;
  readonly moduleId: string | null;
  readonly worldPos: readonly [number, number, number];
  readonly nearestWalkNodeId: string | null;
  readonly reachablePedestrian: boolean;
  readonly unreachableReason: string | null;
  readonly inspectKind: WalkInspectTargetKind;
  readonly inspectId: string;
  readonly manufacturer: string | null;
  readonly modelCode: string | null;
  readonly dimensionsLabel: string;
  readonly capacityLabel: string;
  readonly specsSummary: string;
}

export type WalkGuidedTourId =
  | 'executive_overview'
  | 'inbound_receiving'
  | 'pallet_fulfillment'
  | 'case_fulfillment'
  | 'each_fulfillment'
  | 'mixed_sku_palletization'
  | 'packaging_dispatch'
  | 'amr_transportation'
  | 'charging_maintenance'
  | string;

export interface WalkTourWaypoint {
  readonly id: string;
  readonly title: string;
  readonly caption: string;
  readonly worldPos: readonly [number, number, number];
  readonly floorId: FloorLevelId;
  readonly nodeId: string | null;
  readonly yawRad: number;
  readonly pitchRad: number;
  readonly dwellSec: number;
  readonly highlightSearchId: string | null;
}

export interface WalkTourDefinition {
  readonly id: WalkGuidedTourId;
  readonly title: string;
  readonly description: string;
  readonly isCustom: boolean;
  readonly recommendedMode: 'guided_tour' | 'robot_pov';
  readonly estimatedDurationSec: number;
  readonly waypoints: readonly WalkTourWaypoint[];
}

export interface WalkCameraPose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yawRad: number;
  readonly pitchRad: number;
  readonly fovDeg: number;
  readonly floorId: FloorLevelId;
  readonly activeNodeId: string | null;
  readonly zoneId: PrimaryZoneId | 'EXTERIOR';
  readonly sectionId: SectionId | null;
  readonly moduleId: string | null;
  readonly locationLabel: string;
}

export interface WalkSettingsState {
  readonly eyeHeightFt: number;
  readonly fovDeg: number;
  readonly visualPreset: WalkVisualPresetId;
  readonly lightingMode: WalkLightingMode;
  readonly floorVisibilityMode: WalkFloorVisibilityMode;
  readonly adaptiveQuality: boolean;
  readonly floorSpecificRendering: boolean;
  readonly showStreetArrows: boolean;
  readonly showRouteRibbon: boolean;
}

export interface WalkSavedEngineeringSnapshot {
  readonly viewPreset: ViewPreset;
  readonly projectionMode: ProjectionMode;
  readonly camPos: readonly [number, number, number];
  readonly camTarget: readonly [number, number, number];
  readonly camZoom: number;
  readonly camFov: number;
}
