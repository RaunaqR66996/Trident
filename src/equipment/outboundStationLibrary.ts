import {
  clampParam,
  DEFAULT_TRIDENT_CONFIG,
  type TridentStructuralConfig,
} from '../config/buildingConfig';
import type { FloorLevelId } from '../types/viewport';
import { buildAmrRobotModel, evaluateAmrToRackCompatibility } from './amrRobotLibrary';
import type { AmrRobotModelKey } from './amrRobotTypes';
import type { CompatibilityCheckItem } from './equipmentTypes';
import { buildStorageRackModel } from './storageRackLibrary';
import type { StorageRackFamily } from './storageRackTypes';
import { buildOutboundStationGeometry } from './outboundStationGeometry';
import type {
  OutboundNavNodeSpec,
  OutboundStationKey,
  OutboundStationModel,
  OutboundStationParamLimits,
  OutboundStationParams,
  OutboundStationValidationReport,
} from './outboundStationTypes';

export const OUTBOUND_STATION_KEYS: readonly OutboundStationKey[] = [
  'pallet_outbound',
  'case_picking',
  'each_picking',
];

interface OutboundBlueprint {
  readonly levelId: FloorLevelId;
  readonly modelCode: string;
  readonly name: string;
  readonly subtitle: string;
  readonly pairedRackFamily: StorageRackFamily;
  readonly pairedAmrKey: AmrRobotModelKey;
  readonly subsystems: readonly string[];
}

const OUTBOUND_BLUEPRINTS: Readonly<Record<OutboundStationKey, OutboundBlueprint>> = {
  pallet_outbound: {
    levelId: 'L00',
    modelCode: 'TRD-OUT-L00-PAL-01',
    name: 'L00 — Pallet Outbound Station',
    subtitle: 'Full-Pallet Handover Deck, QA Inspection, Stretch Wrapper & Shipment Staging',
    pairedRackFamily: 'mpu',
    pairedAmrKey: 'heavy_pallet_amr',
    subsystems: [
      'Full-pallet delivery & handover roller position',
      'Pallet quality & label inspection area',
      'Rotary pallet stretch-wrapping interface & film carriage',
      'Outbound shipment staging interface lane',
      'L00 Heavy-Payload AMR dock & handover position',
    ],
  },
  case_picking: {
    levelId: 'L01',
    modelCode: 'TRD-OUT-L01-CAS-01',
    name: 'L01 — Case Picking Station',
    subtitle: 'Ergonomic Case Transfer, Mixed-Pallet Build, Stretch Wrap & Roller Takeaway',
    pairedRackFamily: 'mcu',
    pairedAmrKey: 'mobile_rack_amr',
    subsystems: [
      'MCU case rack presentation docking bay',
      'Operator picking workstation & HMI touchscreen',
      'Mixed-pallet build deck & ergonomic case handling rollers',
      'Rotary pallet wrapping interface & film mast',
      'Powered outbound roller conveyor connection',
    ],
  },
  each_picking: {
    levelId: 'L02',
    modelCode: 'TRD-OUT-L02-EACH-01',
    name: 'L02 — Each Picking & Consolidation Station',
    subtitle: 'MSU Rack Dock, Put-Wall Pick-to-Light, Tote Handling, Packing & Parcel Belt',
    pairedRackFamily: 'msu',
    pairedAmrKey: 'mobile_rack_amr',
    subsystems: [
      'MSU each-item rack presentation docking bay',
      'Put-wall Pick-to-Light placeholder LED cubby bars',
      'Color-coded order consolidation bins (12 cubby slots)',
      'Dual-tier gravity tote handling roller rails',
      'Industrial touchscreen picking terminal',
      'Outbound packing station interface & parcel takeaway belt',
    ],
  },
};

export const COMMON_OUTBOUND_COMPONENTS: readonly string[] = [
  'Overhead optical barcode scanners',
  'Ergonomic operator work surfaces & exception spur table',
  'Articulating industrial monitors / HMI touchscreens',
  'Multi-state 3-tier Andon status indicator lights',
  'Single-lane robot approach, queue, presentation & departure barcodes',
  'Perimeter safety barriers & transfer-window light curtains',
  'Marked operator safe circulation area',
  'Dedicated Exception Handling (EXC-01) position & E-Stop controls',
];

export const DEFAULT_OUTBOUND_PARAMS: Readonly<
  Record<OutboundStationKey, OutboundStationParams>
> = {
  pallet_outbound: {
    stationId: 'OUT-L00-01',
    stationWidthFt: 46,
    stationDepthFt: 20,
    robotAisleWidthFt: 8.5,
    operatorZoneDepthFt: 9.5,
    barrierSetbackFt: 0.85,
    conveyorLengthFt: 6.0,
    queueCapacity: 2,
    putWallCubbies: 0,
    throughputPerHr: 50,
  },
  case_picking: {
    stationId: 'OUT-L01-01',
    stationWidthFt: 48,
    stationDepthFt: 19,
    robotAisleWidthFt: 8.0,
    operatorZoneDepthFt: 9.0,
    barrierSetbackFt: 0.85,
    conveyorLengthFt: 7.5,
    queueCapacity: 3,
    putWallCubbies: 0,
    throughputPerHr: 220,
  },
  each_picking: {
    stationId: 'OUT-L02-01',
    stationWidthFt: 48,
    stationDepthFt: 18.5,
    robotAisleWidthFt: 7.75,
    operatorZoneDepthFt: 9.0,
    barrierSetbackFt: 0.85,
    conveyorLengthFt: 7.5,
    queueCapacity: 3,
    putWallCubbies: 12,
    throughputPerHr: 540,
  },
};

export const OUTBOUND_PARAM_LIMITS: Readonly<
  Record<OutboundStationKey, OutboundStationParamLimits>
> = {
  pallet_outbound: {
    stationWidthFt: { min: 30, max: 62, step: 1 },
    stationDepthFt: { min: 14, max: 28, step: 0.5 },
    robotAisleWidthFt: { min: 5.5, max: 12, step: 0.25 },
    operatorZoneDepthFt: { min: 4.5, max: 13, step: 0.5 },
    barrierSetbackFt: { min: 0.4, max: 2.0, step: 0.05 },
    conveyorLengthFt: { min: 4.0, max: 12, step: 0.5 },
    queueCapacity: { min: 1, max: 4, step: 1 },
    putWallCubbies: { min: 0, max: 0, step: 1 },
    throughputPerHr: { min: 15, max: 140, step: 5 },
  },
  case_picking: {
    stationWidthFt: { min: 32, max: 64, step: 1 },
    stationDepthFt: { min: 14, max: 28, step: 0.5 },
    robotAisleWidthFt: { min: 5.0, max: 11.5, step: 0.25 },
    operatorZoneDepthFt: { min: 4.5, max: 12, step: 0.5 },
    barrierSetbackFt: { min: 0.4, max: 2.0, step: 0.05 },
    conveyorLengthFt: { min: 4.5, max: 14, step: 0.5 },
    queueCapacity: { min: 1, max: 4, step: 1 },
    putWallCubbies: { min: 0, max: 0, step: 1 },
    throughputPerHr: { min: 60, max: 500, step: 20 },
  },
  each_picking: {
    stationWidthFt: { min: 32, max: 64, step: 1 },
    stationDepthFt: { min: 14, max: 28, step: 0.5 },
    robotAisleWidthFt: { min: 5.0, max: 11.5, step: 0.25 },
    operatorZoneDepthFt: { min: 4.5, max: 12, step: 0.5 },
    barrierSetbackFt: { min: 0.4, max: 2.0, step: 0.05 },
    conveyorLengthFt: { min: 4.5, max: 14, step: 0.5 },
    queueCapacity: { min: 1, max: 4, step: 1 },
    putWallCubbies: { min: 6, max: 16, step: 2 },
    throughputPerHr: { min: 120, max: 1000, step: 30 },
  },
};

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function buildOutboundStationModel(
  key: OutboundStationKey,
  overrides: Partial<OutboundStationParams> = {},
  buildingConfig: TridentStructuralConfig = DEFAULT_TRIDENT_CONFIG,
): OutboundStationModel {
  const bp = OUTBOUND_BLUEPRINTS[key];
  const defaults = DEFAULT_OUTBOUND_PARAMS[key];
  const limits = OUTBOUND_PARAM_LIMITS[key];

  const params: OutboundStationParams = {
    stationId: (overrides.stationId ?? defaults.stationId).trim() || defaults.stationId,
    stationWidthFt: round2(clampParam(overrides.stationWidthFt ?? defaults.stationWidthFt, limits.stationWidthFt)),
    stationDepthFt: round2(clampParam(overrides.stationDepthFt ?? defaults.stationDepthFt, limits.stationDepthFt)),
    robotAisleWidthFt: round2(
      clampParam(overrides.robotAisleWidthFt ?? defaults.robotAisleWidthFt, limits.robotAisleWidthFt),
    ),
    operatorZoneDepthFt: round2(
      clampParam(overrides.operatorZoneDepthFt ?? defaults.operatorZoneDepthFt, limits.operatorZoneDepthFt),
    ),
    barrierSetbackFt: round2(
      clampParam(overrides.barrierSetbackFt ?? defaults.barrierSetbackFt, limits.barrierSetbackFt),
    ),
    conveyorLengthFt: round2(
      clampParam(overrides.conveyorLengthFt ?? defaults.conveyorLengthFt, limits.conveyorLengthFt),
    ),
    queueCapacity: Math.round(clampParam(overrides.queueCapacity ?? defaults.queueCapacity, limits.queueCapacity)),
    putWallCubbies: Math.round(clampParam(overrides.putWallCubbies ?? defaults.putWallCubbies, limits.putWallCubbies)),
    throughputPerHr: Math.round(clampParam(overrides.throughputPerHr ?? defaults.throughputPerHr, limits.throughputPerHr)),
  };

  const pairedRack = buildStorageRackModel(bp.pairedRackFamily);
  const pairedAmr = buildAmrRobotModel(bp.pairedAmrKey);
  const amrRackCompatibility = evaluateAmrToRackCompatibility(pairedAmr, pairedRack, buildingConfig);

  const queuePitchFt = round2(Math.max(pairedRack.params.widthFt + 1.2, 5.2));
  const robotLaneZ = round2(-params.robotAisleWidthFt / 2);

  // Single-lane navigation corridor (zero duplicate parallel travel lanes)
  const navPositions: OutboundNavNodeSpec[] = [];
  const approachX = round2(-((params.queueCapacity + 1) * queuePitchFt));
  navPositions.push({
    id: `${params.stationId}-APP`,
    code: `${params.stationId}-APP`,
    role: 'approach',
    label: 'Station Approach Barcode',
    pos: [approachX, 0.006, robotLaneZ],
    atlasKind: 'intersection',
  });

  for (let i = params.queueCapacity; i >= 1; i -= 1) {
    navPositions.push({
      id: `${params.stationId}-Q0${i}`,
      code: `${params.stationId}-Q0${i}`,
      role: 'queue',
      label: `Single-Lane Queue ${i}`,
      pos: [round2(-i * queuePitchFt), 0.006, robotLaneZ],
      atlasKind: 'travel',
    });
  }

  navPositions.push({
    id: `${params.stationId}-PRES`,
    code: `${params.stationId}-PRES`,
    role: 'presentation',
    label: 'Rack Presentation Barcode',
    pos: [0, 0.006, robotLaneZ],
    atlasKind: 'storage',
  });

  const departureX = round2(Math.max(pairedRack.params.widthFt + 2.8, 7.2));
  navPositions.push({
    id: `${params.stationId}-DEP`,
    code: `${params.stationId}-DEP`,
    role: 'departure',
    label: 'Station Departure Barcode',
    pos: [departureX, 0.006, robotLaneZ],
    atlasKind: 'intersection',
  });

  const { geometry, counts } = buildOutboundStationGeometry(
    key,
    params,
    pairedRack,
    navPositions,
    robotLaneZ,
  );

  // Validation Checks
  const loadedTurningEnvelopeFt = amrRackCompatibility.loadedTurningEnvelopeFt;
  const aisleTurningMarginFt = round2(params.robotAisleWidthFt - loadedTurningEnvelopeFt);
  const operatorBarrierClearanceFt = round2(aisleTurningMarginFt / 2);
  const presentationWindowWidthFt = round2(pairedRack.params.widthFt + 1.1);

  const robotSweepBounds = {
    minZ: round2(robotLaneZ - loadedTurningEnvelopeFt / 2),
    maxZ: round2(robotLaneZ + loadedTurningEnvelopeFt / 2),
  };
  const operatorZoneBounds = {
    minZ: params.barrierSetbackFt,
    maxZ: params.operatorZoneDepthFt,
  };
  const zonesSeparated =
    robotSweepBounds.maxZ < operatorZoneBounds.minZ && operatorBarrierClearanceFt >= 0.25 - 1e-4;

  const singleLaneVerified = navPositions.every((n) => Math.abs(n.pos[2] - robotLaneZ) < 1e-6);
  const halfW = params.stationWidthFt / 2;
  const maxLaneX = Math.max(Math.abs(approachX), Math.abs(departureX));
  const clearCeilingFt = buildingConfig.framework.automationClearHeightFt;
  const maxStationHeightFt = round2(Math.max(9.2, amrRackCompatibility.loadedHeightFt));

  const checks: CompatibilityCheckItem[] = [
    {
      code: 'AMR_RACK_PAIR',
      label: 'Paired Outbound AMR & Rack Compatibility',
      passed: amrRackCompatibility.compatible,
      actual: `${pairedAmr.modelCode} + ${pairedRack.modelCode}`,
      required: 'Valid geometric & payload pair',
    },
    {
      code: 'PRESENTATION_GEOM',
      label: 'Rack Presentation Window & Dock Rail Geometry',
      passed: presentationWindowWidthFt >= pairedRack.params.widthFt + 0.8,
      actual: `${presentationWindowWidthFt.toFixed(2)} ft opening vs ${pairedRack.params.widthFt.toFixed(2)} ft rack`,
      required: '>= +0.80 ft transfer clearance',
    },
    {
      code: 'ROBOT_TURN_CLEAR',
      label: 'Loaded Robot 360° Turning Clearance in Aisle',
      passed: aisleTurningMarginFt >= 0.5 - 1e-4,
      actual: `${params.robotAisleWidthFt.toFixed(2)} ft aisle - ${loadedTurningEnvelopeFt.toFixed(2)} ft loaded Ø = ${aisleTurningMarginFt.toFixed(2)} ft`,
      required: '>= +0.50 ft turning margin',
    },
    {
      code: 'OP_SEPARATION',
      label: 'Operator Circulation & Robot Sweep Separation',
      passed: zonesSeparated && params.barrierSetbackFt >= 0.75 - 1e-4,
      actual: `Sweep maxZ=${robotSweepBounds.maxZ.toFixed(2)} ft vs Op minZ=+${operatorZoneBounds.minZ.toFixed(2)} ft (+${round2(operatorZoneBounds.minZ - robotSweepBounds.maxZ).toFixed(2)} ft gap)`,
      required: 'Non-overlapping + >= 0.25 ft aisle margin + 0.75 ft barrier',
    },
    {
      code: 'OP_CIRCULATION',
      label: 'Operator Circulation & Exception Bay Depth',
      passed: params.operatorZoneDepthFt >= 5.0 - 1e-4,
      actual: `${params.operatorZoneDepthFt.toFixed(2)} ft circulation depth`,
      required: '>= 5.00 ft fulfillment & egress lane',
    },
    {
      code: 'SINGLE_LANE_NAV',
      label: 'Single-Lane Centerline Navigation & Queue Fit',
      passed: singleLaneVerified && maxLaneX <= halfW - 1.5 + 1e-4,
      actual: `Center Z=${robotLaneZ.toFixed(2)} ft, ±${maxLaneX.toFixed(2)} ft vs ±${round2(halfW - 1.5).toFixed(2)} ft`,
      required: '1 centerline lane inside width limit',
    },
    {
      code: 'CEILING_CLEAR',
      label: 'Wrapper / Put-Wall / Loaded Rack Elevation Envelope',
      passed: maxStationHeightFt <= clearCeilingFt,
      actual: `${maxStationHeightFt.toFixed(2)} ft max vs ${clearCeilingFt.toFixed(2)} ft ceiling`,
      required: `<= ${clearCeilingFt.toFixed(2)} ft clear height`,
    },
  ];

  const passed = checks.every((c) => c.passed);
  const failedCodes = checks.filter((c) => !c.passed).map((c) => c.code);
  const validation: OutboundStationValidationReport = {
    passed,
    summary: passed
      ? `VALIDATED — ${bp.levelId} ${params.stationId}: Single-lane Z=${robotLaneZ.toFixed(2)} ft, Loaded Ø ${loadedTurningEnvelopeFt.toFixed(2)} ft (+${aisleTurningMarginFt.toFixed(2)} ft), Op gap +${round2(operatorZoneBounds.minZ - robotSweepBounds.maxZ).toFixed(2)} ft`
      : `CLEARANCE ALERT (${failedCodes.join(', ')}) — Adjust aisle width, circulation depth, or station width`,
    loadedTurningEnvelopeFt,
    aisleTurningMarginFt,
    operatorBarrierClearanceFt,
    presentationWindowWidthFt,
    operatorZoneBounds,
    robotSweepBounds,
    zonesSeparated,
    singleLaneVerified,
    checks,
  };

  return {
    key,
    levelId: bp.levelId,
    modelCode: bp.modelCode,
    name: bp.name,
    subtitle: bp.subtitle,
    validationStatus: 'PRELIMINARY — PENDING MANUFACTURER & SAFETY VALIDATION',
    pairedRackFamily: bp.pairedRackFamily,
    pairedAmrKey: bp.pairedAmrKey,
    pairedRack,
    pairedAmr,
    amrRackCompatibility,
    params,
    limits,
    stationSubsystems: bp.subsystems,
    commonComponents: COMMON_OUTBOUND_COMPONENTS,
    navPositions,
    queuePitchFt,
    robotLaneZ,
    geometry,
    lodCounts: counts,
    validation,
  };
}
