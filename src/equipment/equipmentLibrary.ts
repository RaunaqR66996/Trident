import { clampParam } from '../config/buildingConfig';
import { buildEquipmentLodProfile } from './equipmentGeometry';
import type {
  DimensionLimits,
  DockingInterfaceSpec,
  EquipmentCategory,
  EquipmentDimensions,
  EquipmentPrototypeDefinition,
  EquipmentTypeId,
  RobotLiftSpec,
  UnderRideTunnelSpec,
} from './equipmentTypes';

interface EquipmentBaseSpec {
  readonly id: EquipmentTypeId;
  readonly modelId: string;
  readonly name: string;
  readonly shortCode: string;
  readonly category: EquipmentCategory;
  readonly description: string;
  readonly defaultDimensions: EquipmentDimensions;
  readonly dimensionLimits: DimensionLimits;
  readonly emptyWeightLbs: number;
  readonly maxPayloadLbs: number;
  readonly compatibleNodeTypes: EquipmentPrototypeDefinition['compatibleNodeTypes'];
  readonly compatibleLevels: EquipmentPrototypeDefinition['compatibleLevels'];
  readonly footprintMarginFt: number;
  readonly turningMarginFt: number;
  readonly baseTunnelHeightFt?: number;
  readonly robotLift?: RobotLiftSpec;
}

const VALIDATION_DISCLAIMER = 'PRELIMINARY — PENDING MANUFACTURER VALIDATION' as const;

const EQUIPMENT_BASE_SPECS: Record<EquipmentTypeId, EquipmentBaseSpec> = {
  mpu_pallet_rack: {
    id: 'mpu_pallet_rack',
    modelId: 'EQ-RACK-MPU-01',
    name: 'MPU Pallet Storage Rack',
    shortCode: 'MPU',
    category: 'storage_rack',
    description:
      'Heavy-duty Mobile Pallet Unit transportable rack with reinforced 2-tier pallet decks and open under-ride tunnel for heavy-payload AMRs (L00 Pallet Fulfillment).',
    defaultDimensions: { widthFt: 4.0, depthFt: 4.0, heightFt: 9.5 },
    dimensionLimits: {
      widthFt: { min: 3.4, max: 5.0, step: 0.1 },
      depthFt: { min: 3.4, max: 5.0, step: 0.1 },
      heightFt: { min: 6.0, max: 14.0, step: 0.5 },
    },
    emptyWeightLbs: 220,
    maxPayloadLbs: 2800,
    compatibleNodeTypes: ['ST', 'BF'],
    compatibleLevels: ['L00'],
    footprintMarginFt: 0.4,
    turningMarginFt: 0.8,
    baseTunnelHeightFt: 1.55,
  },
  mcu_case_rack: {
    id: 'mcu_case_rack',
    modelId: 'EQ-RACK-MCU-01',
    name: 'MCU Case Storage Rack',
    shortCode: 'MCU',
    category: 'storage_rack',
    description:
      'Modular Case Unit multi-shelf pod engineered for carton/case fulfillment across L01/L00 with low-profile under-ride docking tunnel.',
    defaultDimensions: { widthFt: 3.8, depthFt: 3.8, heightFt: 8.5 },
    dimensionLimits: {
      widthFt: { min: 3.0, max: 4.6, step: 0.1 },
      depthFt: { min: 3.0, max: 4.6, step: 0.1 },
      heightFt: { min: 5.5, max: 12.0, step: 0.5 },
    },
    emptyWeightLbs: 185,
    maxPayloadLbs: 1400,
    compatibleNodeTypes: ['ST', 'BF'],
    compatibleLevels: ['L01', 'L00'],
    footprintMarginFt: 0.35,
    turningMarginFt: 0.7,
    baseTunnelHeightFt: 1.2,
  },
  msu_each_rack: {
    id: 'msu_each_rack',
    modelId: 'EQ-RACK-MSU-01',
    name: 'MSU Each-Item Storage Rack',
    shortCode: 'MSU',
    category: 'storage_rack',
    description:
      'High-density Mobile Storage Unit with 6-tier cubby dividers for goods-to-person each picking on L02 (lightweight shelf structure).',
    defaultDimensions: { widthFt: 3.5, depthFt: 3.5, heightFt: 8.0 },
    dimensionLimits: {
      widthFt: { min: 2.8, max: 4.4, step: 0.1 },
      depthFt: { min: 2.8, max: 4.4, step: 0.1 },
      heightFt: { min: 5.5, max: 11.0, step: 0.5 },
    },
    emptyWeightLbs: 150,
    maxPayloadLbs: 950,
    compatibleNodeTypes: ['ST', 'BF'],
    compatibleLevels: ['L02', 'L01'],
    footprintMarginFt: 0.3,
    turningMarginFt: 0.65,
    baseTunnelHeightFt: 1.15,
  },
  heavy_pallet_robot: {
    id: 'heavy_pallet_robot',
    modelId: 'EQ-BOT-HPR-01',
    name: 'Heavy-Payload Pallet Robot',
    shortCode: 'HPR',
    category: 'mobile_robot',
    description:
      'Heavy-duty under-ride autonomous lift robot rated for full MPU pallet racks, equipped with rotary hydraulic platen and dual corner LiDARs (L00 Slab-on-Grade).',
    defaultDimensions: { widthFt: 3.1, depthFt: 3.8, heightFt: 1.35 },
    dimensionLimits: {
      widthFt: { min: 2.6, max: 3.8, step: 0.1 },
      depthFt: { min: 3.2, max: 4.6, step: 0.1 },
      heightFt: { min: 1.1, max: 1.8, step: 0.05 },
    },
    emptyWeightLbs: 680,
    maxPayloadLbs: 3500,
    compatibleNodeTypes: ['HW', 'TR', 'ST', 'BF'],
    compatibleLevels: ['L00'],
    footprintMarginFt: 0.4,
    turningMarginFt: 0.7,
    robotLift: {
      platenDiameterFt: 2.1,
      retractedHeightFt: 1.35,
      maxLiftStrokeFt: 0.35,
    },
  },
  rack_transport_robot: {
    id: 'rack_transport_robot',
    modelId: 'EQ-BOT-RTR-01',
    name: 'Rack Transportation Robot',
    shortCode: 'RTR',
    category: 'mobile_robot',
    description:
      'Agile Goods-to-Person autonomous mobile robot with independent turntable lift and compact turning footprint for multi-floor MCU and MSU pods.',
    defaultDimensions: { widthFt: 2.5, depthFt: 3.1, heightFt: 1.02 },
    dimensionLimits: {
      widthFt: { min: 2.1, max: 3.2, step: 0.1 },
      depthFt: { min: 2.6, max: 3.8, step: 0.1 },
      heightFt: { min: 0.85, max: 1.4, step: 0.05 },
    },
    emptyWeightLbs: 340,
    maxPayloadLbs: 2000,
    compatibleNodeTypes: ['HW', 'TR', 'ST', 'BF'],
    compatibleLevels: ['L00', 'L01', 'L02'],
    footprintMarginFt: 0.35,
    turningMarginFt: 0.6,
    robotLift: {
      platenDiameterFt: 1.75,
      retractedHeightFt: 1.02,
      maxLiftStrokeFt: 0.25,
    },
  },
  induction_workstation: {
    id: 'induction_workstation',
    modelId: 'EQ-WS-IND-01',
    name: 'Induction Workstation',
    shortCode: 'IND',
    category: 'workstation',
    description:
      'Goods-to-Person replenishment & decanting induction cell with twin AMR rack presentation docks, overhead barcode arch, and rear roller infeed.',
    defaultDimensions: { widthFt: 7.5, depthFt: 6.5, heightFt: 7.8 },
    dimensionLimits: {
      widthFt: { min: 6.0, max: 10.0, step: 0.25 },
      depthFt: { min: 5.0, max: 8.5, step: 0.25 },
      heightFt: { min: 6.5, max: 10.0, step: 0.25 },
    },
    emptyWeightLbs: 1850,
    maxPayloadLbs: 2500,
    compatibleNodeTypes: ['BF', 'ST'],
    compatibleLevels: ['L00', 'L01', 'L02'],
    footprintMarginFt: 1.0,
    turningMarginFt: 1.5,
  },
  outbound_picking_workstation: {
    id: 'outbound_picking_workstation',
    modelId: 'EQ-WS-PCK-01',
    name: 'Outbound Picking Workstation',
    shortCode: 'PCK',
    category: 'workstation',
    description:
      'High-throughput G2P picking station with put-to-light wall, light-curtain guarded AMR presentation bays, operator console, and outbound takeaway belt.',
    defaultDimensions: { widthFt: 8.0, depthFt: 7.0, heightFt: 8.2 },
    dimensionLimits: {
      widthFt: { min: 6.5, max: 10.5, step: 0.25 },
      depthFt: { min: 5.5, max: 9.0, step: 0.25 },
      heightFt: { min: 6.5, max: 10.5, step: 0.25 },
    },
    emptyWeightLbs: 2100,
    maxPayloadLbs: 2200,
    compatibleNodeTypes: ['BF'],
    compatibleLevels: ['L00', 'L01', 'L02'],
    footprintMarginFt: 1.2,
    turningMarginFt: 1.5,
  },
  automatic_charging_station: {
    id: 'automatic_charging_station',
    modelId: 'EQ-CHG-AUTO-01',
    name: 'Automatic Charging Station',
    shortCode: 'CHG',
    category: 'charging_station',
    description:
      'Floor-mounted DC fast opportunity charger with spring-loaded copper contacts, wheel alignment guides, and protective impact bollards.',
    defaultDimensions: { widthFt: 2.6, depthFt: 2.8, heightFt: 4.8 },
    dimensionLimits: {
      widthFt: { min: 2.0, max: 3.6, step: 0.1 },
      depthFt: { min: 2.2, max: 3.8, step: 0.1 },
      heightFt: { min: 3.8, max: 6.5, step: 0.2 },
    },
    emptyWeightLbs: 420,
    maxPayloadLbs: 0,
    compatibleNodeTypes: ['BF', 'TR'],
    compatibleLevels: ['L00', 'L01', 'L02'],
    footprintMarginFt: 0.6,
    turningMarginFt: 1.0,
  },
};

function buildDockingInterfaces(
  spec: EquipmentBaseSpec,
  dims: EquipmentDimensions,
  tunnel?: UnderRideTunnelSpec,
): readonly DockingInterfaceSpec[] {
  const { widthFt: w, depthFt: d, heightFt: h } = dims;

  switch (spec.id) {
    case 'mpu_pallet_rack':
      return [
        {
          id: `${spec.modelId}-DOCK-LIFT`,
          kind: 'under_chassis_lift_bay',
          label: 'Under-Ride AMR Lift Tunnel',
          localOffsetFt: [0, (tunnel?.clearHeightFt ?? 1.55) / 2, 0],
          direction: [0, -1, 0],
          clearanceBoxFt: [
            tunnel?.clearWidthFt ?? w * 0.8,
            tunnel?.clearHeightFt ?? 1.55,
            d,
          ],
        },
        {
          id: `${spec.modelId}-DOCK-PALLET`,
          kind: 'front_pallet_access',
          label: 'Front/Rear Fork & Station Access',
          localOffsetFt: [0, h * 0.45, d / 2],
          direction: [0, 0, 1],
          clearanceBoxFt: [w * 0.9, h * 0.7, 1.5],
        },
      ];
    case 'mcu_case_rack':
      return [
        {
          id: `${spec.modelId}-DOCK-LIFT`,
          kind: 'under_chassis_lift_bay',
          label: 'Under-Ride AMR Lift Tunnel',
          localOffsetFt: [0, (tunnel?.clearHeightFt ?? 1.2) / 2, 0],
          direction: [0, -1, 0],
          clearanceBoxFt: [
            tunnel?.clearWidthFt ?? w * 0.76,
            tunnel?.clearHeightFt ?? 1.2,
            d,
          ],
        },
        {
          id: `${spec.modelId}-DOCK-FACE`,
          kind: 'dual_face_case_pick',
          label: 'Dual-Face Case Pick Access (+Z / -Z)',
          localOffsetFt: [0, h * 0.5, d / 2],
          direction: [0, 0, 1],
          clearanceBoxFt: [w * 0.88, h * 0.75, 1.2],
        },
      ];
    case 'msu_each_rack':
      return [
        {
          id: `${spec.modelId}-DOCK-LIFT`,
          kind: 'under_chassis_lift_bay',
          label: 'Under-Ride AMR Lift Tunnel',
          localOffsetFt: [0, (tunnel?.clearHeightFt ?? 1.15) / 2, 0],
          direction: [0, -1, 0],
          clearanceBoxFt: [
            tunnel?.clearWidthFt ?? w * 0.77,
            tunnel?.clearHeightFt ?? 1.15,
            d,
          ],
        },
        {
          id: `${spec.modelId}-DOCK-BINS`,
          kind: 'four_face_bin_pick',
          label: '4-Face Cubby Pick Interface',
          localOffsetFt: [0, h * 0.5, d / 2],
          direction: [0, 0, 1],
          clearanceBoxFt: [w * 0.9, h * 0.78, 1.1],
        },
      ];
    case 'heavy_pallet_robot':
    case 'rack_transport_robot':
      return [
        {
          id: `${spec.modelId}-LIFT`,
          kind: 'top_rotary_lift_plate',
          label: 'Top Rotary Lift Platen',
          localOffsetFt: [0, h, 0],
          direction: [0, 1, 0],
          clearanceBoxFt: [w * 0.8, 0.35, w * 0.8],
        },
        {
          id: `${spec.modelId}-CHG`,
          kind: 'rear_charge_contacts',
          label: 'Rear Copper Charge Pads (-Z)',
          localOffsetFt: [0, h * 0.45, -d / 2],
          direction: [0, 0, -1],
          clearanceBoxFt: [w * 0.45, 0.4, 0.6],
        },
        {
          id: `${spec.modelId}-NAV`,
          kind: 'bottom_camera_barcode_reader',
          label: 'Downward Floor Fiducial Reader',
          localOffsetFt: [0, 0.08, 0],
          direction: [0, -1, 0],
          clearanceBoxFt: [0.8, 0.16, 0.8],
        },
      ];
    case 'induction_workstation':
      return [
        {
          id: `${spec.modelId}-BAY`,
          kind: 'dual_rack_presentation_bays',
          label: 'Dual AMR Rack Presentation Bays (+Z)',
          localOffsetFt: [0, 1.5, d / 2 + 1.2],
          direction: [0, 0, 1],
          clearanceBoxFt: [w * 0.85, 3.0, 2.4],
        },
        {
          id: `${spec.modelId}-INFEED`,
          kind: 'inbound_conveyor_infeed',
          label: 'Inbound Carton Conveyor Infeed (-Z)',
          localOffsetFt: [-w * 0.25, 2.8, -d / 2 - 0.5],
          direction: [0, 0, -1],
          clearanceBoxFt: [2.2, 2.0, 1.2],
        },
      ];
    case 'outbound_picking_workstation':
      return [
        {
          id: `${spec.modelId}-PICK`,
          kind: 'rack_pick_window',
          label: 'Guarded AMR Rack Presentation Bays (+Z)',
          localOffsetFt: [0, 1.5, d / 2 + 1.2],
          direction: [0, 0, 1],
          clearanceBoxFt: [w * 0.85, 3.0, 2.4],
        },
        {
          id: `${spec.modelId}-PUTWALL`,
          kind: 'put_wall_tote_rack',
          label: 'Put-to-Light Tote Consolidation Wall',
          localOffsetFt: [w * 0.32, 3.4, -d * 0.32],
          direction: [-1, 0, 0],
          clearanceBoxFt: [1.8, 3.8, 1.4],
        },
        {
          id: `${spec.modelId}-TAKEAWAY`,
          kind: 'outbound_takeaway_belt',
          label: 'Outbound Takeaway Belt (-Z)',
          localOffsetFt: [-w * 0.34, 2.5, -d / 2 - 0.5],
          direction: [0, 0, -1],
          clearanceBoxFt: [2.2, 1.6, 1.2],
        },
      ];
    case 'automatic_charging_station':
      return [
        {
          id: `${spec.modelId}-CONT`,
          kind: 'front_spring_brush_contacts',
          label: 'Spring-Loaded Copper Charge Contacts (+Z)',
          localOffsetFt: [0, 0.68, 0.25],
          direction: [0, 0, 1],
          clearanceBoxFt: [w * 0.6, 0.6, 1.0],
        },
        {
          id: `${spec.modelId}-RAILS`,
          kind: 'floor_alignment_guide_rails',
          label: 'AMR Wheel Alignment Apron',
          localOffsetFt: [0, 0.12, d * 0.32],
          direction: [0, 0, 1],
          clearanceBoxFt: [w * 0.9, 0.35, d * 0.6],
        },
      ];
  }
}

export const EQUIPMENT_TYPE_ORDER: readonly EquipmentTypeId[] = [
  'mpu_pallet_rack',
  'mcu_case_rack',
  'msu_each_rack',
  'heavy_pallet_robot',
  'rack_transport_robot',
  'induction_workstation',
  'outbound_picking_workstation',
  'automatic_charging_station',
];

export const EQUIPMENT_CATEGORY_LABELS: Record<EquipmentPrototypeDefinition['category'], string> = {
  storage_rack: 'Storage Racks',
  mobile_robot: 'Autonomous Mobile Robots',
  workstation: 'G2P Workstations',
  charging_station: 'Power & Charging',
};

/**
 * Constructs a complete, GPU-instanced Equipment Prototype definition with clamped
 * parametric dimensions, derived operating footprint, turning clearance, docking interfaces,
 * and Far / Medium / Close LOD primitive sets.
 */
export function buildEquipmentPrototype(
  id: EquipmentTypeId,
  overrides: Partial<EquipmentDimensions> = {},
): EquipmentPrototypeDefinition {
  const base = EQUIPMENT_BASE_SPECS[id];
  const dims: EquipmentDimensions = {
    widthFt: clampParam(
      overrides.widthFt ?? base.defaultDimensions.widthFt,
      base.dimensionLimits.widthFt,
    ),
    depthFt: clampParam(
      overrides.depthFt ?? base.defaultDimensions.depthFt,
      base.dimensionLimits.depthFt,
    ),
    heightFt: clampParam(
      overrides.heightFt ?? base.defaultDimensions.heightFt,
      base.dimensionLimits.heightFt,
    ),
  };

  const footprintW = Number((dims.widthFt + base.footprintMarginFt).toFixed(2));
  const footprintD = Number((dims.depthFt + base.footprintMarginFt).toFixed(2));
  const diag = Math.hypot(dims.widthFt, dims.depthFt);
  const turningClearanceDiameterFt = Number((diag + base.turningMarginFt).toFixed(2));

  let underRideTunnel: UnderRideTunnelSpec | undefined;
  if (base.category === 'storage_rack') {
    const postDeduct = id === 'msu_each_rack' ? 0.8 : 0.6;
    underRideTunnel = {
      clearWidthFt: Number(Math.max(1.5, dims.widthFt - postDeduct).toFixed(2)),
      clearDepthFt: Number(Math.max(1.8, dims.depthFt - 0.4).toFixed(2)),
      clearHeightFt: Number(
        Math.min(dims.heightFt * 0.35, base.baseTunnelHeightFt ?? 1.2).toFixed(2),
      ),
    };
  }

  const robotLift: RobotLiftSpec | undefined = base.robotLift
    ? {
        ...base.robotLift,
        retractedHeightFt: dims.heightFt,
      }
    : undefined;

  const dockingInterfaces = buildDockingInterfaces(base, dims, underRideTunnel);
  const lodProfile = buildEquipmentLodProfile(
    id,
    dims,
    underRideTunnel,
    robotLift?.platenDiameterFt,
  );

  return {
    id: base.id,
    modelId: base.modelId,
    name: base.name,
    shortCode: base.shortCode,
    category: base.category,
    description: base.description,
    validationStatus: VALIDATION_DISCLAIMER,
    dimensions: dims,
    dimensionLimits: base.dimensionLimits,
    emptyWeightLbs: base.emptyWeightLbs,
    maxPayloadLbs: base.maxPayloadLbs,
    grossMaxWeightLbs: base.emptyWeightLbs + base.maxPayloadLbs,
    operatingFootprintFt: {
      widthFt: footprintW,
      depthFt: footprintD,
      areaSqFt: Number((footprintW * footprintD).toFixed(2)),
    },
    turningClearanceDiameterFt,
    dockingInterfaces,
    compatibleNodeTypes: base.compatibleNodeTypes,
    compatibleLevels: base.compatibleLevels,
    underRideTunnel,
    robotLift,
    lodProfile,
    lodPrimitiveCounts: {
      far: lodProfile.far.length,
      medium: lodProfile.medium.length,
      close: lodProfile.close.length,
    },
  };
}

export const EQUIPMENT_CATALOG_DEFAULTS: Record<EquipmentTypeId, EquipmentPrototypeDefinition> = {
  mpu_pallet_rack: buildEquipmentPrototype('mpu_pallet_rack'),
  mcu_case_rack: buildEquipmentPrototype('mcu_case_rack'),
  msu_each_rack: buildEquipmentPrototype('msu_each_rack'),
  heavy_pallet_robot: buildEquipmentPrototype('heavy_pallet_robot'),
  rack_transport_robot: buildEquipmentPrototype('rack_transport_robot'),
  induction_workstation: buildEquipmentPrototype('induction_workstation'),
  outbound_picking_workstation: buildEquipmentPrototype('outbound_picking_workstation'),
  automatic_charging_station: buildEquipmentPrototype('automatic_charging_station'),
};
