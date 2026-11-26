import type { ParamRange } from '../config/buildingConfig';
import type { AmrRobotModel, AmrRobotModelKey } from './amrRobotTypes';
import type { AmrBatteryChargeCycleResult } from './batteryChargingModel';
import type { CompatibilityCheckItem } from './equipmentTypes';
import type { RackLabelInstanceSpec } from './storageRackTypes';

export type ChargingMaintenanceKey =
  | 'auto_charging_dock'
  | 'multi_charging_zone'
  | 'robot_maintenance_bay'
  | 'robot_recovery_staging'
  | 'offline_robot_parking'
  | 'engineering_diagnostic_ws';

export type ChargingDistributionMode = 'distributed_pods' | 'consolidated_bank';

export type ChargingRobotCompat = 'heavy_pallet_amr' | 'mobile_rack_amr' | 'dual_fleet';

export type ChargingDemoPhase =
  | 'static'
  | 'auto_loop'
  | 'approach_queue'
  | 'dock_engage'
  | 'charging_active'
  | 'undock_depart';

export type ChargingMaterialRole =
  | 'chargerHousing'
  | 'chargerAccent'
  | 'copperContact'
  | 'insulatorDark'
  | 'powerCabinet'
  | 'conduitSteel'
  | 'dockRail'
  | 'workbenchSteel'
  | 'worktopEsd'
  | 'monitorBezel'
  | 'monitorGlow'
  | 'toolCabinetRed'
  | 'partsShelfSteel'
  | 'binBlue'
  | 'binAmber'
  | 'safetyYellow'
  | 'accessPathGreen'
  | 'recoveryAmber'
  | 'calibrationTarget'
  | 'estopRed';

export interface ChargingPrimitiveSpec {
  readonly shape: 'box' | 'cylinder';
  readonly role: ChargingMaterialRole;
  readonly pos: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly rot?: readonly [number, number, number];
}

export interface ChargingNavNodeSpec {
  readonly id: string;
  readonly code: string;
  readonly role: 'approach' | 'queue' | 'dock' | 'departure';
  readonly label: string;
  readonly pos: readonly [number, number, number];
  readonly atlasKind: 'travel' | 'buffer' | 'storage' | 'intersection';
}

export interface ChargingMaintenanceParams {
  readonly stationId: string;
  readonly chargerQuantity: number;
  readonly chargingDurationMin: number;
  readonly chargingPowerKw: number;
  readonly chargingEfficiency?: number;
  readonly minSocPct?: number;
  readonly maxSocPct?: number;
  readonly robotCompatibility: ChargingRobotCompat;
  readonly queueCapacity: number;
  readonly maintenanceBayCapacity: number;
  readonly distributionMode: ChargingDistributionMode;
  readonly highwayOffsetFt: number;
}

export interface ChargingMaintenanceParamLimits {
  readonly chargerQuantity: ParamRange;
  readonly chargingDurationMin: ParamRange;
  readonly chargingPowerKw: ParamRange;
  readonly chargingEfficiency: ParamRange;
  readonly minSocPct: ParamRange;
  readonly maxSocPct: ParamRange;
  readonly queueCapacity: ParamRange;
  readonly maintenanceBayCapacity: ParamRange;
  readonly highwayOffsetFt: ParamRange;
}

export interface ChargingMaintenanceLodGeometry {
  readonly far: readonly ChargingPrimitiveSpec[];
  readonly medium: readonly ChargingPrimitiveSpec[];
  readonly close: readonly ChargingPrimitiveSpec[];
  readonly labelsClose: readonly RackLabelInstanceSpec[];
  readonly statusLedPositions: readonly (readonly [number, number, number])[];
  readonly primaryDockPos: readonly [number, number, number];
  readonly approachPos: readonly [number, number, number];
  readonly queuePos: readonly [number, number, number];
  readonly departurePos: readonly [number, number, number];
  readonly spareParkingPositions: readonly (readonly [number, number, number])[];
  readonly contactInterfacePos: readonly [number, number, number];
}

export interface ChargingMaintenanceValidationReport {
  readonly passed: boolean;
  readonly summary: string;
  readonly ratioStatusDisclaimer: string;
  readonly connectedPowerKw: number;
  /** Nameplate charger electrical input (P × t) before losses & BMS limits. */
  readonly theoreticalEnergyInputKwh: number;
  /** Actual charge energy stored inside paired AMR usable SoC window. */
  readonly actualChargeAcceptedKwh: number;
  /** Actual feeder energy drawn to supply actualChargeAcceptedKwh at charger efficiency. */
  readonly actualGridEnergyDrawnKwh: number;
  readonly conversionLossKwh: number;
  readonly energyPerCycleKwh: number;
  readonly estimatedSocGainPct: number;
  readonly batteryModelsByFamily: Readonly<Record<AmrRobotModelKey, AmrBatteryChargeCycleResult>>;
  readonly activeFamilyBatteryModels: readonly AmrBatteryChargeCycleResult[];
  readonly highwayClearanceFt: number;
  readonly contactHeightFt: number;
  readonly unloadedTurningEnvelopeFt: number;
  readonly queueSeparatedFromHighway: boolean;
  readonly checks: readonly CompatibilityCheckItem[];
}

export interface ChargingMaintenanceModel {
  readonly key: ChargingMaintenanceKey;
  readonly category: 'charging' | 'maintenance';
  readonly modelCode: string;
  readonly name: string;
  readonly subtitle: string;
  readonly validationStatus: 'PRELIMINARY — CHARGER-TO-ROBOT RATIOS PENDING FLEET DEMAND & BATTERY SIMULATION';
  readonly pairedAmr: AmrRobotModel;
  readonly params: ChargingMaintenanceParams;
  readonly limits: ChargingMaintenanceParamLimits;
  readonly zoneWidthFt: number;
  readonly zoneDepthFt: number;
  readonly dockPitchFt: number;
  readonly highwayCenterZ: number;
  readonly queueLaneZ: number;
  readonly dockRowZ: number;
  readonly featuredComponents: readonly string[];
  readonly navPositions: readonly ChargingNavNodeSpec[];
  readonly geometry: ChargingMaintenanceLodGeometry;
  readonly lodCounts: {
    readonly far: number;
    readonly medium: number;
    readonly close: number;
  };
  readonly validation: ChargingMaintenanceValidationReport;
}
