import type { ParamRange } from '../config/buildingConfig';
import type { FloorLevelId } from '../types/viewport';
import type { AmrRackCompatibilityReport, AmrRobotModel, AmrRobotModelKey } from './amrRobotTypes';
import type { CompatibilityCheckItem } from './equipmentTypes';
import type { RackLabelInstanceSpec, StorageRackFamily, StorageRackModel } from './storageRackTypes';

export type OutboundStationKey = 'pallet_outbound' | 'case_picking' | 'each_picking';

export type OutboundSequencePhase =
  | 'static'
  | 'auto_loop'
  | 'rack_arrival'
  | 'product_picking'
  | 'rack_departure';

export type OutboundNavRole = 'approach' | 'queue' | 'presentation' | 'departure';

export type OutboundMaterialRole =
  | 'workstationSteel'
  | 'worktopSlate'
  | 'monitorBezel'
  | 'monitorGlow'
  | 'scannerHousing'
  | 'scannerLaser'
  | 'dockRail'
  | 'conveyorFrame'
  | 'conveyorRoller'
  | 'conveyorBelt'
  | 'wrapperSteel'
  | 'wrapperFilm'
  | 'putWallFrame'
  | 'ptlLightbar'
  | 'toteBlue'
  | 'toteTeal'
  | 'palletWood'
  | 'corrugatedCase'
  | 'stretchWrap'
  | 'safetyYellow'
  | 'barrierMesh'
  | 'operatorFloor'
  | 'exceptionAmber'
  | 'estopRed'
  | 'andonPole';

export interface OutboundPrimitiveSpec {
  readonly shape: 'box' | 'cylinder';
  readonly role: OutboundMaterialRole;
  readonly pos: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly rot?: readonly [number, number, number];
}

export interface OutboundNavNodeSpec {
  readonly id: string;
  readonly code: string;
  readonly role: OutboundNavRole;
  readonly label: string;
  readonly pos: readonly [number, number, number];
  readonly atlasKind: 'travel' | 'storage' | 'intersection';
}

export interface OutboundStationParams {
  readonly stationId: string;
  readonly stationWidthFt: number;
  readonly stationDepthFt: number;
  readonly robotAisleWidthFt: number;
  readonly operatorZoneDepthFt: number;
  readonly barrierSetbackFt: number;
  readonly conveyorLengthFt: number;
  readonly queueCapacity: number;
  readonly putWallCubbies: number;
  readonly throughputPerHr: number;
}

export interface OutboundStationParamLimits {
  readonly stationWidthFt: ParamRange;
  readonly stationDepthFt: ParamRange;
  readonly robotAisleWidthFt: ParamRange;
  readonly operatorZoneDepthFt: ParamRange;
  readonly barrierSetbackFt: ParamRange;
  readonly conveyorLengthFt: ParamRange;
  readonly queueCapacity: ParamRange;
  readonly putWallCubbies: ParamRange;
  readonly throughputPerHr: ParamRange;
}

export interface OutboundStationLodGeometry {
  readonly far: readonly OutboundPrimitiveSpec[];
  readonly medium: readonly OutboundPrimitiveSpec[];
  readonly close: readonly OutboundPrimitiveSpec[];
  readonly labelsClose: readonly RackLabelInstanceSpec[];
  readonly andonTopPos: readonly [number, number, number];
  readonly presentationPos: readonly [number, number, number];
  readonly approachPos: readonly [number, number, number];
  readonly departurePos: readonly [number, number, number];
  readonly wrapperCenterPos: readonly [number, number, number];
  readonly pickTargetPos: readonly [number, number, number];
  readonly conveyorStartPos: readonly [number, number, number];
  readonly conveyorEndPos: readonly [number, number, number];
  readonly ptlPositions: readonly (readonly [number, number, number])[];
}

export interface OutboundStationValidationReport {
  readonly passed: boolean;
  readonly summary: string;
  readonly loadedTurningEnvelopeFt: number;
  readonly aisleTurningMarginFt: number;
  readonly operatorBarrierClearanceFt: number;
  readonly presentationWindowWidthFt: number;
  readonly operatorZoneBounds: { readonly minZ: number; readonly maxZ: number };
  readonly robotSweepBounds: { readonly minZ: number; readonly maxZ: number };
  readonly zonesSeparated: boolean;
  readonly singleLaneVerified: boolean;
  readonly checks: readonly CompatibilityCheckItem[];
}

export interface OutboundStationModel {
  readonly key: OutboundStationKey;
  readonly levelId: FloorLevelId;
  readonly modelCode: string;
  readonly name: string;
  readonly subtitle: string;
  readonly validationStatus: 'PRELIMINARY — PENDING MANUFACTURER & SAFETY VALIDATION';
  readonly pairedRackFamily: StorageRackFamily;
  readonly pairedAmrKey: AmrRobotModelKey;
  readonly pairedRack: StorageRackModel;
  readonly pairedAmr: AmrRobotModel;
  readonly amrRackCompatibility: AmrRackCompatibilityReport;
  readonly params: OutboundStationParams;
  readonly limits: OutboundStationParamLimits;
  readonly stationSubsystems: readonly string[];
  readonly commonComponents: readonly string[];
  readonly navPositions: readonly OutboundNavNodeSpec[];
  readonly queuePitchFt: number;
  readonly robotLaneZ: number;
  readonly geometry: OutboundStationLodGeometry;
  readonly lodCounts: {
    readonly far: number;
    readonly medium: number;
    readonly close: number;
  };
  readonly validation: OutboundStationValidationReport;
}
