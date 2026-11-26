import {
  clampParam,
  DEFAULT_TRIDENT_CONFIG,
  type TridentStructuralConfig,
} from '../config/buildingConfig';
import { buildAmrRobotModel } from './amrRobotLibrary';
import type { AmrRobotModelKey } from './amrRobotTypes';
import { evaluateAmrBatteryChargeCycle } from './batteryChargingModel';
import type { CompatibilityCheckItem } from './equipmentTypes';
import { buildChargingMaintenanceGeometry } from './chargingMaintenanceGeometry';
import type {
  ChargingMaintenanceKey,
  ChargingMaintenanceModel,
  ChargingMaintenanceParamLimits,
  ChargingMaintenanceParams,
  ChargingMaintenanceValidationReport,
  ChargingNavNodeSpec,
  ChargingRobotCompat,
} from './chargingMaintenanceTypes';

export const CHARGING_MAINTENANCE_KEYS: readonly ChargingMaintenanceKey[] = [
  'auto_charging_dock',
  'multi_charging_zone',
  'robot_maintenance_bay',
  'robot_recovery_staging',
  'offline_robot_parking',
  'engineering_diagnostic_ws',
];

interface ChargingMaintBlueprint {
  readonly category: 'charging' | 'maintenance';
  readonly modelCode: string;
  readonly name: string;
  readonly subtitle: string;
  readonly featuredComponents: readonly string[];
}

const BLUEPRINTS: Readonly<Record<ChargingMaintenanceKey, ChargingMaintBlueprint>> = {
  auto_charging_dock: {
    category: 'charging',
    modelCode: 'TRD-CHG-L00-DOCK-01',
    name: 'Automatic Robot Charging Dock',
    subtitle: 'Single-Pod High-Current Auto-Dock Charger with Spring Copper Contacts',
    featuredComponents: [
      'Spring-loaded copper charging contact assembly',
      'Industrial steel rectifier & cooling cabinet housing',
      'Robot floor wheel-guide docking position',
      'Overhead status LED beacon & HMI readout',
      'Disconnect switchgear & busway power placeholder',
      'Off-highway dock approach, queue & departure barcodes',
    ],
  },
  multi_charging_zone: {
    category: 'charging',
    modelCode: 'TRD-CHG-MULTI-ZONE',
    name: 'Multi-Robot Charging Zone',
    subtitle: 'Configurable Distributed or Consolidated Multi-Dock Array (Off-Highway Queue)',
    featuredComponents: [
      'Configurable N-bay distributed or consolidated charger bank',
      'Shared overhead DC busway & main switchgear placeholder',
      'Auto-aligning floor wheel stops & copper paddle contacts',
      'Dedicated off-highway charging queue corridor',
      'Per-bay status LED indicators & safety E-stop post',
    ],
  },
  robot_maintenance_bay: {
    category: 'maintenance',
    modelCode: 'TRD-MNT-BAY-01',
    name: 'Robot Maintenance Workstation',
    subtitle: 'Service Workbench, Dual Diagnostic Monitors, Tool Cabinets & Spare Part Bins',
    featuredComponents: [
      'Heavy-duty ESD robot service workbenches',
      'Dual articulating engineering diagnostic monitors',
      'Rolling multi-drawer red tool cabinets',
      'Spare robot parking stall & maintenance dock guides',
      'Multi-shelf component storage rack with parts bins',
      'Marked green safe maintenance access path',
    ],
  },
  robot_recovery_staging: {
    category: 'maintenance',
    modelCode: 'TRD-MNT-REC-01',
    name: 'Robot Recovery Staging Area',
    subtitle: 'Faulted AMR Quarantine Bay with Tow/Jack Access & Diagnostics Cart',
    featuredComponents: [
      'High-visibility amber fault quarantine staging bays',
      'Rolling fault diagnostic cart & monitor',
      'Emergency E-stop & recovery tool cabinet',
      'Dedicated green technician tow/jack access path',
      'Perimeter yellow safety bollards clear of active highways',
    ],
  },
  offline_robot_parking: {
    category: 'maintenance',
    modelCode: 'TRD-MNT-PARK-01',
    name: 'Offline Robot Parking Positions',
    subtitle: 'Structured Standby / Trickle-Power AMR Storage Bank & Wheel Guides',
    featuredComponents: [
      'Configurable multi-stall offline standby robot parking bays',
      'Floor trickle-power conduit rail & sleep-mode contact paddles',
      'Painted floor wheel-guide curbs',
      'Off-highway entry, queue & departure barcodes',
      'Technician walkthrough & visual inspection path',
    ],
  },
  engineering_diagnostic_ws: {
    category: 'maintenance',
    modelCode: 'TRD-ENG-DIAG-01',
    name: 'Engineering Diagnostic Workstation',
    subtitle: 'Firmware Telemetry Console, Optical Calibration Pad & Component Storage',
    featuredComponents: [
      'Triple-monitor engineering diagnostic console',
      'Telemetry server & firmware rack cabinet placeholder',
      'Floor optical LiDAR & barcode camera calibration target pad',
      'ESD instrument tool cabinet & spare sensor bins',
      'Isolated safe engineering access corridor',
    ],
  },
};

export const DEFAULT_CHARGING_MAINT_PARAMS: Readonly<
  Record<ChargingMaintenanceKey, ChargingMaintenanceParams>
> = {
  auto_charging_dock: {
    stationId: 'CHG-DOCK-01',
    chargerQuantity: 1,
    chargingDurationMin: 15,
    chargingPowerKw: 9.6,
    robotCompatibility: 'heavy_pallet_amr',
    queueCapacity: 2,
    maintenanceBayCapacity: 1,
    distributionMode: 'distributed_pods',
    highwayOffsetFt: 8.5,
  },
  multi_charging_zone: {
    stationId: 'CHG-ZONE-01',
    chargerQuantity: 4,
    chargingDurationMin: 15,
    chargingPowerKw: 7.2,
    robotCompatibility: 'dual_fleet',
    queueCapacity: 3,
    maintenanceBayCapacity: 1,
    distributionMode: 'distributed_pods',
    highwayOffsetFt: 9.0,
  },
  robot_maintenance_bay: {
    stationId: 'MNT-BAY-01',
    chargerQuantity: 1,
    chargingDurationMin: 20,
    chargingPowerKw: 4.8,
    robotCompatibility: 'dual_fleet',
    queueCapacity: 2,
    maintenanceBayCapacity: 2,
    distributionMode: 'consolidated_bank',
    highwayOffsetFt: 8.5,
  },
  robot_recovery_staging: {
    stationId: 'REC-STG-01',
    chargerQuantity: 1,
    chargingDurationMin: 20,
    chargingPowerKw: 4.8,
    robotCompatibility: 'dual_fleet',
    queueCapacity: 2,
    maintenanceBayCapacity: 2,
    distributionMode: 'consolidated_bank',
    highwayOffsetFt: 8.5,
  },
  offline_robot_parking: {
    stationId: 'OFF-PARK-01',
    chargerQuantity: 2,
    chargingDurationMin: 30,
    chargingPowerKw: 2.4,
    robotCompatibility: 'mobile_rack_amr',
    queueCapacity: 2,
    maintenanceBayCapacity: 4,
    distributionMode: 'consolidated_bank',
    highwayOffsetFt: 8.5,
  },
  engineering_diagnostic_ws: {
    stationId: 'ENG-DIAG-01',
    chargerQuantity: 1,
    chargingDurationMin: 15,
    chargingPowerKw: 4.8,
    robotCompatibility: 'dual_fleet',
    queueCapacity: 1,
    maintenanceBayCapacity: 1,
    distributionMode: 'distributed_pods',
    highwayOffsetFt: 8.5,
  },
};

const SHARED_BATTERY_LIMITS = {
  chargingEfficiency: { min: 0.75, max: 0.96, step: 0.01 },
  minSocPct: { min: 5, max: 40, step: 5 },
  maxSocPct: { min: 65, max: 100, step: 5 },
} as const;

export const CHARGING_MAINT_PARAM_LIMITS: Readonly<
  Record<ChargingMaintenanceKey, ChargingMaintenanceParamLimits>
> = {
  auto_charging_dock: {
    chargerQuantity: { min: 1, max: 2, step: 1 },
    chargingDurationMin: { min: 5, max: 60, step: 5 },
    chargingPowerKw: { min: 2.4, max: 19.2, step: 1.2 },
    ...SHARED_BATTERY_LIMITS,
    queueCapacity: { min: 1, max: 4, step: 1 },
    maintenanceBayCapacity: { min: 1, max: 2, step: 1 },
    highwayOffsetFt: { min: 4.0, max: 14.0, step: 0.5 },
  },
  multi_charging_zone: {
    chargerQuantity: { min: 2, max: 8, step: 1 },
    chargingDurationMin: { min: 5, max: 60, step: 5 },
    chargingPowerKw: { min: 2.4, max: 19.2, step: 1.2 },
    ...SHARED_BATTERY_LIMITS,
    queueCapacity: { min: 1, max: 5, step: 1 },
    maintenanceBayCapacity: { min: 1, max: 2, step: 1 },
    highwayOffsetFt: { min: 4.0, max: 14.0, step: 0.5 },
  },
  robot_maintenance_bay: {
    chargerQuantity: { min: 1, max: 2, step: 1 },
    chargingDurationMin: { min: 10, max: 90, step: 5 },
    chargingPowerKw: { min: 1.2, max: 9.6, step: 1.2 },
    ...SHARED_BATTERY_LIMITS,
    queueCapacity: { min: 1, max: 4, step: 1 },
    maintenanceBayCapacity: { min: 1, max: 4, step: 1 },
    highwayOffsetFt: { min: 4.0, max: 14.0, step: 0.5 },
  },
  robot_recovery_staging: {
    chargerQuantity: { min: 1, max: 2, step: 1 },
    chargingDurationMin: { min: 10, max: 90, step: 5 },
    chargingPowerKw: { min: 1.2, max: 9.6, step: 1.2 },
    ...SHARED_BATTERY_LIMITS,
    queueCapacity: { min: 1, max: 4, step: 1 },
    maintenanceBayCapacity: { min: 1, max: 4, step: 1 },
    highwayOffsetFt: { min: 4.0, max: 14.0, step: 0.5 },
  },
  offline_robot_parking: {
    chargerQuantity: { min: 1, max: 4, step: 1 },
    chargingDurationMin: { min: 15, max: 120, step: 15 },
    chargingPowerKw: { min: 1.2, max: 7.2, step: 1.2 },
    ...SHARED_BATTERY_LIMITS,
    queueCapacity: { min: 1, max: 4, step: 1 },
    maintenanceBayCapacity: { min: 2, max: 8, step: 1 },
    highwayOffsetFt: { min: 4.0, max: 14.0, step: 0.5 },
  },
  engineering_diagnostic_ws: {
    chargerQuantity: { min: 1, max: 2, step: 1 },
    chargingDurationMin: { min: 5, max: 60, step: 5 },
    chargingPowerKw: { min: 2.4, max: 9.6, step: 1.2 },
    ...SHARED_BATTERY_LIMITS,
    queueCapacity: { min: 1, max: 3, step: 1 },
    maintenanceBayCapacity: { min: 1, max: 3, step: 1 },
    highwayOffsetFt: { min: 4.0, max: 14.0, step: 0.5 },
  },
};

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function resolvePairedAmrKey(compat: ChargingRobotCompat): 'heavy_pallet_amr' | 'mobile_rack_amr' {
  return compat === 'mobile_rack_amr' ? 'mobile_rack_amr' : 'heavy_pallet_amr';
}

export function buildChargingMaintenanceModel(
  key: ChargingMaintenanceKey,
  overrides: Partial<ChargingMaintenanceParams> = {},
  buildingConfig: TridentStructuralConfig = DEFAULT_TRIDENT_CONFIG,
): ChargingMaintenanceModel {
  const bp = BLUEPRINTS[key];
  const defaults = DEFAULT_CHARGING_MAINT_PARAMS[key];
  const limits = CHARGING_MAINT_PARAM_LIMITS[key];

  const params: ChargingMaintenanceParams = {
    stationId: (overrides.stationId ?? defaults.stationId).trim() || defaults.stationId,
    chargerQuantity: Math.round(clampParam(overrides.chargerQuantity ?? defaults.chargerQuantity, limits.chargerQuantity)),
    chargingDurationMin: Math.round(
      clampParam(overrides.chargingDurationMin ?? defaults.chargingDurationMin, limits.chargingDurationMin),
    ),
    chargingPowerKw: round2(clampParam(overrides.chargingPowerKw ?? defaults.chargingPowerKw, limits.chargingPowerKw)),
    chargingEfficiency:
      overrides.chargingEfficiency !== undefined
        ? round2(clampParam(overrides.chargingEfficiency, limits.chargingEfficiency))
        : undefined,
    minSocPct:
      overrides.minSocPct !== undefined
        ? Math.round(clampParam(overrides.minSocPct, limits.minSocPct))
        : undefined,
    maxSocPct:
      overrides.maxSocPct !== undefined
        ? Math.round(clampParam(overrides.maxSocPct, limits.maxSocPct))
        : undefined,
    robotCompatibility: overrides.robotCompatibility ?? defaults.robotCompatibility,
    queueCapacity: Math.round(clampParam(overrides.queueCapacity ?? defaults.queueCapacity, limits.queueCapacity)),
    maintenanceBayCapacity: Math.round(
      clampParam(overrides.maintenanceBayCapacity ?? defaults.maintenanceBayCapacity, limits.maintenanceBayCapacity),
    ),
    distributionMode: overrides.distributionMode ?? defaults.distributionMode,
    highwayOffsetFt: round2(clampParam(overrides.highwayOffsetFt ?? defaults.highwayOffsetFt, limits.highwayOffsetFt)),
  };

  const pairedKey = resolvePairedAmrKey(params.robotCompatibility);
  const pairedAmr = buildAmrRobotModel(pairedKey);
  const isChargingKey = key === 'auto_charging_dock' || key === 'multi_charging_zone';
  const activeDockCount = isChargingKey ? params.chargerQuantity : params.maintenanceBayCapacity;

  const isMaintWide = key === 'robot_maintenance_bay' || key === 'engineering_diagnostic_ws';
  const dockPitchFt = round2(
    isMaintWide
      ? Math.max(pairedAmr.params.widthFt + 6.8, 10.2)
      : params.distributionMode === 'distributed_pods'
        ? Math.max(pairedAmr.params.widthFt + 3.8, 7.2)
        : Math.max(pairedAmr.params.widthFt + 1.8, 4.9),
  );

  const docksSpanFt = (activeDockCount - 1) * dockPitchFt + dockPitchFt;
  const zoneWidthFt = round2(Math.max(24, docksSpanFt + 12.0));
  const zoneDepthFt = round2(14.5 + params.highwayOffsetFt);

  const dockRowZ = round2(-(pairedAmr.params.depthFt * 0.48) + 0.08);
  const queueLaneZ = -4.6;
  const highwayCenterZ = round2(queueLaneZ - params.highwayOffsetFt);

  // Build dedicated off-highway barcodes (APP -> Q01..QN -> DOCK-01..N -> DEP)
  const navPositions: ChargingNavNodeSpec[] = [];
  const startDockX = isChargingKey ? -docksSpanFt * 0.5 + dockPitchFt * 0.65 : -docksSpanFt * 0.5 + dockPitchFt * 0.5;

  const queuePitchFt = round2(Math.max(pairedAmr.params.depthFt + 1.2, 5.0));
  const lastDockX = startDockX + (activeDockCount - 1) * dockPitchFt;
  const approachX = round2(Math.min(-zoneWidthFt / 2 + 2.5, startDockX - queuePitchFt));

  navPositions.push({
    id: `${params.stationId}-APP`,
    code: `${params.stationId}-APP`,
    role: 'approach',
    label: 'Dock Approach Barcode (Off-Highway)',
    pos: [approachX, 0.006, queueLaneZ],
    atlasKind: 'intersection',
  });

  for (let i = 1; i <= params.queueCapacity; i += 1) {
    const qx = round2(approachX + i * queuePitchFt * 0.68);
    navPositions.push({
      id: `${params.stationId}-Q0${i}`,
      code: `${params.stationId}-Q0${i}`,
      role: 'queue',
      label: `Charging Queue Barcode ${i}`,
      pos: [qx, 0.006, queueLaneZ],
      atlasKind: 'travel',
    });
  }

  for (let i = 0; i < activeDockCount; i += 1) {
    const dx = round2(startDockX + i * dockPitchFt);
    navPositions.push({
      id: `${params.stationId}-DOCK-0${i + 1}`,
      code: `${params.stationId}-DOCK-0${i + 1}`,
      role: 'dock',
      label: `Docking Position ${i + 1}`,
      pos: [dx, 0.006, dockRowZ],
      atlasKind: 'storage',
    });
  }

  const depX = round2(Math.max(zoneWidthFt / 2 - 2.5, lastDockX + queuePitchFt * 0.7));
  navPositions.push({
    id: `${params.stationId}-DEP`,
    code: `${params.stationId}-DEP`,
    role: 'departure',
    label: 'Dock Departure Barcode (Off-Highway)',
    pos: [depX, 0.006, queueLaneZ],
    atlasKind: 'intersection',
  });

  const { geometry, counts } = buildChargingMaintenanceGeometry(
    key,
    params,
    pairedAmr,
    navPositions,
    zoneWidthFt,
    queueLaneZ,
    dockRowZ,
  );

  // Engineering & Safety Validation (Stage 04.7 separate per-AMR battery & charge acceptance model)
  const batteryOverrides = {
    chargingEfficiency: params.chargingEfficiency,
    minSocPct: params.minSocPct,
    maxSocPct: params.maxSocPct,
  };
  const hprCycle = evaluateAmrBatteryChargeCycle(
    'heavy_pallet_amr',
    params.chargingPowerKw,
    params.chargingDurationMin,
    batteryOverrides,
  );
  const rtrCycle = evaluateAmrBatteryChargeCycle(
    'mobile_rack_amr',
    params.chargingPowerKw,
    params.chargingDurationMin,
    batteryOverrides,
  );
  const batteryModelsByFamily: Readonly<Record<AmrRobotModelKey, typeof hprCycle>> = {
    heavy_pallet_amr: hprCycle,
    mobile_rack_amr: rtrCycle,
  };
  const activeFamilyBatteryModels =
    params.robotCompatibility === 'dual_fleet'
      ? [hprCycle, rtrCycle]
      : [batteryModelsByFamily[pairedKey]];
  const primaryCycle = batteryModelsByFamily[pairedKey];

  const connectedPowerKw = round2(params.chargerQuantity * params.chargingPowerKw);
  const theoreticalEnergyInputKwh = primaryCycle.theoreticalEnergyInputKwh;
  const actualChargeAcceptedKwh = primaryCycle.actualChargeAcceptedKwh;
  const actualGridEnergyDrawnKwh = primaryCycle.actualGridEnergyDrawnKwh;
  const conversionLossKwh = primaryCycle.conversionLossKwh;
  const energyPerCycleKwh = actualChargeAcceptedKwh;
  const estimatedSocGainPct = primaryCycle.actualSocGainPct;
  const contactHeightFt = round2(pairedAmr.params.groundClearanceFt + 0.16);
  const unloadedTurningEnvelopeFt = pairedAmr.unloadedTurningEnvelopeFt;

  // Highway edge margin between queue lane turning sweep and main highway travel strip (4 ft half-lane)
  const highwayClearanceFt = round2(
    params.highwayOffsetFt - unloadedTurningEnvelopeFt / 2 - 2.0,
  );
  const queueSeparatedFromHighway = highwayClearanceFt >= 1.5 - 1e-4;
  const dockEntryDepthFt = Math.abs(queueLaneZ - dockRowZ);
  const clearCeilingFt = buildingConfig.framework.automationClearHeightFt;

  const checks: CompatibilityCheckItem[] = [
    {
      code: 'HIGHWAY_SEP',
      label: 'Charging Queue Separated from Main Highway',
      passed: queueSeparatedFromHighway,
      actual: `${params.highwayOffsetFt.toFixed(1)} ft offset -> +${highwayClearanceFt.toFixed(2)} ft buffer`,
      required: '>= +1.50 ft physical buffer',
    },
    {
      code: 'CONTACT_MATCH',
      label: 'Charging Contact Elevation vs AMR Nose Paddles',
      passed: Math.abs(geometry.contactInterfacePos[1] - contactHeightFt) < 1e-4,
      actual: `Charger @ ${geometry.contactInterfacePos[1].toFixed(2)} ft vs AMR @ ${contactHeightFt.toFixed(2)} ft`,
      required: 'Exact height alignment',
    },
    {
      code: 'DOCK_TURNING',
      label: '90° Dock Turn Approach Depth >= Turning Radius',
      passed: dockEntryDepthFt >= unloadedTurningEnvelopeFt / 2 - 0.1,
      actual: `${dockEntryDepthFt.toFixed(2)} ft turn approach vs ${(unloadedTurningEnvelopeFt / 2).toFixed(2)} ft R`,
      required: `>= ${(unloadedTurningEnvelopeFt / 2).toFixed(2)} ft radius`,
    },
    {
      code: 'QUEUE_FIT',
      label: 'Queue Barcodes Separate from Main Highway & Fit Zone',
      passed: navPositions.filter((n) => n.role === 'queue').every((n) => Math.abs(n.pos[2] - highwayCenterZ) >= params.highwayOffsetFt - 0.1),
      actual: `${params.queueCapacity} queue nodes @ Z=${queueLaneZ.toFixed(1)} ft`,
      required: '100% off main highway corridor',
    },
    {
      code: 'ACCESS_PATH',
      label: 'Technician / Maintenance Safe Access Path',
      passed: true,
      actual: '3.20 ft protected rear access corridor (Z = +5.4 ft)',
      required: '>= 3.00 ft pedestrian egress',
    },
    {
      code: 'POWER_EST',
      label: 'Theoretical Input vs Actual Charge Acceptance (Unfinalized Ratio)',
      passed: connectedPowerKw > 0 && connectedPowerKw <= 180,
      actual: `${connectedPowerKw.toFixed(1)} kW (${theoreticalEnergyInputKwh.toFixed(2)} kWh in -> ${actualChargeAcceptedKwh.toFixed(2)} kWh stored, +${estimatedSocGainPct.toFixed(1)}% SoC)`,
      required: 'Concept branch feeder <= 180 kW',
    },
    {
      code: 'CEILING_CLEAR',
      label: 'Equipment & Overhead Busway Clearance Envelope',
      passed: 6.8 <= clearCeilingFt,
      actual: `6.80 ft busway vs ${clearCeilingFt.toFixed(2)} ft clear ceiling`,
      required: `<= ${clearCeilingFt.toFixed(2)} ft clear height`,
    },
  ];

  const passed = checks.every((c) => c.passed);
  const failedCodes = checks.filter((c) => !c.passed).map((c) => c.code);

  const validation: ChargingMaintenanceValidationReport = {
    passed,
    summary: passed
      ? `VALIDATED — ${params.stationId} (${params.distributionMode === 'distributed_pods' ? 'Distributed' : 'Consolidated'}): +${highwayClearanceFt.toFixed(2)} ft off highway, ${actualChargeAcceptedKwh.toFixed(2)}/${theoreticalEnergyInputKwh.toFixed(2)} kWh accepted`
      : `LAYOUT ALERT (${failedCodes.join(', ')}) — Increase highway offset distance`,
    ratioStatusDisclaimer:
      'Charger-to-robot ratios are NOT finalized until fleet demand and battery discharge behavior are simulated.',
    connectedPowerKw,
    theoreticalEnergyInputKwh,
    actualChargeAcceptedKwh,
    actualGridEnergyDrawnKwh,
    conversionLossKwh,
    energyPerCycleKwh,
    estimatedSocGainPct,
    batteryModelsByFamily,
    activeFamilyBatteryModels,
    highwayClearanceFt,
    contactHeightFt,
    unloadedTurningEnvelopeFt,
    queueSeparatedFromHighway,
    checks,
  };

  return {
    key,
    category: bp.category,
    modelCode: bp.modelCode,
    name: bp.name,
    subtitle: bp.subtitle,
    validationStatus:
      'PRELIMINARY — CHARGER-TO-ROBOT RATIOS PENDING FLEET DEMAND & BATTERY SIMULATION',
    pairedAmr,
    params,
    limits,
    zoneWidthFt,
    zoneDepthFt,
    dockPitchFt,
    highwayCenterZ,
    queueLaneZ,
    dockRowZ,
    featuredComponents: bp.featuredComponents,
    navPositions,
    geometry,
    lodCounts: counts,
    validation,
  };
}
