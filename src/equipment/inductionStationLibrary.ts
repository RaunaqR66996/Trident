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
import { buildInductionStationGeometry } from './inductionStationGeometry';
import type {
  InductionNavNodeSpec,
  InductionStationKey,
  InductionStationModel,
  InductionStationParamLimits,
  InductionStationParams,
  InductionStationValidationReport,
} from './inductionStationTypes';

export const INDUCTION_STATION_KEYS: readonly InductionStationKey[] = [
  'pallet_induction',
  'case_induction',
  'each_induction',
];

interface StationBlueprint {
  readonly levelId: FloorLevelId;
  readonly modelCode: string;
  readonly name: string;
  readonly subtitle: string;
  readonly pairedRackFamily: StorageRackFamily;
  readonly pairedAmrKey: AmrRobotModelKey;
}

const STATION_BLUEPRINTS: Readonly<Record<InductionStationKey, StationBlueprint>> = {
  pallet_induction: {
    levelId: 'L00',
    modelCode: 'TRD-IND-L00-PAL-01',
    name: 'L00 — Pallet Induction Station',
    subtitle: 'Full-Pallet Check-Weigh, 3D Cubing & Heavy Pallet AMR Docking',
    pairedRackFamily: 'mpu',
    pairedAmrKey: 'heavy_pallet_amr',
  },
  case_induction: {
    levelId: 'L01',
    modelCode: 'TRD-IND-L01-CAS-01',
    name: 'L01 — Case Replenishment & Induction Station',
    subtitle: 'Inbound Case Conveyor, Inline Dimensioning & MCU Case Rack Transfer',
    pairedRackFamily: 'mcu',
    pairedAmrKey: 'mobile_rack_amr',
  },
  each_induction: {
    levelId: 'L02',
    modelCode: 'TRD-IND-L02-EACH-01',
    name: 'L02 — Each-Item Replenishment & Induction Station',
    subtitle: 'Dual-Tote Decant Put-Bay, Precision Verify Scale & MSU Bin Induction',
    pairedRackFamily: 'msu',
    pairedAmrKey: 'mobile_rack_amr',
  },
};

export const DEFAULT_INDUCTION_PARAMS: Readonly<
  Record<InductionStationKey, InductionStationParams>
> = {
  pallet_induction: {
    stationId: 'IND-L00-01',
    stationWidthFt: 44,
    stationDepthFt: 24.5,
    robotAisleWidthFt: 8.5,
    operatorZoneDepthFt: 8.5,
    barrierSetbackFt: 0.85,
    conveyorLengthFt: 8.0,
    queueCapacity: 2,
    emptyBufferSlots: 2,
    loadedBufferSlots: 2,
    infeedThroughputPerHr: 45,
  },
  case_induction: {
    stationId: 'IND-L01-01',
    stationWidthFt: 48,
    stationDepthFt: 22.5,
    robotAisleWidthFt: 8.0,
    operatorZoneDepthFt: 7.5,
    barrierSetbackFt: 0.85,
    conveyorLengthFt: 7.5,
    queueCapacity: 3,
    emptyBufferSlots: 2,
    loadedBufferSlots: 2,
    infeedThroughputPerHr: 180,
  },
  each_induction: {
    stationId: 'IND-L02-01',
    stationWidthFt: 47,
    stationDepthFt: 22,
    robotAisleWidthFt: 7.75,
    operatorZoneDepthFt: 7.5,
    barrierSetbackFt: 0.85,
    conveyorLengthFt: 7.0,
    queueCapacity: 3,
    emptyBufferSlots: 2,
    loadedBufferSlots: 2,
    infeedThroughputPerHr: 420,
  },
};

export const INDUCTION_PARAM_LIMITS: Readonly<
  Record<InductionStationKey, InductionStationParamLimits>
> = {
  pallet_induction: {
    stationWidthFt: { min: 28, max: 60, step: 1 },
    stationDepthFt: { min: 16, max: 32, step: 0.5 },
    robotAisleWidthFt: { min: 5.5, max: 12, step: 0.25 },
    operatorZoneDepthFt: { min: 4.0, max: 12, step: 0.5 },
    barrierSetbackFt: { min: 0.4, max: 2.0, step: 0.05 },
    conveyorLengthFt: { min: 4.5, max: 14, step: 0.5 },
    queueCapacity: { min: 1, max: 4, step: 1 },
    emptyBufferSlots: { min: 1, max: 3, step: 1 },
    loadedBufferSlots: { min: 1, max: 3, step: 1 },
    infeedThroughputPerHr: { min: 15, max: 120, step: 5 },
  },
  case_induction: {
    stationWidthFt: { min: 28, max: 64, step: 1 },
    stationDepthFt: { min: 15, max: 30, step: 0.5 },
    robotAisleWidthFt: { min: 5.0, max: 11.5, step: 0.25 },
    operatorZoneDepthFt: { min: 4.0, max: 11, step: 0.5 },
    barrierSetbackFt: { min: 0.4, max: 2.0, step: 0.05 },
    conveyorLengthFt: { min: 4.5, max: 14, step: 0.5 },
    queueCapacity: { min: 1, max: 4, step: 1 },
    emptyBufferSlots: { min: 1, max: 3, step: 1 },
    loadedBufferSlots: { min: 1, max: 3, step: 1 },
    infeedThroughputPerHr: { min: 60, max: 450, step: 15 },
  },
  each_induction: {
    stationWidthFt: { min: 28, max: 64, step: 1 },
    stationDepthFt: { min: 15, max: 30, step: 0.5 },
    robotAisleWidthFt: { min: 5.0, max: 11.5, step: 0.25 },
    operatorZoneDepthFt: { min: 4.0, max: 11, step: 0.5 },
    barrierSetbackFt: { min: 0.4, max: 2.0, step: 0.05 },
    conveyorLengthFt: { min: 4.5, max: 14, step: 0.5 },
    queueCapacity: { min: 1, max: 4, step: 1 },
    emptyBufferSlots: { min: 1, max: 3, step: 1 },
    loadedBufferSlots: { min: 1, max: 3, step: 1 },
    infeedThroughputPerHr: { min: 120, max: 900, step: 20 },
  },
};

export const INDUCTION_PHYSICAL_COMPONENTS: readonly string[] = [
  'Operator workstation & anti-fatigue mat',
  'Industrial HMI touchscreen on articulating post',
  'Overhead / pedestal barcode scanner & scan head',
  'Rack docking position with guide rails & wheel stops',
  'Product staging area & inbound unit deck',
  'Pallet / case / tote loading transfer position',
  'Check-weighing scale placeholder & load-cell readout',
  '3D optical dimensioning cubing gantry placeholder',
  'Powered inbound roller conveyor interface',
  'Perimeter steel safety barriers & optical light curtains',
  'Marked operator safe access & egress zone',
  'Dual Emergency Stop (E-Stop) safety buttons',
  'Multi-state 3-tier Andon status indicator tower',
];

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function buildInductionStationModel(
  key: InductionStationKey,
  overrides: Partial<InductionStationParams> = {},
  buildingConfig: TridentStructuralConfig = DEFAULT_TRIDENT_CONFIG,
): InductionStationModel {
  const bp = STATION_BLUEPRINTS[key];
  const defaults = DEFAULT_INDUCTION_PARAMS[key];
  const limits = INDUCTION_PARAM_LIMITS[key];

  const params: InductionStationParams = {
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
    emptyBufferSlots: Math.round(
      clampParam(overrides.emptyBufferSlots ?? defaults.emptyBufferSlots, limits.emptyBufferSlots),
    ),
    loadedBufferSlots: Math.round(
      clampParam(overrides.loadedBufferSlots ?? defaults.loadedBufferSlots, limits.loadedBufferSlots),
    ),
    infeedThroughputPerHr: Math.round(
      clampParam(overrides.infeedThroughputPerHr ?? defaults.infeedThroughputPerHr, limits.infeedThroughputPerHr),
    ),
  };

  const pairedRack = buildStorageRackModel(bp.pairedRackFamily);
  const pairedAmr = buildAmrRobotModel(bp.pairedAmrKey);
  const amrRackCompatibility = evaluateAmrToRackCompatibility(pairedAmr, pairedRack, buildingConfig);

  const queuePitchFt = round2(Math.max(pairedRack.params.widthFt + 1.2, 5.2));
  const robotLaneZ = round2(-params.robotAisleWidthFt / 2);
  const bufferRowZ = round2(-(params.robotAisleWidthFt + pairedRack.params.depthFt / 2 + 1.25));

  const navPositions: InductionNavNodeSpec[] = [];

  // 1. Robot Approach Barcode (upstream entry point on left)
  const approachX = round2(-((params.queueCapacity + 1) * queuePitchFt));
  navPositions.push({
    id: `${params.stationId}-APP`,
    code: `${params.stationId}-APP`,
    role: 'approach',
    label: 'Robot Approach Barcode',
    pos: [approachX, 0.006, robotLaneZ],
    atlasKind: 'intersection',
  });

  // 2. Queue Barcodes (ordered Q0N -> Q01 leading up to presentation dock)
  for (let i = params.queueCapacity; i >= 1; i -= 1) {
    navPositions.push({
      id: `${params.stationId}-Q0${i}`,
      code: `${params.stationId}-Q0${i}`,
      role: 'queue',
      label: `Queue Barcode ${i}`,
      pos: [round2(-i * queuePitchFt), 0.006, robotLaneZ],
      atlasKind: 'travel',
    });
  }

  // 3. Rack Presentation Barcode (operator transfer dock centered at X=0)
  navPositions.push({
    id: `${params.stationId}-PRES`,
    code: `${params.stationId}-PRES`,
    role: 'presentation',
    label: 'Rack Presentation Barcode',
    pos: [0, 0.006, robotLaneZ],
    atlasKind: 'storage',
  });

  // 4. Robot Departure Barcode (downstream exit lane on right)
  const departureX = round2(Math.max(pairedRack.params.widthFt + 2.8, 7.2));
  navPositions.push({
    id: `${params.stationId}-DEP`,
    code: `${params.stationId}-DEP`,
    role: 'departure',
    label: 'Robot Departure Barcode',
    pos: [departureX, 0.006, robotLaneZ],
    atlasKind: 'intersection',
  });

  // 5. Empty Rack Buffer Positions (off-lane staging along left buffer row)
  const bufferPitchX = round2(Math.max(pairedRack.params.widthFt + 1.35, 5.25));
  for (let i = 0; i < params.emptyBufferSlots; i += 1) {
    navPositions.push({
      id: `${params.stationId}-EBUF-0${i + 1}`,
      code: `${params.stationId}-EBUF-0${i + 1}`,
      role: 'empty_buffer',
      label: `Empty Rack Buffer ${i + 1}`,
      pos: [round2(-bufferPitchX * (i + 0.75)), 0.006, bufferRowZ],
      atlasKind: 'buffer',
    });
  }

  // 6. Loaded Rack Buffer Positions (off-lane departure staging along right buffer row)
  for (let i = 0; i < params.loadedBufferSlots; i += 1) {
    navPositions.push({
      id: `${params.stationId}-LBUF-0${i + 1}`,
      code: `${params.stationId}-LBUF-0${i + 1}`,
      role: 'loaded_buffer',
      label: `Loaded Rack Buffer ${i + 1}`,
      pos: [round2(bufferPitchX * (i + 0.75)), 0.006, bufferRowZ],
      atlasKind: 'buffer',
    });
  }

  const { geometry, counts } = buildInductionStationGeometry(
    key,
    params,
    pairedRack,
    pairedAmr,
    navPositions,
    robotLaneZ,
    bufferRowZ,
  );

  // Engineering Validation Checks
  const loadedTurningEnvelopeFt = amrRackCompatibility.loadedTurningEnvelopeFt;
  const aisleTurningMarginFt = round2(params.robotAisleWidthFt - loadedTurningEnvelopeFt);
  const operatorBarrierClearanceFt = round2(aisleTurningMarginFt / 2);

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

  const halfW = params.stationWidthFt / 2;
  const maxLaneX = Math.max(Math.abs(approachX), Math.abs(departureX));
  const bufferFarEdgeZ = bufferRowZ - pairedRack.params.depthFt / 2;
  const minStationRearZ = -(params.stationDepthFt - params.operatorZoneDepthFt);
  const clearCeilingFt = buildingConfig.framework.automationClearHeightFt;
  const maxStationHeightFt = round2(Math.max(9.2, amrRackCompatibility.loadedHeightFt));

  const checks: CompatibilityCheckItem[] = [
    {
      code: 'AMR_RACK_PAIR',
      label: 'Paired AMR & Rack Compatibility',
      passed: amrRackCompatibility.compatible,
      actual: `${pairedAmr.modelCode} + ${pairedRack.modelCode}`,
      required: 'Valid geometric & payload pair',
    },
    {
      code: 'TURN_CLEAR',
      label: 'Loaded Robot 360° Turning Clearance in Aisle',
      passed: aisleTurningMarginFt >= 0.5 - 1e-4,
      actual: `${params.robotAisleWidthFt.toFixed(2)} ft aisle - ${loadedTurningEnvelopeFt.toFixed(2)} ft loaded Ø = ${aisleTurningMarginFt.toFixed(2)} ft`,
      required: '>= +0.50 ft turning margin',
    },
    {
      code: 'OP_SEPARATION',
      label: 'Operator Zone & Robot Sweep Physical Separation',
      passed: zonesSeparated && params.barrierSetbackFt >= 0.75 - 1e-4,
      actual: `Sweep maxZ=${robotSweepBounds.maxZ.toFixed(2)} ft vs Op minZ=+${operatorZoneBounds.minZ.toFixed(2)} ft (+${round2(operatorZoneBounds.minZ - robotSweepBounds.maxZ).toFixed(2)} ft gap)`,
      required: 'Non-overlapping & >= +0.25 ft aisle margin + 0.75 ft barrier',
    },
    {
      code: 'OP_ACCESS_DEPTH',
      label: 'Operator Workstation & Egress Depth',
      passed: params.operatorZoneDepthFt >= 4.5 - 1e-4,
      actual: `${params.operatorZoneDepthFt.toFixed(2)} ft operator depth`,
      required: '>= 4.50 ft ergonomic aisle',
    },
    {
      code: 'QUEUE_FIT',
      label: 'Approach, Queue & Departure Barcodes Within Footprint',
      passed: maxLaneX <= halfW - 1.5 + 1e-4,
      actual: `±${maxLaneX.toFixed(2)} ft span vs ±${round2(halfW - 1.5).toFixed(2)} ft limit`,
      required: 'Fits inside station width margin',
    },
    {
      code: 'BUFFER_FIT',
      label: 'Empty & Loaded Rack Buffers Fit Behind Robot Aisle',
      passed: bufferFarEdgeZ >= minStationRearZ - 1e-4,
      actual: `Buffer edge ${bufferFarEdgeZ.toFixed(2)} ft vs rear limit ${minStationRearZ.toFixed(2)} ft`,
      required: 'Inside station depth envelope',
    },
    {
      code: 'CEILING_CLEAR',
      label: 'Station Gantry & Loaded Elevation Within Automation Envelope',
      passed: maxStationHeightFt <= clearCeilingFt,
      actual: `${maxStationHeightFt.toFixed(2)} ft max vs ${clearCeilingFt.toFixed(2)} ft ceiling`,
      required: `<= ${clearCeilingFt.toFixed(2)} ft clear height`,
    },
  ];

  const passed = checks.every((c) => c.passed);
  const failedCodes = checks.filter((c) => !c.passed).map((c) => c.code);
  const validation: InductionStationValidationReport = {
    passed,
    summary: passed
      ? `VALIDATED — ${bp.levelId} ${params.stationId}: Loaded Ø ${loadedTurningEnvelopeFt.toFixed(2)} ft fits ${params.robotAisleWidthFt.toFixed(2)} ft aisle (+${aisleTurningMarginFt.toFixed(2)} ft), operator gap +${round2(operatorZoneBounds.minZ - robotSweepBounds.maxZ).toFixed(2)} ft`
      : `CLEARANCE ALERT (${failedCodes.join(', ')}) — Adjust aisle width, station width, or queue capacity`,
    loadedTurningEnvelopeFt,
    aisleTurningMarginFt,
    operatorBarrierClearanceFt,
    operatorZoneBounds,
    robotSweepBounds,
    zonesSeparated,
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
    physicalComponents: INDUCTION_PHYSICAL_COMPONENTS,
    navPositions,
    queuePitchFt,
    robotLaneZ,
    bufferRowZ,
    geometry,
    lodCounts: counts,
    validation,
  };
}
