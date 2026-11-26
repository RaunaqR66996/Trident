import type { ParamRange } from '../config/buildingConfig';
import type { FloorLevelId } from '../types/viewport';
import type { AmrRackCompatibilityReport, AmrRobotModel, AmrRobotModelKey } from './amrRobotTypes';
import type { CompatibilityCheckItem } from './equipmentTypes';
import type { RackLabelInstanceSpec, StorageRackFamily, StorageRackModel } from './storageRackTypes';

export type InductionStationKey = 'pallet_induction' | 'case_induction' | 'each_induction';

export type InductionSequencePhase =
  | 'static'
  | 'auto_loop'
  | 'product_arrives'
  | 'rack_presented'
  | 'product_loaded'
  | 'rack_departs';

export type InductionNavRole =
  | 'approach'
  | 'queue'
  | 'presentation'
  | 'departure'
  | 'empty_buffer'
  | 'loaded_buffer';

export type InductionMaterialRole =
  | 'workstationSteel'
  | 'worktopSlate'
  | 'touchscreenBezel'
  | 'touchscreenGlow'
  | 'scannerHousing'
  | 'scannerLaser'
  | 'dockRail'
  | 'conveyorFrame'
  | 'conveyorRoller'
  | 'scaleSteel'
  | 'gantryAluminum'
  | 'safetyYellow'
  | 'barrierMesh'
  | 'operatorFloor'
  | 'estopRed'
  | 'andonPole'
  | 'palletWood'
  | 'corrugatedCase'
  | 'toteBlue'
  | 'stretchWrap';

export interface InductionPrimitiveSpec {
  readonly shape: 'box' | 'cylinder';
  readonly role: InductionMaterialRole;
  readonly pos: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly rot?: readonly [number, number, number];
}

export interface InductionNavNodeSpec {
  readonly id: string;
  readonly code: string;
  readonly role: InductionNavRole;
  readonly label: string;
  readonly pos: readonly [number, number, number];
  readonly atlasKind: 'travel' | 'buffer' | 'storage' | 'intersection';
}

export interface InductionStationParams {
  readonly stationId: string;
  readonly stationWidthFt: number;
  readonly stationDepthFt: number;
  readonly robotAisleWidthFt: number;
  readonly operatorZoneDepthFt: number;
  readonly barrierSetbackFt: number;
  readonly conveyorLengthFt: number;
  readonly queueCapacity: number;
  readonly emptyBufferSlots: number;
  readonly loadedBufferSlots: number;
  readonly infeedThroughputPerHr: number;
}

export interface InductionStationParamLimits {
  readonly stationWidthFt: ParamRange;
  readonly stationDepthFt: ParamRange;
  readonly robotAisleWidthFt: ParamRange;
  readonly operatorZoneDepthFt: ParamRange;
  readonly barrierSetbackFt: ParamRange;
  readonly conveyorLengthFt: ParamRange;
  readonly queueCapacity: ParamRange;
  readonly emptyBufferSlots: ParamRange;
  readonly loadedBufferSlots: ParamRange;
  readonly infeedThroughputPerHr: ParamRange;
}

export interface InductionStationLodGeometry {
  readonly far: readonly InductionPrimitiveSpec[];
  readonly medium: readonly InductionPrimitiveSpec[];
  readonly close: readonly InductionPrimitiveSpec[];
  readonly labelsClose: readonly RackLabelInstanceSpec[];
  readonly andonTopPos: readonly [number, number, number];
  readonly presentationPos: readonly [number, number, number];
  readonly approachPos: readonly [number, number, number];
  readonly departurePos: readonly [number, number, number];
  readonly conveyorStartPos: readonly [number, number, number];
  readonly scalePos: readonly [number, number, number];
  readonly stagingPos: readonly [number, number, number];
  readonly loadingPos: readonly [number, number, number];
}

export interface InductionStationValidationReport {
  readonly passed: boolean;
  readonly summary: string;
  readonly loadedTurningEnvelopeFt: number;
  readonly aisleTurningMarginFt: number;
  readonly operatorBarrierClearanceFt: number;
  readonly operatorZoneBounds: { readonly minZ: number; readonly maxZ: number };
  readonly robotSweepBounds: { readonly minZ: number; readonly maxZ: number };
  readonly zonesSeparated: boolean;
  readonly checks: readonly CompatibilityCheckItem[];
}

export interface InductionStationModel {
  readonly key: InductionStationKey;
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
  readonly params: InductionStationParams;
  readonly limits: InductionStationParamLimits;
  readonly physicalComponents: readonly string[];
  readonly navPositions: readonly InductionNavNodeSpec[];
  readonly queuePitchFt: number;
  readonly robotLaneZ: number;
  readonly bufferRowZ: number;
  readonly geometry: InductionStationLodGeometry;
  readonly lodCounts: {
    readonly far: number;
    readonly medium: number;
    readonly close: number;
  };
  readonly validation: InductionStationValidationReport;
}
