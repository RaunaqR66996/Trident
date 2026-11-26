import type { ParamRange } from '../config/buildingConfig';
import type { NodeClassification } from '../model/automationField';
import type { FloorLevelId } from '../types/viewport';

export type StorageRackFamily = 'mpu' | 'mcu' | 'msu';

export type RackMaterialRole =
  | 'structuralSteel'
  | 'safetyOrange'
  | 'uprightBlue'
  | 'darkSteel'
  | 'galvanizedDeck'
  | 'liftPlateSteel'
  | 'palletWood'
  | 'stretchWrap'
  | 'corrugatedCase'
  | 'binBlue'
  | 'binTeal'
  | 'binAmber';

export interface RackPrimitiveSpec {
  readonly shape: 'box' | 'cylinder';
  readonly role: RackMaterialRole;
  readonly pos: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly rot?: readonly [number, number, number];
}

export interface RackLabelInstanceSpec {
  readonly code: string;
  readonly pos: readonly [number, number, number];
  readonly scale: readonly [number, number];
  readonly rotY: number;
}

export interface StorageRackParams {
  readonly rackId: string;
  readonly widthFt: number;
  readonly depthFt: number;
  readonly heightFt: number;
  readonly shelfCount: number;
  readonly compartmentsPerShelf: number;
  readonly emptyWeightLbs: number;
  readonly assumedPayloadLbs: number;
  readonly groundClearanceFt: number;
}

export interface StorageRackParamLimits {
  readonly widthFt: ParamRange;
  readonly depthFt: ParamRange;
  readonly heightFt: ParamRange;
  readonly shelfCount: ParamRange;
  readonly compartmentsPerShelf: ParamRange;
  readonly emptyWeightLbs: ParamRange;
  readonly assumedPayloadLbs: ParamRange;
  readonly groundClearanceFt: ParamRange;
}

export interface StorageRackLodGeometry {
  readonly far: readonly RackPrimitiveSpec[];
  readonly medium: readonly RackPrimitiveSpec[];
  readonly close: readonly RackPrimitiveSpec[];
  readonly inventoryFar: readonly RackPrimitiveSpec[];
  readonly inventoryMedium: readonly RackPrimitiveSpec[];
  readonly inventoryClose: readonly RackPrimitiveSpec[];
  readonly labelsClose: readonly RackLabelInstanceSpec[];
}

export interface StorageRackModel {
  readonly family: StorageRackFamily;
  readonly equipmentTypeId: 'mpu_pallet_rack' | 'mcu_case_rack' | 'msu_each_rack';
  readonly modelCode: string;
  readonly name: string;
  readonly designatedLevel: FloorLevelId;
  readonly compatibleLevels: readonly FloorLevelId[];
  readonly compatibleNodeTypes: readonly NodeClassification[];
  readonly validationStatus: 'PRELIMINARY — PENDING MANUFACTURER & STRUCTURAL VALIDATION';
  readonly params: StorageRackParams;
  readonly limits: StorageRackParamLimits;
  readonly totalCompartments: number;
  readonly grossLoadedWeightLbs: number;
  readonly operatingFootprintFt: {
    readonly widthFt: number;
    readonly depthFt: number;
    readonly areaSqFt: number;
  };
  readonly emptyTurningEnvelopeFt: number;
  readonly loadedTurningEnvelopeFt: number;
  readonly underRideTunnelFt: {
    readonly clearWidthFt: number;
    readonly clearDepthFt: number;
    readonly openPassThroughDepthFt: number;
    readonly clearHeightFt: number;
    readonly entryMode: 'open_ended_z_axis';
    readonly liftReceptorWidthFt: number;
    readonly liftReceptorDepthFt: number;
  };
  readonly mechanicalFeatures: readonly string[];
  readonly geometry: StorageRackLodGeometry;
  readonly lodCounts: {
    readonly empty: { readonly far: number; readonly medium: number; readonly close: number };
    readonly loaded: { readonly far: number; readonly medium: number; readonly close: number };
  };
}

export interface RackGridValidationCheck {
  readonly code: string;
  readonly label: string;
  readonly passed: boolean;
  readonly severity: 'pass' | 'warn' | 'fail';
  readonly actual: string;
  readonly limit: string;
}

export interface RackGridCompatibilityReport {
  readonly rackId: string;
  readonly family: StorageRackFamily;
  readonly compatible: boolean;
  readonly cellPitchXFt: number;
  readonly cellPitchZFt: number;
  readonly clearanceMarginXFt: number;
  readonly clearanceMarginZFt: number;
  readonly summary: string;
  readonly checks: readonly RackGridValidationCheck[];
}
