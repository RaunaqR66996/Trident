import type { ParamRange } from '../config/buildingConfig';
import type { NodeClassification } from '../model/automationField';
import type { FloorLevelId } from '../types/viewport';
import type { AmrBatteryProfile } from './batteryChargingModel';
import type { CompatibilityCheckItem } from './equipmentTypes';
import type { RackLabelInstanceSpec, StorageRackFamily } from './storageRackTypes';

export type AmrRobotModelKey = 'heavy_pallet_amr' | 'mobile_rack_amr';

export type AmrStatusMode = 'idle' | 'traveling' | 'lifting' | 'charging' | 'estop';

export type AmrAnimationDemo =
  | 'static'
  | 'wheel_spin'
  | 'lift_cycle'
  | 'rack_pickup'
  | 'rack_lower'
  | 'robot_rotate';

export type AmrMaterialRole =
  | 'chassisArmor'
  | 'accentHousing'
  | 'darkSteel'
  | 'rubberTire'
  | 'machinedAluminum'
  | 'liftPlaten'
  | 'copperContact'
  | 'batteryModule'
  | 'sensorOptic'
  | 'safetyYellow'
  | 'estopRed'
  | 'barcodeOptic'
  | 'statusLed';

export interface AmrPrimitiveSpec {
  readonly shape: 'box' | 'cylinder';
  readonly role: AmrMaterialRole;
  readonly pos: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly rot?: readonly [number, number, number];
}

export interface AmrRobotParams {
  readonly robotId: string;
  readonly widthFt: number;
  readonly depthFt: number;
  readonly heightFt: number;
  readonly emptyWeightLbs: number;
  readonly assumedPayloadLbs: number;
  readonly liftHeightFt: number;
  readonly groundClearanceFt: number;
  readonly travelSpeedFps: number;
  readonly batteryCapacityKwh: number;
  readonly chargingEfficiency?: number;
  readonly energyConsumptionKw?: number;
  readonly minSocPct?: number;
  readonly maxSocPct?: number;
  readonly maxChargeRateC?: number;
  readonly rackCompatibility: readonly StorageRackFamily[];
}

export interface AmrParamLimits {
  readonly widthFt: ParamRange;
  readonly depthFt: ParamRange;
  readonly heightFt: ParamRange;
  readonly emptyWeightLbs: ParamRange;
  readonly assumedPayloadLbs: ParamRange;
  readonly liftHeightFt: ParamRange;
  readonly groundClearanceFt: ParamRange;
  readonly travelSpeedFps: ParamRange;
  readonly batteryCapacityKwh: ParamRange;
}

export interface AmrSubAssemblyLod {
  readonly chassis: readonly AmrPrimitiveSpec[];
  readonly liftPlatform: readonly AmrPrimitiveSpec[];
  readonly leftWheel: readonly AmrPrimitiveSpec[];
  readonly rightWheel: readonly AmrPrimitiveSpec[];
  readonly statusLights: readonly AmrPrimitiveSpec[];
}

export interface AmrRobotLodGeometry {
  readonly far: AmrSubAssemblyLod;
  readonly medium: AmrSubAssemblyLod;
  readonly close: AmrSubAssemblyLod;
  readonly labelsClose: readonly RackLabelInstanceSpec[];
  readonly driveAxleHalfTrackFt: number;
  readonly driveWheelRadiusFt: number;
}

export interface AmrRobotModel {
  readonly key: AmrRobotModelKey;
  readonly equipmentTypeId: 'heavy_pallet_robot' | 'rack_transport_robot';
  readonly modelCode: string;
  readonly name: string;
  readonly subtitle: string;
  readonly validationStatus: 'PRELIMINARY — PENDING MANUFACTURER VALIDATION';
  readonly compatibleLevels: readonly FloorLevelId[];
  readonly compatibleNodeTypes: readonly NodeClassification[];
  readonly params: AmrRobotParams;
  readonly limits: AmrParamLimits;
  readonly grossMaxWeightLbs: number;
  readonly maxExtendedHeightFt: number;
  readonly unloadedFootprintFt: {
    readonly widthFt: number;
    readonly depthFt: number;
    readonly areaSqFt: number;
  };
  readonly unloadedTurningEnvelopeFt: number;
  readonly chargeRuntimeHoursEst: number;
  readonly batteryProfile: AmrBatteryProfile;
  readonly platenDimensionsFt: {
    readonly widthFt: number;
    readonly depthFt: number;
    readonly shape: 'saddle_rectangular' | 'rotary_circular';
  };
  readonly mechanicalComponents: readonly string[];
  readonly geometry: AmrRobotLodGeometry;
  readonly lodCounts: {
    readonly far: number;
    readonly medium: number;
    readonly close: number;
  };
}

export interface AmrRackCompatibilityReport {
  readonly robotKey: AmrRobotModelKey;
  readonly robotModelCode: string;
  readonly rackFamily: StorageRackFamily;
  readonly rackModelCode: string;
  readonly compatible: boolean;
  readonly summary: string;
  readonly sharedLevels: readonly FloorLevelId[];
  readonly payloadMarginLbs: number;
  readonly tunnelWidthMarginFt: number;
  readonly tunnelDepthEnclosedMarginFt: number;
  readonly openPassThroughDepthMarginFt: number;
  readonly tunnelHeightMarginFt: number;
  readonly minLiftClearanceFt: number;
  readonly insertionMode: 'open_ended_z_axis';
  readonly sideEntryAllowed: boolean;
  readonly canRotateUnliftedUnderRack: boolean;
  readonly liftInterfaceAligned: boolean;
  readonly unloadedTurningEnvelopeFt: number;
  readonly loadedTurningEnvelopeFt: number;
  readonly unloadedFootprintFt: { readonly widthFt: number; readonly depthFt: number };
  readonly loadedFootprintFt: { readonly widthFt: number; readonly depthFt: number };
  readonly straightLineWidthFt: number;
  readonly loadedHeightFt: number;
  readonly headroomMarginFt: number;
  readonly checks: readonly CompatibilityCheckItem[];
}
