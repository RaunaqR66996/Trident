import {
  clampParam,
  DEFAULT_TRIDENT_CONFIG,
  type TridentStructuralConfig,
} from '../config/buildingConfig';
import {
  buildAmrBatteryProfile,
  DEFAULT_AMR_BATTERY_PARAMS,
} from './batteryChargingModel';
import type { CompatibilityCheckItem } from './equipmentTypes';
import type { StorageRackModel } from './storageRackTypes';
import { buildAmrRobotGeometry } from './amrRobotGeometry';
import type {
  AmrParamLimits,
  AmrRackCompatibilityReport,
  AmrRobotModel,
  AmrRobotModelKey,
  AmrRobotParams,
} from './amrRobotTypes';

export const AMR_MODEL_KEYS: readonly AmrRobotModelKey[] = [
  'heavy_pallet_amr',
  'mobile_rack_amr',
];

export const DEFAULT_AMR_PARAMS: Readonly<Record<AmrRobotModelKey, AmrRobotParams>> = {
  heavy_pallet_amr: {
    robotId: 'TRD-L00-HPR-0001',
    widthFt: 3.1,
    depthFt: 3.8,
    heightFt: 1.35,
    emptyWeightLbs: 680,
    assumedPayloadLbs: 3500,
    liftHeightFt: 0.35,
    groundClearanceFt: 0.14,
    travelSpeedFps: 5.5,
    batteryCapacityKwh: 4.8,
    rackCompatibility: ['mpu'],
  },
  mobile_rack_amr: {
    robotId: 'TRD-L01-RTR-0001',
    widthFt: 2.5,
    depthFt: 3.1,
    heightFt: 1.02,
    emptyWeightLbs: 340,
    assumedPayloadLbs: 2000,
    liftHeightFt: 0.28,
    groundClearanceFt: 0.1,
    travelSpeedFps: 6.5,
    batteryCapacityKwh: 2.4,
    rackCompatibility: ['mcu', 'msu'],
  },
};

export const AMR_PARAM_LIMITS: Readonly<Record<AmrRobotModelKey, AmrParamLimits>> = {
  heavy_pallet_amr: {
    widthFt: { min: 2.4, max: 4.2, step: 0.05 },
    depthFt: { min: 2.8, max: 5.0, step: 0.05 },
    heightFt: { min: 1.05, max: 1.85, step: 0.02 },
    emptyWeightLbs: { min: 450, max: 1400, step: 20 },
    assumedPayloadLbs: { min: 2000, max: 5500, step: 100 },
    liftHeightFt: { min: 0.15, max: 0.65, step: 0.02 },
    groundClearanceFt: { min: 0.08, max: 0.25, step: 0.01 },
    travelSpeedFps: { min: 2.5, max: 9.0, step: 0.25 },
    batteryCapacityKwh: { min: 2.0, max: 10.0, step: 0.2 },
  },
  mobile_rack_amr: {
    widthFt: { min: 1.9, max: 3.4, step: 0.05 },
    depthFt: { min: 2.3, max: 4.2, step: 0.05 },
    heightFt: { min: 0.85, max: 1.45, step: 0.02 },
    emptyWeightLbs: { min: 200, max: 750, step: 15 },
    assumedPayloadLbs: { min: 800, max: 3200, step: 50 },
    liftHeightFt: { min: 0.15, max: 0.55, step: 0.02 },
    groundClearanceFt: { min: 0.06, max: 0.2, step: 0.01 },
    travelSpeedFps: { min: 3.0, max: 11.0, step: 0.25 },
    batteryCapacityKwh: { min: 1.2, max: 6.0, step: 0.2 },
  },
};

const AMR_MECHANICAL_COMPONENTS: readonly string[] = [
  'Industrial steel chassis & bumpers',
  'Articulated differential drive wheels',
  'Four supporting swivel caster wheels',
  'Brushless traction motor & actuator housing',
  'Vertical hydraulic/ball-screw lifting platform',
  'Side hot-swap LiFePO4 battery compartment',
  'Corner safety LiDAR & stereo sensor housings',
  'Dual corner Emergency Stop (E-Stop) buttons',
  'Dynamic multi-state LED status indicator strips',
  'Downward optical floor barcode reader',
  'Front spring-loaded copper charging contacts',
  'Alphanumeric robot identification label plates',
];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function buildAmrRobotModel(
  key: AmrRobotModelKey,
  overrides: Partial<AmrRobotParams> = {},
): AmrRobotModel {
  const defaults = DEFAULT_AMR_PARAMS[key];
  const limits = AMR_PARAM_LIMITS[key];

  const params: AmrRobotParams = {
    robotId: (overrides.robotId ?? defaults.robotId).trim() || defaults.robotId,
    widthFt: round2(clampParam(overrides.widthFt ?? defaults.widthFt, limits.widthFt)),
    depthFt: round2(clampParam(overrides.depthFt ?? defaults.depthFt, limits.depthFt)),
    heightFt: round2(clampParam(overrides.heightFt ?? defaults.heightFt, limits.heightFt)),
    emptyWeightLbs: Math.round(
      clampParam(overrides.emptyWeightLbs ?? defaults.emptyWeightLbs, limits.emptyWeightLbs),
    ),
    assumedPayloadLbs: Math.round(
      clampParam(
        overrides.assumedPayloadLbs ?? defaults.assumedPayloadLbs,
        limits.assumedPayloadLbs,
      ),
    ),
    liftHeightFt: round2(clampParam(overrides.liftHeightFt ?? defaults.liftHeightFt, limits.liftHeightFt)),
    groundClearanceFt: round2(
      clampParam(overrides.groundClearanceFt ?? defaults.groundClearanceFt, limits.groundClearanceFt),
    ),
    travelSpeedFps: round2(
      clampParam(overrides.travelSpeedFps ?? defaults.travelSpeedFps, limits.travelSpeedFps),
    ),
    batteryCapacityKwh: round2(
      clampParam(
        overrides.batteryCapacityKwh ?? defaults.batteryCapacityKwh,
        limits.batteryCapacityKwh,
      ),
    ),
    chargingEfficiency:
      overrides.chargingEfficiency ?? DEFAULT_AMR_BATTERY_PARAMS[key].chargingEfficiency,
    energyConsumptionKw:
      overrides.energyConsumptionKw ?? DEFAULT_AMR_BATTERY_PARAMS[key].energyConsumptionKw,
    minSocPct: overrides.minSocPct ?? DEFAULT_AMR_BATTERY_PARAMS[key].minSocPct,
    maxSocPct: overrides.maxSocPct ?? DEFAULT_AMR_BATTERY_PARAMS[key].maxSocPct,
    maxChargeRateC: overrides.maxChargeRateC ?? DEFAULT_AMR_BATTERY_PARAMS[key].maxChargeRateC,
    rackCompatibility: overrides.rackCompatibility ?? defaults.rackCompatibility,
  };

  const isHeavy = key === 'heavy_pallet_amr';
  const unloadedTurningEnvelopeFt = round2(
    Math.hypot(params.widthFt, params.depthFt) + 0.75,
  );
  const maxExtendedHeightFt = round2(params.heightFt + params.liftHeightFt);
  const { geometry, counts } = buildAmrRobotGeometry(key, params);

  const batteryProfile = buildAmrBatteryProfile(key, {
    batteryCapacityKwh: params.batteryCapacityKwh,
    chargingEfficiency: params.chargingEfficiency,
    energyConsumptionKw: params.energyConsumptionKw,
    minSocPct: params.minSocPct,
    maxSocPct: params.maxSocPct,
    maxChargeRateC: params.maxChargeRateC,
  });

  const platenDimensionsFt = isHeavy
    ? {
        widthFt: round2(params.widthFt * 0.78),
        depthFt: round2(params.depthFt * 0.84),
        shape: 'saddle_rectangular' as const,
      }
    : {
        widthFt: round2(params.widthFt * 0.82),
        depthFt: round2(params.widthFt * 0.82),
        shape: 'rotary_circular' as const,
      };

  return {
    key,
    equipmentTypeId: isHeavy ? 'heavy_pallet_robot' : 'rack_transport_robot',
    modelCode: isHeavy ? 'TRD-AMR-HPR-4000' : 'TRD-AMR-RTR-2000',
    name: isHeavy
      ? 'Heavy-Payload Pallet Transportation AMR (Model A)'
      : 'Mobile Rack Transportation AMR (Model B)',
    subtitle: isHeavy
      ? 'L00 Under-Ride Pallet Mover • Heavy Steel Chassis'
      : 'L00/L01/L02 Under-Ride Rack Mover • Zero-Radius Turntable',
    validationStatus: 'PRELIMINARY — PENDING MANUFACTURER VALIDATION',
    compatibleLevels: isHeavy ? ['L00'] : ['L00', 'L01', 'L02'],
    compatibleNodeTypes: ['TR', 'HW', 'ST', 'BF'],
    params,
    limits,
    grossMaxWeightLbs: params.emptyWeightLbs + params.assumedPayloadLbs,
    maxExtendedHeightFt,
    unloadedFootprintFt: {
      widthFt: params.widthFt,
      depthFt: params.depthFt,
      areaSqFt: round2(params.widthFt * params.depthFt),
    },
    unloadedTurningEnvelopeFt,
    chargeRuntimeHoursEst: batteryProfile.usableRuntimeHours,
    batteryProfile,
    platenDimensionsFt,
    mechanicalComponents: AMR_MECHANICAL_COMPONENTS,
    geometry,
    lodCounts: counts,
  };
}

/**
 * Evaluates full geometric, structural, lifting-stroke, floor-level, and
 * loaded/unloaded turning clearance compatibility between an AMR prototype
 * and a Stage 04.1 parametric StorageRackModel.
 */
export function evaluateAmrToRackCompatibility(
  robot: AmrRobotModel,
  rack: StorageRackModel,
  buildingConfig: TridentStructuralConfig = DEFAULT_TRIDENT_CONFIG,
): AmrRackCompatibilityReport {
  const sharedLevels = robot.compatibleLevels.filter((lvl) =>
    rack.compatibleLevels.includes(lvl),
  );
  const payloadMarginLbs = robot.params.assumedPayloadLbs - rack.grossLoadedWeightLbs;
  const tunnelWidthMarginFt = round2(rack.underRideTunnelFt.clearWidthFt - robot.params.widthFt);
  const tunnelDepthEnclosedMarginFt = round2(
    rack.underRideTunnelFt.clearDepthFt - robot.params.depthFt,
  );
  const openPassThroughDepthMarginFt = round2(
    rack.underRideTunnelFt.openPassThroughDepthFt - robot.params.depthFt,
  );
  const tunnelHeightMarginFt = round2(rack.underRideTunnelFt.clearHeightFt - robot.params.heightFt);
  const minLiftClearanceFt = round2(
    robot.maxExtendedHeightFt - rack.underRideTunnelFt.clearHeightFt,
  );
  const liftRaiseAboveFloorFt = Math.max(0.05, minLiftClearanceFt);
  const loadedHeightFt = round2(rack.params.heightFt + liftRaiseAboveFloorFt);
  const clearCeilingFt = buildingConfig.framework.automationClearHeightFt;
  const headroomMarginFt = round2(clearCeilingFt - loadedHeightFt);

  const straightLineWidthFt = round2(Math.max(robot.params.widthFt, rack.params.widthFt));
  const loadedFootprintFt = {
    widthFt: straightLineWidthFt,
    depthFt: round2(Math.max(robot.params.depthFt, rack.params.depthFt)),
  };
  const loadedTurningEnvelopeFt = round2(
    Math.max(robot.unloadedTurningEnvelopeFt, rack.loadedTurningEnvelopeFt),
  );

  // Mechanical constraints implied by actual tunnel geometry without artificial shrinking:
  // Closed-side tunnel between longitudinal base skids prevents 90-degree side entry;
  // diagonal chassis length > clearWidthFt prevents spinning unlifted beneath a stationary rack.
  const sideEntryAllowed = false;
  const canRotateUnliftedUnderRack =
    Math.hypot(robot.params.widthFt, robot.params.depthFt) <= rack.underRideTunnelFt.clearWidthFt;

  const platenFitsTunnelWidth =
    robot.platenDimensionsFt.widthFt <= rack.underRideTunnelFt.clearWidthFt - 0.1;
  const platenFitsTunnelDepth =
    robot.platenDimensionsFt.depthFt <= rack.underRideTunnelFt.clearDepthFt - 0.15;
  const receptorCoversPlaten =
    rack.underRideTunnelFt.liftReceptorWidthFt >= robot.platenDimensionsFt.widthFt - 0.05 &&
    rack.underRideTunnelFt.liftReceptorDepthFt >= robot.platenDimensionsFt.depthFt - 0.05;
  const liftInterfaceAligned = platenFitsTunnelWidth && platenFitsTunnelDepth && receptorCoversPlaten;

  const insertionDepthPass = openPassThroughDepthMarginFt >= 0.1 - 1e-4;

  const checks: CompatibilityCheckItem[] = [
    {
      code: 'COMPAT_MATRIX',
      label: 'Design Rack Compatibility Matrix',
      passed: robot.params.rackCompatibility.includes(rack.family),
      actual: `${robot.params.rackCompatibility.map((f) => f.toUpperCase()).join('/')} rated vs ${rack.family.toUpperCase()}`,
      required: `Includes ${rack.family.toUpperCase()}`,
    },
    {
      code: 'LEVEL',
      label: 'Operational Floor Assignment',
      passed: sharedLevels.length > 0,
      actual:
        sharedLevels.length > 0
          ? `Shared: ${sharedLevels.join(', ')}`
          : `Robot [${robot.compatibleLevels.join(', ')}] vs Rack [${rack.compatibleLevels.join(', ')}]`,
      required: '>= 1 shared operational level',
    },
    {
      code: 'PAYLOAD',
      label: 'Assumed Payload >= Rack Gross Loaded Weight',
      passed: payloadMarginLbs >= 0,
      actual: `${robot.params.assumedPayloadLbs.toLocaleString()} lbs vs ${rack.grossLoadedWeightLbs.toLocaleString()} lbs (${payloadMarginLbs >= 0 ? '+' : ''}${payloadMarginLbs.toLocaleString()} lbs)`,
      required: `>= ${rack.grossLoadedWeightLbs.toLocaleString()} lbs`,
    },
    {
      code: 'TUNNEL_W',
      label: 'Under-Ride Tunnel Lateral Entry Margin',
      passed: tunnelWidthMarginFt >= 0.15 - 1e-4,
      actual: `${rack.underRideTunnelFt.clearWidthFt.toFixed(2)} ft tunnel - ${robot.params.widthFt.toFixed(2)} ft robot = ${tunnelWidthMarginFt.toFixed(2)} ft`,
      required: '>= +0.15 ft side clearance',
    },
    {
      code: 'INSERTION_DEPTH',
      label: 'Open-Ended Z-Axis Pass-Through Insertion vs Chassis Depth',
      passed: insertionDepthPass,
      actual: `Pass-through ${rack.underRideTunnelFt.openPassThroughDepthFt.toFixed(2)} ft - ${robot.params.depthFt.toFixed(2)} ft AMR = ${openPassThroughDepthMarginFt >= 0 ? '+' : ''}${openPassThroughDepthMarginFt.toFixed(2)} ft (enclosed inter-post span: ${tunnelDepthEnclosedMarginFt >= 0 ? '+' : ''}${tunnelDepthEnclosedMarginFt.toFixed(2)} ft)`,
      required: '>= +0.10 ft inside Z-axis footprint (side entry & under-rack rotation prohibited)',
    },
    {
      code: 'TUNNEL_H',
      label: 'Retracted Roof Clearance Inside Rack Tunnel',
      passed: tunnelHeightMarginFt >= 0.08 - 1e-4,
      actual: `${rack.underRideTunnelFt.clearHeightFt.toFixed(2)} ft tunnel - ${robot.params.heightFt.toFixed(2)} ft robot = ${tunnelHeightMarginFt.toFixed(2)} ft`,
      required: '>= +0.08 ft entry clearance',
    },
    {
      code: 'LIFT_INTERFACE',
      label: 'Lift Platen & Underside Rack Receptor Alignment',
      passed: liftInterfaceAligned,
      actual: `Platen ${robot.platenDimensionsFt.widthFt.toFixed(2)}×${robot.platenDimensionsFt.depthFt.toFixed(2)} ft vs Receptor ${rack.underRideTunnelFt.liftReceptorWidthFt.toFixed(2)}×${rack.underRideTunnelFt.liftReceptorDepthFt.toFixed(2)} ft`,
      required: 'Platen fits tunnel clear span & registers receptor',
    },
    {
      code: 'LIFT_ENGAGE',
      label: 'Extended Lift Platen Picks Rack Off Floor',
      passed: minLiftClearanceFt >= 0.05 - 1e-4,
      actual: `${robot.maxExtendedHeightFt.toFixed(2)} ft extended vs ${rack.underRideTunnelFt.clearHeightFt.toFixed(2)} ft tunnel (+${minLiftClearanceFt.toFixed(2)} ft lift)`,
      required: '>= +0.05 ft positive floor lift',
    },
    {
      code: 'HEADROOM',
      label: 'Loaded Elevation vs Structural Envelope',
      passed: headroomMarginFt >= 0,
      actual: `${loadedHeightFt.toFixed(2)} ft loaded vs ${clearCeilingFt.toFixed(2)} ft clear (+${headroomMarginFt.toFixed(2)} ft)`,
      required: `<= ${clearCeilingFt.toFixed(2)} ft ceiling`,
    },
  ];

  const compatible = checks.every((c) => c.passed);
  const failedCodes = checks.filter((c) => !c.passed).map((c) => c.code);

  return {
    robotKey: robot.key,
    robotModelCode: robot.modelCode,
    rackFamily: rack.family,
    rackModelCode: rack.modelCode,
    compatible,
    summary: compatible
      ? `COMPATIBLE (Z-Axis Pass-Through) — ${robot.modelCode} pairs cleanly with ${rack.modelCode} (Loaded Ø ${loadedTurningEnvelopeFt.toFixed(2)} ft, margin +${payloadMarginLbs.toLocaleString()} lbs)`
      : `INCOMPATIBLE (${failedCodes.join(', ')}) — ${robot.modelCode} cannot safely handle ${rack.modelCode}`,
    sharedLevels,
    payloadMarginLbs,
    tunnelWidthMarginFt,
    tunnelDepthEnclosedMarginFt,
    openPassThroughDepthMarginFt,
    tunnelHeightMarginFt,
    minLiftClearanceFt,
    insertionMode: rack.underRideTunnelFt.entryMode,
    sideEntryAllowed,
    canRotateUnliftedUnderRack,
    liftInterfaceAligned,
    unloadedTurningEnvelopeFt: robot.unloadedTurningEnvelopeFt,
    loadedTurningEnvelopeFt,
    unloadedFootprintFt: {
      widthFt: robot.params.widthFt,
      depthFt: robot.params.depthFt,
    },
    loadedFootprintFt,
    straightLineWidthFt,
    loadedHeightFt,
    headroomMarginFt,
    checks,
  };
}
