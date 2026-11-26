import { clampParam, type TridentStructuralConfig } from '../config/buildingConfig';
import { computeDerivedNavigationMetrics } from '../model/automationField';
import type { FloorLevelId } from '../types/viewport';
import { buildStorageRackLodGeometry } from './storageRackGeometry';
import type {
  RackGridCompatibilityReport,
  RackGridValidationCheck,
  StorageRackFamily,
  StorageRackModel,
  StorageRackParamLimits,
  StorageRackParams,
} from './storageRackTypes';

export const STORAGE_RACK_FAMILIES: readonly StorageRackFamily[] = ['mpu', 'mcu', 'msu'];

interface RackFamilyBlueprint {
  readonly family: StorageRackFamily;
  readonly equipmentTypeId: StorageRackModel['equipmentTypeId'];
  readonly modelCode: string;
  readonly name: string;
  readonly designatedLevel: FloorLevelId;
  readonly compatibleLevels: readonly FloorLevelId[];
  readonly defaultParams: StorageRackParams;
  readonly limits: StorageRackParamLimits;
  readonly minGroundClearanceFt: number;
  readonly footprintMarginFt: number;
  readonly mechanicalFeatures: readonly string[];
}

const VALIDATION_STATUS = 'PRELIMINARY — PENDING MANUFACTURER & STRUCTURAL VALIDATION' as const;

const RACK_BLUEPRINTS: Record<StorageRackFamily, RackFamilyBlueprint> = {
  mpu: {
    family: 'mpu',
    equipmentTypeId: 'mpu_pallet_rack',
    modelCode: 'TRD-RACK-MPU-400',
    name: 'MPU Heavy-Duty Pallet Storage Rack',
    designatedLevel: 'L00',
    compatibleLevels: ['L00'],
    defaultParams: {
      rackId: 'TRD-L00-MPU-0001',
      widthFt: 4.0,
      depthFt: 4.0,
      heightFt: 8.5,
      shelfCount: 2,
      compartmentsPerShelf: 1,
      emptyWeightLbs: 380,
      assumedPayloadLbs: 2600,
      groundClearanceFt: 1.55,
    },
    limits: {
      widthFt: { min: 3.4, max: 5.0, step: 0.1 },
      depthFt: { min: 3.4, max: 5.0, step: 0.1 },
      heightFt: { min: 5.5, max: 18.0, step: 0.5 },
      shelfCount: { min: 1, max: 3, step: 1 },
      compartmentsPerShelf: { min: 1, max: 2, step: 1 },
      emptyWeightLbs: { min: 220, max: 800, step: 10 },
      assumedPayloadLbs: { min: 800, max: 4000, step: 50 },
      groundClearanceFt: { min: 1.1, max: 2.2, step: 0.05 },
    },
    minGroundClearanceFt: 1.45,
    footprintMarginFt: 0.4,
    mechanicalFeatures: [
      'Heavy-duty perimeter steel support frame & reinforced leg anchor shoes',
      'Slotted galvanized pallet deck with longitudinal load stringers',
      '4 corner L-stop pallet retention brackets & front/rear lip stops',
      'Underside heavy rotary robot lifting receptor plate + guide pins',
      '4-way hardwood GMA pallet deck & stretch-wrapped carton payload',
    ],
  },
  mcu: {
    family: 'mcu',
    equipmentTypeId: 'mcu_case_rack',
    modelCode: 'TRD-RACK-MCU-380',
    name: 'MCU Multi-Level Case Storage Rack',
    designatedLevel: 'L01',
    compatibleLevels: ['L01', 'L00'],
    defaultParams: {
      rackId: 'TRD-L01-MCU-0001',
      widthFt: 3.8,
      depthFt: 3.8,
      heightFt: 8.0,
      shelfCount: 4,
      compartmentsPerShelf: 2,
      emptyWeightLbs: 245,
      assumedPayloadLbs: 1450,
      groundClearanceFt: 1.25,
    },
    limits: {
      widthFt: { min: 3.0, max: 4.8, step: 0.1 },
      depthFt: { min: 3.0, max: 4.8, step: 0.1 },
      heightFt: { min: 5.0, max: 16.0, step: 0.5 },
      shelfCount: { min: 2, max: 6, step: 1 },
      compartmentsPerShelf: { min: 1, max: 4, step: 1 },
      emptyWeightLbs: { min: 140, max: 500, step: 5 },
      assumedPayloadLbs: { min: 400, max: 2500, step: 25 },
      groundClearanceFt: { min: 0.9, max: 1.9, step: 0.05 },
    },
    minGroundClearanceFt: 1.12,
    footprintMarginFt: 0.35,
    mechanicalFeatures: [
      'Cold-formed structural corner uprights & diagonal X-bracing',
      'Adjustable stepped horizontal case support beams & galvanized pans',
      'Configurable multi-compartment vertical bay dividers',
      'Underside AMR lifting receptor plate with chamfered guide blocks',
      'Multi-tier corrugated shipping case inventory representation',
    ],
  },
  msu: {
    family: 'msu',
    equipmentTypeId: 'msu_each_rack',
    modelCode: 'TRD-RACK-MSU-350',
    name: 'MSU Multi-Level Each-Item Storage Rack',
    designatedLevel: 'L02',
    compatibleLevels: ['L02', 'L01'],
    defaultParams: {
      rackId: 'TRD-L02-MSU-0001',
      widthFt: 3.6,
      depthFt: 3.6,
      heightFt: 7.8,
      shelfCount: 6,
      compartmentsPerShelf: 4,
      emptyWeightLbs: 195,
      assumedPayloadLbs: 920,
      groundClearanceFt: 1.18,
    },
    limits: {
      widthFt: { min: 2.8, max: 4.6, step: 0.1 },
      depthFt: { min: 2.8, max: 4.6, step: 0.1 },
      heightFt: { min: 5.0, max: 14.0, step: 0.5 },
      shelfCount: { min: 3, max: 8, step: 1 },
      compartmentsPerShelf: { min: 2, max: 6, step: 1 },
      emptyWeightLbs: { min: 100, max: 400, step: 5 },
      assumedPayloadLbs: { min: 250, max: 1800, step: 25 },
      groundClearanceFt: { min: 0.9, max: 1.8, step: 0.05 },
    },
    minGroundClearanceFt: 1.1,
    footprintMarginFt: 0.3,
    mechanicalFeatures: [
      'Lightweight modular structural frame with side wire-retainer rods',
      '6-tier each-pick steel shelf trays with front/rear stop lips',
      'Configurable vertical compartment dividers for dense SKU cubbies',
      'Per-compartment address labels (A1..F4) on front shelf beams',
      'Color-coded pick bins & underside AMR lifting receptor plate',
    ],
  },
};

export const DEFAULT_RACK_PARAMS: Record<StorageRackFamily, StorageRackParams> = {
  mpu: { ...RACK_BLUEPRINTS.mpu.defaultParams },
  mcu: { ...RACK_BLUEPRINTS.mcu.defaultParams },
  msu: { ...RACK_BLUEPRINTS.msu.defaultParams },
};

/**
 * Builds a complete, GPU-instanced Storage Rack prototype with clamped parameters,
 * operating footprint, empty vs loaded turning envelopes, under-ride tunnel geometry,
 * and 3-tier Far / Medium / Close LOD meshes.
 */
export function buildStorageRackModel(
  family: StorageRackFamily,
  overrides: Partial<StorageRackParams> = {},
): StorageRackModel {
  const bp = RACK_BLUEPRINTS[family];
  const d = bp.defaultParams;
  const lim = bp.limits;

  const params: StorageRackParams = {
    rackId: (overrides.rackId?.trim() || d.rackId).toUpperCase(),
    widthFt: clampParam(overrides.widthFt ?? d.widthFt, lim.widthFt),
    depthFt: clampParam(overrides.depthFt ?? d.depthFt, lim.depthFt),
    heightFt: clampParam(overrides.heightFt ?? d.heightFt, lim.heightFt),
    shelfCount: Math.round(clampParam(overrides.shelfCount ?? d.shelfCount, lim.shelfCount)),
    compartmentsPerShelf: Math.round(
      clampParam(
        overrides.compartmentsPerShelf ?? d.compartmentsPerShelf,
        lim.compartmentsPerShelf,
      ),
    ),
    emptyWeightLbs: clampParam(overrides.emptyWeightLbs ?? d.emptyWeightLbs, lim.emptyWeightLbs),
    assumedPayloadLbs: clampParam(
      overrides.assumedPayloadLbs ?? d.assumedPayloadLbs,
      lim.assumedPayloadLbs,
    ),
    groundClearanceFt: clampParam(
      overrides.groundClearanceFt ?? d.groundClearanceFt,
      lim.groundClearanceFt,
    ),
  };

  const footprintW = Number((params.widthFt + bp.footprintMarginFt).toFixed(2));
  const footprintD = Number((params.depthFt + bp.footprintMarginFt).toFixed(2));
  const emptyDiag = Math.hypot(params.widthFt, params.depthFt);
  const emptyTurningEnvelopeFt = Number((emptyDiag + 0.5).toFixed(2));
  // Loaded turning accounts for nominal overhang & AMR dynamic swing clearance
  const overhangAllowance = family === 'mpu' ? 0.25 : 0.15;
  const loadedTurningEnvelopeFt = Number(
    (Math.hypot(params.widthFt + overhangAllowance, params.depthFt + overhangAllowance) + 0.65).toFixed(2),
  );

  const postDeduct = family === 'mpu' ? 0.6 : family === 'mcu' ? 0.5 : 0.45;
  const postW = family === 'mpu' ? 0.24 : family === 'mcu' ? 0.18 : 0.14;
  const clearWidthFt = Number(Math.max(1.5, params.widthFt - postDeduct).toFixed(2));
  const clearDepthFt = Number(Math.max(1.8, params.depthFt - 2 * postW).toFixed(2));
  const openPassThroughDepthFt = Number(params.depthFt.toFixed(2));
  const liftReceptorWidthFt =
    family === 'mpu'
      ? Number(Math.min(2.5, Math.max(1.5, params.widthFt - 0.85)).toFixed(2))
      : Number((Math.min(params.widthFt, params.depthFt) * 0.58).toFixed(2));
  const liftReceptorDepthFt =
    family === 'mpu'
      ? Number(Math.min(3.25, Math.max(2.0, params.depthFt - 0.72)).toFixed(2))
      : Number((Math.min(params.widthFt, params.depthFt) * 0.58).toFixed(2));
  const underRideTunnelFt = {
    clearWidthFt,
    clearDepthFt,
    openPassThroughDepthFt,
    clearHeightFt: Number(params.groundClearanceFt.toFixed(2)),
    entryMode: 'open_ended_z_axis' as const,
    liftReceptorWidthFt,
    liftReceptorDepthFt,
  };

  const geometry = buildStorageRackLodGeometry(family, params);

  return {
    family,
    equipmentTypeId: bp.equipmentTypeId,
    modelCode: bp.modelCode,
    name: bp.name,
    designatedLevel: bp.designatedLevel,
    compatibleLevels: bp.compatibleLevels,
    compatibleNodeTypes: ['ST', 'BF'],
    validationStatus: VALIDATION_STATUS,
    params,
    limits: lim,
    totalCompartments: params.shelfCount * params.compartmentsPerShelf,
    grossLoadedWeightLbs: Math.round(params.emptyWeightLbs + params.assumedPayloadLbs),
    operatingFootprintFt: {
      widthFt: footprintW,
      depthFt: footprintD,
      areaSqFt: Number((footprintW * footprintD).toFixed(2)),
    },
    emptyTurningEnvelopeFt,
    loadedTurningEnvelopeFt,
    underRideTunnelFt,
    mechanicalFeatures: bp.mechanicalFeatures,
    geometry,
    lodCounts: {
      empty: {
        far: geometry.far.length,
        medium: geometry.medium.length,
        close: geometry.close.length,
      },
      loaded: {
        far: geometry.far.length + geometry.inventoryFar.length,
        medium: geometry.medium.length + geometry.inventoryMedium.length,
        close: geometry.close.length + geometry.inventoryClose.length,
      },
    },
  };
}

/**
 * Validates geometric and clearance compatibility of a parametric StorageRackModel
 * against the active Phase 01 navigation storage barcode cell grid & facility height envelope.
 */
export function validateRackAgainstStorageGrid(
  rack: StorageRackModel,
  config: TridentStructuralConfig,
): RackGridCompatibilityReport {
  const bp = RACK_BLUEPRINTS[rack.family];
  const metrics = computeDerivedNavigationMetrics(config);
  const { rackClearanceFt, loadedTurningDiameterFt } = config.navigation;
  const { automationClearHeightFt } = config.framework;

  const reqX = Number((rack.params.widthFt + rackClearanceFt).toFixed(2));
  const reqZ = Number((rack.params.depthFt + rackClearanceFt).toFixed(2));
  const clearanceMarginXFt = Number((metrics.cellPitchXFt - rack.params.widthFt).toFixed(2));
  const clearanceMarginZFt = Number((metrics.cellPitchZFt - rack.params.depthFt).toFixed(2));

  const cellXPass = reqX <= metrics.cellPitchXFt + 1e-4;
  const cellZPass = reqZ <= metrics.cellPitchZFt + 1e-4;
  const footprintPass =
    rack.operatingFootprintFt.widthFt <= metrics.cellPitchXFt + 1e-4 &&
    rack.operatingFootprintFt.depthFt <= metrics.cellPitchZFt + 1e-4;
  const turningLimit = Number((loadedTurningDiameterFt + 1.2).toFixed(2));
  const turningPass = rack.loadedTurningEnvelopeFt <= turningLimit + 1e-4;
  const heightWithLift = Number((rack.params.heightFt + 0.5).toFixed(2));
  const clearHeightPass = heightWithLift <= automationClearHeightFt + 1e-4;
  const groundClearPass = rack.params.groundClearanceFt >= bp.minGroundClearanceFt - 1e-4;

  const checks: RackGridValidationCheck[] = [
    {
      code: 'CELL_X',
      label: 'X Width + Inter-Rack Clearance vs Storage Cell',
      passed: cellXPass,
      severity: cellXPass ? 'pass' : 'fail',
      actual: `${reqX.toFixed(2)} ft (${rack.params.widthFt.toFixed(1)}+${rackClearanceFt.toFixed(1)})`,
      limit: `<= ${metrics.cellPitchXFt.toFixed(2)} ft`,
    },
    {
      code: 'CELL_Z',
      label: 'Z Depth + Inter-Rack Clearance vs Storage Cell',
      passed: cellZPass,
      severity: cellZPass ? 'pass' : 'fail',
      actual: `${reqZ.toFixed(2)} ft (${rack.params.depthFt.toFixed(1)}+${rackClearanceFt.toFixed(1)})`,
      limit: `<= ${metrics.cellPitchZFt.toFixed(2)} ft`,
    },
    {
      code: 'FOOTPRINT',
      label: 'Operating Footprint Inside Storage Barcode Pad',
      passed: footprintPass,
      severity: footprintPass ? 'pass' : 'fail',
      actual: `${rack.operatingFootprintFt.widthFt.toFixed(2)} × ${rack.operatingFootprintFt.depthFt.toFixed(2)} ft`,
      limit: `<= ${metrics.cellPitchXFt.toFixed(2)} × ${metrics.cellPitchZFt.toFixed(2)} ft`,
    },
    {
      code: 'TURNING',
      label: 'Loaded Turning Envelope vs Corridor Margin',
      passed: turningPass,
      severity: turningPass ? 'pass' : 'fail',
      actual: `${rack.loadedTurningEnvelopeFt.toFixed(2)} ft`,
      limit: `<= ${turningLimit.toFixed(2)} ft`,
    },
    {
      code: 'CLEAR_H',
      label: 'Rack Height + Lift Margin Inside Clear Height',
      passed: clearHeightPass,
      severity: clearHeightPass ? 'pass' : 'fail',
      actual: `${heightWithLift.toFixed(2)} ft`,
      limit: `<= ${automationClearHeightFt.toFixed(1)} ft`,
    },
    {
      code: 'GROUND_CLR',
      label: 'Under-Ride Ground Clearance for AMR Docking',
      passed: groundClearPass,
      severity: groundClearPass ? 'pass' : 'fail',
      actual: `${rack.params.groundClearanceFt.toFixed(2)} ft`,
      limit: `>= ${bp.minGroundClearanceFt.toFixed(2)} ft`,
    },
  ];

  const compatible = checks.every((c) => c.passed);
  const summary = compatible
    ? `${rack.params.rackId} clears ${metrics.cellPitchXFt.toFixed(1)}×${metrics.cellPitchZFt.toFixed(1)} ft ST/BF barcode grid (${clearanceMarginXFt.toFixed(2)} ft X / ${clearanceMarginZFt.toFixed(2)} ft Z margin).`
    : `${rack.params.rackId} has ${checks.filter((c) => !c.passed).length} geometric clash(es) against storage barcode grid.`;

  return {
    rackId: rack.params.rackId,
    family: rack.family,
    compatible,
    cellPitchXFt: metrics.cellPitchXFt,
    cellPitchZFt: metrics.cellPitchZFt,
    clearanceMarginXFt,
    clearanceMarginZFt,
    summary,
    checks,
  };
}
