import type { ParamRange } from '../config/buildingConfig';
import type { NodeClassification } from '../model/automationField';
import type { FloorLevelId } from '../types/viewport';

export type EquipmentCategory =
  | 'storage_rack'
  | 'mobile_robot'
  | 'workstation'
  | 'charging_station';

export type EquipmentTypeId =
  | 'mpu_pallet_rack'
  | 'mcu_case_rack'
  | 'msu_each_rack'
  | 'heavy_pallet_robot'
  | 'rack_transport_robot'
  | 'induction_workstation'
  | 'outbound_picking_workstation'
  | 'automatic_charging_station';

export type DockingInterfaceKind =
  | 'under_chassis_lift_bay'
  | 'top_rotary_lift_plate'
  | 'rear_charge_contacts'
  | 'front_spring_brush_contacts'
  | 'front_pallet_access'
  | 'dual_face_case_pick'
  | 'four_face_bin_pick'
  | 'dual_rack_presentation_bays'
  | 'inbound_conveyor_infeed'
  | 'rack_pick_window'
  | 'put_wall_tote_rack'
  | 'outbound_takeaway_belt'
  | 'bottom_camera_barcode_reader'
  | 'floor_alignment_guide_rails';

export interface DockingInterfaceSpec {
  readonly id: string;
  readonly kind: DockingInterfaceKind;
  readonly label: string;
  /** Local center position [xFt, yFt, zFt] relative to equipment origin at floor center. */
  readonly localOffsetFt: readonly [number, number, number];
  /** Outward approach/mating unit vector [dx, dy, dz]. */
  readonly direction: readonly [number, number, number];
  /** Approach / docking zone bounding size [widthXFt, heightYFt, depthZFt]. */
  readonly clearanceBoxFt: readonly [number, number, number];
}

export interface EquipmentDimensions {
  readonly widthFt: number;
  readonly depthFt: number;
  readonly heightFt: number;
}

export interface DimensionLimits {
  readonly widthFt: ParamRange;
  readonly depthFt: ParamRange;
  readonly heightFt: ParamRange;
}

export type EquipmentPrimitiveRole =
  | 'primaryMetal'
  | 'accentTrim'
  | 'safetyYellow'
  | 'darkChassis'
  | 'deckSurface'
  | 'sensorGlass'
  | 'copperContact';

export type EquipmentPrimitiveShape = 'box' | 'cylinder';

export interface EquipmentPrimitiveSpec {
  readonly shape: EquipmentPrimitiveShape;
  readonly role: EquipmentPrimitiveRole;
  readonly pos: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly rot?: readonly [number, number, number];
}

export interface EquipmentLodProfile {
  readonly far: readonly EquipmentPrimitiveSpec[];
  readonly medium: readonly EquipmentPrimitiveSpec[];
  readonly close: readonly EquipmentPrimitiveSpec[];
}

export interface UnderRideTunnelSpec {
  readonly clearWidthFt: number;
  readonly clearDepthFt: number;
  readonly clearHeightFt: number;
}

export interface RobotLiftSpec {
  readonly platenDiameterFt: number;
  readonly retractedHeightFt: number;
  readonly maxLiftStrokeFt: number;
}

export interface EquipmentPrototypeDefinition {
  readonly id: EquipmentTypeId;
  readonly modelId: string;
  readonly name: string;
  readonly shortCode: string;
  readonly category: EquipmentCategory;
  readonly description: string;
  readonly validationStatus: 'PRELIMINARY — PENDING MANUFACTURER VALIDATION';
  readonly dimensions: EquipmentDimensions;
  readonly dimensionLimits: DimensionLimits;
  readonly emptyWeightLbs: number;
  readonly maxPayloadLbs: number;
  readonly grossMaxWeightLbs: number;
  readonly operatingFootprintFt: {
    readonly widthFt: number;
    readonly depthFt: number;
    readonly areaSqFt: number;
  };
  readonly turningClearanceDiameterFt: number;
  readonly dockingInterfaces: readonly DockingInterfaceSpec[];
  readonly compatibleNodeTypes: readonly NodeClassification[];
  readonly compatibleLevels: readonly FloorLevelId[];
  readonly underRideTunnel?: UnderRideTunnelSpec;
  readonly robotLift?: RobotLiftSpec;
  readonly lodProfile: EquipmentLodProfile;
  readonly lodPrimitiveCounts: {
    readonly far: number;
    readonly medium: number;
    readonly close: number;
  };
}

export type EquipmentLodPreviewMode = 'auto' | 'far' | 'medium' | 'close';

export interface CompatibilityCheckItem {
  readonly code: string;
  readonly label: string;
  readonly passed: boolean;
  readonly actual: string;
  readonly required: string;
}

export interface RobotRackCompatibilityReport {
  readonly robotId: EquipmentTypeId;
  readonly rackId: EquipmentTypeId;
  readonly compatible: boolean;
  readonly summary: string;
  readonly sharedLevels: readonly FloorLevelId[];
  readonly loadedTurningDiameterFt: number;
  readonly loadedHeightFt: number;
  readonly payloadMarginLbs: number;
  readonly checks: readonly CompatibilityCheckItem[];
}

export interface EquipmentPlacementCheck {
  readonly compatible: boolean;
  readonly reasons: readonly string[];
}
