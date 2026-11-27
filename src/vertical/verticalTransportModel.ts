import type { WorldBoundsFt } from '../facility/masterFacilityTypes';
import type {
  ShaftReservation,
  StructuralFrameworkData,
} from '../model/structuralFramework';
import type { StructuralModelData } from '../model/structuralModel';
import type { FloorLevelId } from '../types/viewport';
import {
  DEFAULT_VERTICAL_TRANSPORT_CONFIG,
  VERTICAL_EQUIPMENT_CATALOG,
  VERTICAL_NON_FINALIZED_DISCLAIMER,
  VERTICAL_PRESET_META,
} from './verticalTransportLibrary';
import type {
  FloorInterfaceRecord,
  FloorOpeningRecord,
  VerticalConfigPresetId,
  VerticalEquipmentType,
  VerticalFlowDirection,
  VerticalPathwayGroup,
  VerticalQueueChannelResult,
  VerticalScenarioComparisonRow,
  VerticalTransportAsset,
  VerticalTransportConfig,
  VerticalTransportDemandInputs,
  VerticalTransportModel,
} from './verticalTransportTypes';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function sanitizeConfig(
  partial?: Partial<VerticalTransportConfig>
): VerticalTransportConfig {
  const b = DEFAULT_VERTICAL_TRANSPORT_CONFIG;
  return {
    activePreset: partial?.activePreset ?? b.activePreset,
    downtimeScenario: partial?.downtimeScenario ?? b.downtimeScenario,
    availabilityOverridePct: round2(
      clamp(partial?.availabilityOverridePct ?? b.availabilityOverridePct, 85.0, 99.5)
    ),
    speedScalePct: Math.round(clamp(partial?.speedScalePct ?? b.speedScalePct, 75, 125)),
    bufferScalePct: Math.round(clamp(partial?.bufferScalePct ?? b.bufferScalePct, 50, 200)),
    maintenanceClearanceFt: round2(
      clamp(partial?.maintenanceClearanceFt ?? b.maintenanceClearanceFt, 3.0, 8.0)
    ),
  };
}

function makeBounds(
  cx: number,
  cz: number,
  sx: number,
  sz: number,
  minY: number,
  maxY: number
): WorldBoundsFt {
  return {
    minX: round2(cx - sx / 2),
    maxX: round2(cx + sx / 2),
    minY: round2(minY),
    maxY: round2(maxY),
    minZ: round2(cz - sz / 2),
    maxZ: round2(cz + sz / 2),
  };
}

function overlaps2D(a: WorldBoundsFt, b: WorldBoundsFt, eps = 0.05): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

interface LiftBlueprint {
  equipmentId: string;
  code: string;
  name: string;
  equipmentType: VerticalEquipmentType;
  flowDirection: VerticalFlowDirection;
  pathwayGroup: VerticalPathwayGroup;
  originFloor: FloorLevelId;
  destinationFloor: FloorLevelId;
  servedFloors: FloorLevelId[];
  hostModuleId: string | null;
  offsetX: number;
  offsetZ: number;
  fallbackCenter: [number, number];
  channelKey: string;
  engineeringNote: string;
}

function buildPresetBlueprints(preset: VerticalConfigPresetId): LiftBlueprint[] {
  const base: LiftBlueprint[] = [
    // NORTH INBOUND BANK — Module M13 & M18 (physically separate from Outbound M33/M38)
    {
      equipmentId: 'TRD-VMT-INB-PLT-01',
      code: 'VRC-I1',
      name: 'Inbound Pallet VRC (L00 -> L01)',
      equipmentType: 'vrc',
      flowDirection: 'INBOUND_UP',
      pathwayGroup: 'INBOUND',
      originFloor: 'L00',
      destinationFloor: 'L01',
      servedFloors: ['L00', 'L01'],
      hostModuleId: 'M13',
      offsetX: -5.0,
      offsetZ: -4.0,
      fallbackCenter: [-255, -104],
      channelKey: 'CH_INB_PLT',
      engineeringNote: 'North-West inbound pallet VRC lifting full pallets from Z01/L00 up to L01.',
    },
    {
      equipmentId: 'TRD-VMT-INB-CTN-01',
      code: 'CTN-I1',
      name: 'Inbound Carton Lift (L00 -> L01)',
      equipmentType: 'carton_lift',
      flowDirection: 'INBOUND_UP',
      pathwayGroup: 'INBOUND',
      originFloor: 'L00',
      destinationFloor: 'L01',
      servedFloors: ['L00', 'L01'],
      hostModuleId: 'M13',
      offsetX: 5.0,
      offsetZ: -4.0,
      fallbackCenter: [-245, -104],
      channelKey: 'CH_INB_CASE',
      engineeringNote: 'North-West inbound reciprocating carton lift feeding L01 MCU case buffers.',
    },
    {
      equipmentId: 'TRD-VMT-INB-TOT-01',
      code: 'TOT-I1',
      name: 'Inbound Tote Lift (L00 -> L02)',
      equipmentType: 'tote_lift',
      flowDirection: 'INBOUND_UP',
      pathwayGroup: 'INBOUND',
      originFloor: 'L00',
      destinationFloor: 'L02',
      servedFloors: ['L00', 'L02'],
      hostModuleId: 'M18',
      offsetX: -5.0,
      offsetZ: -4.0,
      fallbackCenter: [245, -104],
      channelKey: 'CH_INB_TOTE',
      engineeringNote: 'North-East dual-carrier lift feeding decanted inventory totes to L02 MSU.',
    },
    {
      equipmentId: 'TRD-VMT-INB-CVC-01',
      code: 'CVC-I1',
      name: 'Inbound Continuous Vertical Conveyor (L00 -> L01/L02)',
      equipmentType: 'continuous_vertical_conveyor',
      flowDirection: 'INBOUND_UP',
      pathwayGroup: 'INBOUND',
      originFloor: 'L00',
      destinationFloor: 'L02',
      servedFloors: ['L00', 'L01', 'L02'],
      hostModuleId: 'M18',
      offsetX: 5.0,
      offsetZ: -4.0,
      fallbackCenter: [255, -104],
      channelKey: 'CH_INB_TOTE',
      engineeringNote: 'High-speed continuous vertical elevator boosting L00->L02 inbound flow.',
    },

    // SOUTH OUTBOUND BANK — Module M33 & M38
    {
      equipmentId: 'TRD-VMT-OUT-PLT-01',
      code: 'PLT-O1',
      name: 'Outbound High-Speed Pallet Lift (L01 -> L00)',
      equipmentType: 'pallet_lift',
      flowDirection: 'OUTBOUND_DOWN',
      pathwayGroup: 'OUTBOUND',
      originFloor: 'L01',
      destinationFloor: 'L00',
      servedFloors: ['L00', 'L01'],
      hostModuleId: 'M33',
      offsetX: -5.0,
      offsetZ: 4.0,
      fallbackCenter: [-255, 104],
      channelKey: 'CH_OUT_PLT',
      engineeringNote: 'South-West heavy pallet lift lowering consolidated pallets toward Z03 outbound.',
    },
    {
      equipmentId: 'TRD-VMT-OUT-CTN-01',
      code: 'CTN-O1',
      name: 'Outbound Case Decline Lift (L01 -> L00)',
      equipmentType: 'carton_lift',
      flowDirection: 'OUTBOUND_DOWN',
      pathwayGroup: 'OUTBOUND',
      originFloor: 'L01',
      destinationFloor: 'L00',
      servedFloors: ['L00', 'L01'],
      hostModuleId: 'M33',
      offsetX: 5.0,
      offsetZ: 4.0,
      fallbackCenter: [-245, 104],
      channelKey: 'CH_OUT_CASE',
      engineeringNote: 'South-West outbound case lift feeding Stream B LTL sliding-shoe sorter.',
    },
    {
      equipmentId: 'TRD-VMT-OUT-CVC-01',
      code: 'CVC-O1',
      name: 'Outbound Tote/Parcel CVC Decline (L02 -> L00)',
      equipmentType: 'continuous_vertical_conveyor',
      flowDirection: 'OUTBOUND_DOWN',
      pathwayGroup: 'OUTBOUND',
      originFloor: 'L02',
      destinationFloor: 'L00',
      servedFloors: ['L00', 'L01', 'L02'],
      hostModuleId: 'M38',
      offsetX: -5.0,
      offsetZ: 4.0,
      fallbackCenter: [245, 104],
      channelKey: 'CH_OUT_TOTE',
      engineeringNote: 'South-East continuous decline elevator discharging picked totes to Stream C.',
    },

    // CENTRAL CORE — Dedicated Bidirectional Service Lift (Bay M25 center, clear of columns)
    {
      equipmentId: 'TRD-VMT-SRV-01',
      code: 'SRV-01',
      name: 'Central Freight & AMR Recovery Service Lift (L00-L02)',
      equipmentType: 'service_lift',
      flowDirection: 'BIDIRECTIONAL_SERVICE',
      pathwayGroup: 'SERVICE',
      originFloor: 'L00',
      destinationFloor: 'L02',
      servedFloors: ['L00', 'L01', 'L02'],
      hostModuleId: 'M25',
      offsetX: 0,
      offsetZ: 0,
      fallbackCenter: [-50, 0],
      channelKey: 'CH_SERVICE',
      engineeringNote: 'Dedicated 6,000 lb service lift moving maintenance carts and disabled AMRs.',
    },
  ];

  if (preset === 'high_throughput_cvc' || preset === 'redundant_n_plus_1') {
    base.push(
      {
        equipmentId: 'TRD-VMT-INB-CVC-02',
        code: 'CVC-I2',
        name: 'Inbound Case Continuous Vertical Conveyor #2 (L00 -> L01)',
        equipmentType: 'continuous_vertical_conveyor',
        flowDirection: 'INBOUND_UP',
        pathwayGroup: 'INBOUND',
        originFloor: 'L00',
        destinationFloor: 'L01',
        servedFloors: ['L00', 'L01'],
        hostModuleId: 'M13',
        offsetX: 5.0,
        offsetZ: 5.0,
        fallbackCenter: [-245, -95],
        channelKey: 'CH_INB_CASE',
        engineeringNote: 'Secondary continuous case elevator boosting L00->L01 induction capacity.',
      },
      {
        equipmentId: 'TRD-VMT-OUT-CVC-02',
        code: 'CVC-O2',
        name: 'Outbound Tote Continuous Decline #2 (L02 -> L00)',
        equipmentType: 'continuous_vertical_conveyor',
        flowDirection: 'OUTBOUND_DOWN',
        pathwayGroup: 'OUTBOUND',
        originFloor: 'L02',
        destinationFloor: 'L00',
        servedFloors: ['L00', 'L02'],
        hostModuleId: 'M38',
        offsetX: 5.0,
        offsetZ: 4.0,
        fallbackCenter: [255, 104],
        channelKey: 'CH_OUT_TOTE',
        engineeringNote: 'Twin continuous decline elevator feeding Z03 Stream C parcel consolidation.',
      }
    );
  }

  if (preset === 'redundant_n_plus_1') {
    base.push(
      {
        equipmentId: 'TRD-VMT-INB-PLT-02',
        code: 'VRC-I2',
        name: 'Inbound Pallet VRC Backup #2 (L00 -> L01)',
        equipmentType: 'vrc',
        flowDirection: 'INBOUND_UP',
        pathwayGroup: 'INBOUND',
        originFloor: 'L00',
        destinationFloor: 'L01',
        servedFloors: ['L00', 'L01'],
        hostModuleId: 'M13',
        offsetX: -5.0,
        offsetZ: 6.0,
        fallbackCenter: [-255, -94],
        channelKey: 'CH_INB_PLT',
        engineeringNote: 'Redundant N+1 inbound pallet VRC maintaining zero stoppage during PM.',
      },
      {
        equipmentId: 'TRD-VMT-OUT-CTN-02',
        code: 'CTN-O2',
        name: 'Outbound Case Decline Lift Backup #2 (L01 -> L00)',
        equipmentType: 'carton_lift',
        flowDirection: 'OUTBOUND_DOWN',
        pathwayGroup: 'OUTBOUND',
        originFloor: 'L01',
        destinationFloor: 'L00',
        servedFloors: ['L00', 'L01'],
        hostModuleId: 'M33',
        offsetX: 5.0,
        offsetZ: -5.0,
        fallbackCenter: [-245, 95],
        channelKey: 'CH_OUT_CASE',
        engineeringNote: 'Redundant N+1 outbound case lift preserving Stream B throughput under fault.',
      }
    );
  }

  return base;
}

function isLiftOfflineInScenario(
  equipmentId: string,
  scenario: VerticalTransportConfig['downtimeScenario']
): boolean {
  switch (scenario) {
    case 'single_inbound_lift_out':
      return equipmentId === 'TRD-VMT-INB-CTN-01';
    case 'single_outbound_lift_out':
      return equipmentId === 'TRD-VMT-OUT-CTN-01' || equipmentId === 'TRD-VMT-OUT-CVC-01';
    case 'pallet_vrc_maintenance':
      return equipmentId === 'TRD-VMT-INB-PLT-01';
    case 'dual_peak_degraded':
      return equipmentId === 'TRD-VMT-INB-CTN-01' || equipmentId === 'TRD-VMT-OUT-CVC-01';
    case 'none':
    default:
      return false;
  }
}

function findShaftByModule(
  framework: StructuralFrameworkData,
  moduleId: string | null,
  floorId: FloorLevelId
): ShaftReservation | null {
  if (!moduleId) return null;
  return (
    framework.shafts.find((s) => s.moduleId === moduleId && s.floorId === floorId) ??
    null
  );
}

/**
 * Generates the Stage 05.2.5 Vertical Material Transportation System linking L00, L01, and L02
 * inside Z02 structural bays & shaft reservations, with preliminary queue modeling and
 * multi-preset downtime comparison.
 */
export function buildVerticalTransportModel(
  structuralModel: StructuralModelData,
  framework: StructuralFrameworkData,
  partialConfig?: Partial<VerticalTransportConfig>,
  demandInputs?: VerticalTransportDemandInputs
): VerticalTransportModel {
  const config = sanitizeConfig(partialConfig);
  const floorElevations: Record<FloorLevelId, number> = {
    L00: structuralModel.elevations.datumFt,
    L01: framework.firstFloorFflFt,
    L02: framework.secondFloorFflFt,
  };

  const evaluatePreset = (presetId: VerticalConfigPresetId) => {
    const blueprints = buildPresetBlueprints(presetId);
    const assets: VerticalTransportAsset[] = [];

    for (const bp of blueprints) {
      const cat = VERTICAL_EQUIPMENT_CATALOG[bp.equipmentType];
      const refL01Shaft = findShaftByModule(framework, bp.hostModuleId, 'L01');
      const refL02Shaft = findShaftByModule(framework, bp.hostModuleId, 'L02');
      const baseCx = refL01Shaft?.centerX ?? bp.fallbackCenter[0];
      const baseCz = refL01Shaft?.centerZ ?? bp.fallbackCenter[1];
      const cx = round2(baseCx + bp.offsetX);
      const cz = round2(baseCz + bp.offsetZ);

      const minElev = Math.min(...bp.servedFloors.map((f) => floorElevations[f]));
      const maxElev = Math.max(...bp.servedFloors.map((f) => floorElevations[f]));
      const travelDistanceFt = round2(maxElev - minElev);

      const speedFpm = cat.defaultSpeedFpm * (config.speedScalePct / 100);
      const speedFps = speedFpm / 60;
      const cycleTimeSec = cat.isContinuous
        ? round2((cat.continuousPitchSec ?? 2.0) * (100 / config.speedScalePct))
        : round2((2 * travelDistanceFt) / Math.max(0.5, speedFps) + cat.defaultLoadUnloadSec);

      const nominalThroughputPerHr = round2(
        (3600 / Math.max(0.5, cycleTimeSec)) * cat.unitsPerCycle
      );
      const offline = isLiftOfflineInScenario(bp.equipmentId, config.downtimeScenario);
      const availabilityPct = offline
        ? 0
        : round2(Math.min(cat.defaultAvailabilityPct, config.availabilityOverridePct));
      const effectiveThroughputPerHr = round2(
        nominalThroughputPerHr * (availabilityPct / 100)
      );
      const bufferCapacity = Math.max(
        1,
        Math.round(cat.defaultBufferCapacity * (config.bufferScalePct / 100))
      );

      const [fpX, fpZ] = cat.shaftFootprintFt;
      const shaftBounds = makeBounds(cx, cz, fpX, fpZ, minElev, maxElev + 10);
      const maintClear = config.maintenanceClearanceFt;
      const maintenanceEnvelopeBounds = makeBounds(
        cx,
        cz,
        fpX + maintClear * 2,
        fpZ + maintClear * 2,
        minElev,
        maxElev + 10
      );

      const floorOpenings: FloorOpeningRecord[] = bp.servedFloors.map((fid) => {
        const elev = floorElevations[fid];
        const refShaft = fid === 'L01' ? refL01Shaft : fid === 'L02' ? refL02Shaft : null;
        const dx = refL01Shaft && refL02Shaft ? Math.abs(refL01Shaft.centerX - refL02Shaft.centerX) : 0;
        const dz = refL01Shaft && refL02Shaft ? Math.abs(refL01Shaft.centerZ - refL02Shaft.centerZ) : 0;
        return {
          floorId: fid,
          elevationFt: elev,
          boundsFt: makeBounds(cx, cz, fpX, fpZ, elev - 0.5, elev + 0.5),
          frameworkShaftId: refShaft?.id ?? null,
          alignmentDeviationFt: round2(Math.hypot(dx, dz)),
        };
      });

      const floorInterfaces: FloorInterfaceRecord[] = bp.servedFloors.map((fid) => {
        const elev = floorElevations[fid];
        let role: FloorInterfaceRecord['role'] = 'LOADING';
        if (bp.flowDirection === 'BIDIRECTIONAL_SERVICE') role = 'SERVICE_DOOR';
        else if (fid === bp.destinationFloor) role = 'UNLOADING';
        return {
          floorId: fid,
          elevationFt: elev,
          role,
          interfaceType: role === 'LOADING' ? cat.loadingInterface : cat.unloadingInterface,
          worldPos: [cx, elev + 1.5, cz],
        };
      });

      assets.push({
        equipmentId: bp.equipmentId,
        code: bp.code,
        name: bp.name,
        equipmentType: bp.equipmentType,
        equipmentTypeLabel: cat.label,
        flowDirection: bp.flowDirection,
        pathwayGroup: bp.pathwayGroup,
        originFloor: bp.originFloor,
        destinationFloor: bp.destinationFloor,
        servedFloors: bp.servedFloors,
        supportedHandlingUnit: cat.supportedHandlingUnit,
        nominalPayloadLb: cat.defaultPayloadLb,
        loadingInterface: cat.loadingInterface,
        unloadingInterface: cat.unloadingInterface,
        travelDistanceFt,
        cycleTimeSec,
        bufferCapacity,
        bufferUnit: cat.bufferUnit,
        availabilityPct,
        nominalThroughputPerHr,
        effectiveThroughputPerHr,
        rateUnit: cat.rateUnit,
        isOfflineInScenario: offline,
        shaftBounds,
        centerWorld: [cx, round2((maxElev + minElev) / 2 + 4), cz],
        floorOpenings,
        floorInterfaces,
        maintenanceEnvelopeBounds,
        hostModuleId: bp.hostModuleId,
        colorHex: cat.colorHex,
        engineeringNote: bp.engineeringNote,
      });
    }

    // Add Horizontal Interface Transfer Conveyors adjacent to M13, M18, M33, M38 so all 7 equipment types exist cleanly
    const xfrCat = VERTICAL_EQUIPMENT_CATALOG.transfer_conveyor;
    const xfrDefs: Array<{
      id: string;
      code: string;
      name: string;
      group: VerticalPathwayGroup;
      floor: FloorLevelId;
      moduleId: string;
      cx: number;
      cz: number;
    }> = [
      {
        id: 'TRD-VMT-XFR-INB-L00',
        code: 'XFR-I0',
        name: 'North Inbound Lift Feed Transfer Conveyor (L00)',
        group: 'INBOUND',
        floor: 'L00',
        moduleId: 'M13',
        cx: -250,
        cz: -120,
      },
      {
        id: 'TRD-VMT-XFR-INB-L01',
        code: 'XFR-I1',
        name: 'North Inbound Discharge Transfer Conveyor (L01)',
        group: 'INBOUND',
        floor: 'L01',
        moduleId: 'M18',
        cx: 250,
        cz: -120,
      },
      {
        id: 'TRD-VMT-XFR-OUT-L01',
        code: 'XFR-O1',
        name: 'South Outbound Case Infeed Transfer Conveyor (L01)',
        group: 'OUTBOUND',
        floor: 'L01',
        moduleId: 'M33',
        cx: -250,
        cz: 120,
      },
      {
        id: 'TRD-VMT-XFR-OUT-L02',
        code: 'XFR-O2',
        name: 'South Outbound Tote CVC Infeed Transfer Conveyor (L02)',
        group: 'OUTBOUND',
        floor: 'L02',
        moduleId: 'M38',
        cx: 250,
        cz: 120,
      },
    ];

    for (const xd of xfrDefs) {
      const elev = floorElevations[xd.floor];
      const [fpX, fpZ] = xfrCat.shaftFootprintFt;
      const bounds = makeBounds(xd.cx, xd.cz, fpX, fpZ, elev, elev + 4);
      const maintBounds = makeBounds(
        xd.cx,
        xd.cz,
        fpX + config.maintenanceClearanceFt * 2,
        fpZ + config.maintenanceClearanceFt * 2,
        elev,
        elev + 4
      );
      const cycleTimeSec = round2((xfrCat.continuousPitchSec ?? 1.5) * (100 / config.speedScalePct));
      const nom = round2(3600 / cycleTimeSec);
      const eff = round2(nom * (xfrCat.defaultAvailabilityPct / 100));

      assets.push({
        equipmentId: xd.id,
        code: xd.code,
        name: xd.name,
        equipmentType: 'transfer_conveyor',
        equipmentTypeLabel: xfrCat.label,
        flowDirection: 'HORIZONTAL_TRANSFER',
        pathwayGroup: xd.group,
        originFloor: xd.floor,
        destinationFloor: xd.floor,
        servedFloors: [xd.floor],
        supportedHandlingUnit: xfrCat.supportedHandlingUnit,
        nominalPayloadLb: xfrCat.defaultPayloadLb,
        loadingInterface: xfrCat.loadingInterface,
        unloadingInterface: xfrCat.unloadingInterface,
        travelDistanceFt: 14,
        cycleTimeSec,
        bufferCapacity: Math.round(xfrCat.defaultBufferCapacity * (config.bufferScalePct / 100)),
        bufferUnit: xfrCat.bufferUnit,
        availabilityPct: xfrCat.defaultAvailabilityPct,
        nominalThroughputPerHr: nom,
        effectiveThroughputPerHr: eff,
        rateUnit: xfrCat.rateUnit,
        isOfflineInScenario: false,
        shaftBounds: bounds,
        centerWorld: [xd.cx, elev + 2, xd.cz],
        floorOpenings: [],
        floorInterfaces: [
          {
            floorId: xd.floor,
            elevationFt: elev,
            role: 'LOADING',
            interfaceType: xfrCat.loadingInterface,
            worldPos: [xd.cx - fpX / 2, elev + 1.5, xd.cz],
          },
          {
            floorId: xd.floor,
            elevationFt: elev,
            role: 'UNLOADING',
            interfaceType: xfrCat.unloadingInterface,
            worldPos: [xd.cx + fpX / 2, elev + 1.5, xd.cz],
          },
        ],
        maintenanceEnvelopeBounds: maintBounds,
        hostModuleId: xd.moduleId,
        colorHex: xfrCat.colorHex,
        engineeringNote: 'Floor-level horizontal link tying AMR P&D buffers into vertical lift mouth.',
      });
    }

    // Channel queueing & capacity calculation using live Inbound/Outbound rates
    const verticalLifts = assets.filter((a) => a.equipmentType !== 'transfer_conveyor');
    const channelSpecs: Array<{
      id: string;
      label: string;
      group: VerticalPathwayGroup;
      unitLabel: string;
      demandPerHr: number;
      filterFn: (a: VerticalTransportAsset) => boolean;
    }> = [
      {
        id: 'CH_INB_PLT',
        label: 'Inbound Pallet (L00 -> L01)',
        group: 'INBOUND',
        unitLabel: 'plt/hr',
        demandPerHr: demandInputs?.inboundPalletsPerHr ?? 45,
        filterFn: (a) => a.pathwayGroup === 'INBOUND' && a.equipmentType === 'vrc',
      },
      {
        id: 'CH_INB_CASE',
        label: 'Inbound Case (L00 -> L01)',
        group: 'INBOUND',
        unitLabel: 'cs/hr',
        demandPerHr: demandInputs?.inboundCasesPerHr ?? 680,
        filterFn: (a) =>
          a.pathwayGroup === 'INBOUND' &&
          a.destinationFloor === 'L01' &&
          (a.equipmentType === 'carton_lift' || a.equipmentType === 'continuous_vertical_conveyor'),
      },
      {
        id: 'CH_INB_TOTE',
        label: 'Inbound Tote/Each (L00 -> L02)',
        group: 'INBOUND',
        unitLabel: 'totes/hr',
        demandPerHr: Math.round((demandInputs?.inboundUnitsPerHr ?? 1800) / 1.5),
        filterFn: (a) =>
          a.pathwayGroup === 'INBOUND' &&
          a.destinationFloor === 'L02' &&
          (a.equipmentType === 'tote_lift' || a.equipmentType === 'continuous_vertical_conveyor'),
      },
      {
        id: 'CH_OUT_PLT',
        label: 'Outbound Pallet (L01 -> L00)',
        group: 'OUTBOUND',
        unitLabel: 'plt/hr',
        demandPerHr: Math.round((demandInputs?.outboundPalletsPerHr ?? 95) * 0.45),
        filterFn: (a) => a.pathwayGroup === 'OUTBOUND' && a.equipmentType === 'pallet_lift',
      },
      {
        id: 'CH_OUT_CASE',
        label: 'Outbound Case (L01 -> L00)',
        group: 'OUTBOUND',
        unitLabel: 'cs/hr',
        demandPerHr: demandInputs?.outboundCasesPerHr ?? 720,
        filterFn: (a) => a.pathwayGroup === 'OUTBOUND' && a.equipmentType === 'carton_lift',
      },
      {
        id: 'CH_OUT_TOTE',
        label: 'Outbound Tote/Parcel (L02 -> L00)',
        group: 'OUTBOUND',
        unitLabel: 'units/hr',
        demandPerHr: demandInputs?.outboundParcelsPerHr ?? 1650,
        filterFn: (a) =>
          a.pathwayGroup === 'OUTBOUND' &&
          a.originFloor === 'L02' &&
          a.equipmentType === 'continuous_vertical_conveyor',
      },
      {
        id: 'CH_SERVICE',
        label: 'Freight & AMR Service (L00<->L02)',
        group: 'SERVICE',
        unitLabel: 'trips/hr',
        demandPerHr: 12,
        filterFn: (a) => a.equipmentType === 'service_lift',
      },
    ];

    const queueChannels: VerticalQueueChannelResult[] = channelSpecs.map((cs) => {
      const lifts = verticalLifts.filter(cs.filterFn);
      const active = lifts.filter((l) => !l.isOfflineInScenario);
      const offline = lifts.filter((l) => l.isOfflineInScenario);
      const nomCap = round2(lifts.reduce((s, l) => s + l.nominalThroughputPerHr, 0));
      const effCap = round2(active.reduce((s, l) => s + l.effectiveThroughputPerHr, 0));
      const totalBuf = lifts.reduce((s, l) => s + l.bufferCapacity, 0);

      const rho = effCap > 0 ? round2(cs.demandPerHr / effCap) : cs.demandPerHr > 0 ? 9.99 : 0;
      // M/M/1-style preliminary queue estimate capped at realistic overload plateau
      const stableRho = Math.min(0.96, rho);
      const avgQueueLengthUnits =
        rho >= 1.0
          ? round2(totalBuf * 1.15)
          : round2((stableRho * stableRho) / Math.max(0.04, 1 - stableRho));
      const avgWaitTimeSec =
        cs.demandPerHr > 0 ? round2((avgQueueLengthUnits / cs.demandPerHr) * 3600) : 0;
      const status: VerticalQueueChannelResult['status'] =
        rho >= 0.98 ? 'SATURATED' : rho >= 0.8 ? 'TIGHT' : 'OK';

      return {
        channelId: cs.id,
        label: cs.label,
        pathwayGroup: cs.group,
        unitLabel: cs.unitLabel,
        demandPerHr: cs.demandPerHr,
        activeLiftCount: active.length,
        offlineLiftCount: offline.length,
        nominalCapacityPerHr: nomCap,
        effectiveCapacityPerHr: effCap,
        utilizationRho: rho,
        avgQueueLengthUnits,
        avgWaitTimeSec,
        totalBufferCapacity: totalBuf,
        bufferSufficient: avgQueueLengthUnits <= totalBuf && rho < 1.0,
        status,
      };
    });

    return { assets, verticalLifts, queueChannels };
  };

  const activeResult = evaluatePreset(config.activePreset);
  const { assets, verticalLifts, queueChannels } = activeResult;
  const transferConveyors = assets.filter((a) => a.equipmentType === 'transfer_conveyor');
  const assetById = new Map<string, VerticalTransportAsset>(
    assets.map((a) => [a.equipmentId, a])
  );

  // Compare all 3 presets under current downtime scenario
  const presetOrder: VerticalConfigPresetId[] = [
    'baseline_balanced',
    'high_throughput_cvc',
    'redundant_n_plus_1',
  ];
  const presetComparisons: VerticalScenarioComparisonRow[] = presetOrder.map((pid) => {
    const evalRes = pid === config.activePreset ? activeResult : evaluatePreset(pid);
    const worstRho = evalRes.queueChannels.reduce(
      (max, c) => Math.max(max, c.utilizationRho),
      0
    );
    const peakQ = evalRes.queueChannels.reduce(
      (max, c) => Math.max(max, c.avgQueueLengthUnits),
      0
    );
    const saturated = evalRes.queueChannels.some((c) => c.status === 'SATURATED');
    const activeLifts = evalRes.verticalLifts.filter((l) => !l.isOfflineInScenario).length;
    const headroomPct = round2(Math.max(-100, (1 - worstRho) * 100));
    const rating: VerticalScenarioComparisonRow['downtimeResilienceRating'] = saturated
      ? 'FAIL'
      : worstRho >= 0.85
        ? 'DEGRADED'
        : 'PASS';

    return {
      presetId: pid,
      label: VERTICAL_PRESET_META[pid].shortLabel,
      totalVerticalLifts: evalRes.verticalLifts.length,
      transferConveyorCount: evalRes.assets.filter(
        (a) => a.equipmentType === 'transfer_conveyor'
      ).length,
      activeLiftsUnderDowntime: activeLifts,
      worstChannelUtilizationRho: round2(worstRho),
      peakQueueUnits: round2(peakQ),
      anyChannelSaturated: saturated,
      estimatedHeadroomPct: headroomPct,
      downtimeResilienceRating: rating,
    };
  });

  // Validation Checks: ID uniqueness, all 7 equipment types present, Inbound/Outbound separation,
  // cross-floor geometric alignment, zero column clashes, and zero shaft overlaps
  const seenIds = new Set<string>();
  let allEquipmentIdsUnique = true;
  for (const a of assets) {
    if (seenIds.has(a.equipmentId)) allEquipmentIdsUnique = false;
    seenIds.add(a.equipmentId);
  }

  const presentTypes = new Set(assets.map((a) => a.equipmentType));
  const allSevenTypes: VerticalEquipmentType[] = [
    'vrc',
    'pallet_lift',
    'carton_lift',
    'tote_lift',
    'continuous_vertical_conveyor',
    'transfer_conveyor',
    'service_lift',
  ];
  const allSevenEquipmentTypesPresent = allSevenTypes.every((t) => presentTypes.has(t));

  const inboundLifts = verticalLifts.filter((a) => a.pathwayGroup === 'INBOUND');
  const outboundLifts = verticalLifts.filter((a) => a.pathwayGroup === 'OUTBOUND');
  const inboundOutboundSeparated =
    inboundLifts.length > 0 &&
    outboundLifts.length > 0 &&
    inboundLifts.every((i) => i.shaftBounds.maxZ < 0) &&
    outboundLifts.every((o) => o.shaftBounds.minZ > 0);

  let maxAlignmentDeviationFt = 0;
  for (const lift of verticalLifts) {
    for (const op of lift.floorOpenings) {
      if (op.alignmentDeviationFt > maxAlignmentDeviationFt) {
        maxAlignmentDeviationFt = op.alignmentDeviationFt;
      }
      // Also confirm each floor opening X/Z matches shaftBounds identically across L00/L01/L02
      const dx = Math.abs(op.boundsFt.minX - lift.shaftBounds.minX);
      const dz = Math.abs(op.boundsFt.minZ - lift.shaftBounds.minZ);
      maxAlignmentDeviationFt = Math.max(maxAlignmentDeviationFt, round2(Math.hypot(dx, dz)));
    }
  }

  const columnClashIds: string[] = [];
  for (const asset of assets) {
    for (const col of structuralModel.columns) {
      const colBounds: WorldBoundsFt = {
        minX: col.worldX - col.widthXFt / 2,
        maxX: col.worldX + col.widthXFt / 2,
        minY: col.baseElevationFt,
        maxY: col.topElevationFt,
        minZ: col.worldZ - col.depthYFt / 2,
        maxZ: col.worldZ + col.depthYFt / 2,
      };
      if (overlaps2D(asset.shaftBounds, colBounds)) {
        columnClashIds.push(`${asset.equipmentId}::${col.id}`);
      }
    }
  }

  const shaftOverlapPairs: Array<readonly [string, string]> = [];
  for (let i = 0; i < assets.length; i += 1) {
    for (let j = i + 1; j < assets.length; j += 1) {
      if (
        overlaps2D(assets[i].shaftBounds, assets[j].shaftBounds) &&
        assets[i].servedFloors.some((f) => assets[j].servedFloors.includes(f))
      ) {
        shaftOverlapPairs.push([assets[i].equipmentId, assets[j].equipmentId]);
      }
    }
  }

  const validation = {
    allEquipmentIdsUnique,
    allSevenEquipmentTypesPresent,
    inboundOutboundSeparated,
    crossFloorShaftAlignmentValid: maxAlignmentDeviationFt <= 0.1,
    maxAlignmentDeviationFt,
    zeroColumnClashes: columnClashIds.length === 0,
    columnClashIds,
    zeroShaftOverlaps: shaftOverlapPairs.length === 0,
    shaftOverlapPairs,
    allValid: false,
  };
  validation.allValid =
    validation.allEquipmentIdsUnique &&
    validation.allSevenEquipmentTypesPresent &&
    validation.inboundOutboundSeparated &&
    validation.crossFloorShaftAlignmentValid &&
    validation.zeroColumnClashes &&
    validation.zeroShaftOverlaps;

  const activePresetSummary = presetComparisons.find(
    (p) => p.presetId === config.activePreset
  )!;

  return {
    config,
    catalog: VERTICAL_EQUIPMENT_CATALOG,
    assets,
    assetById,
    verticalLifts,
    transferConveyors,
    queueChannels,
    presetComparisons,
    summary: {
      totalAssets: assets.length,
      verticalLiftCount: verticalLifts.length,
      activeLiftCount: activePresetSummary.activeLiftsUnderDowntime,
      offlineLiftCount: verticalLifts.length - activePresetSummary.activeLiftsUnderDowntime,
      transferConveyorCount: transferConveyors.length,
      inboundLiftCount: inboundLifts.length,
      outboundLiftCount: outboundLifts.length,
      serviceLiftCount: verticalLifts.filter((a) => a.pathwayGroup === 'SERVICE').length,
      totalFloorOpenings: verticalLifts.reduce((s, l) => s + l.floorOpenings.length, 0),
      worstChannelUtilizationRho: activePresetSummary.worstChannelUtilizationRho,
      peakQueueUnits: activePresetSummary.peakQueueUnits,
      isLiftCountFinalized: false,
      nonFinalizedDisclaimer: VERTICAL_NON_FINALIZED_DISCLAIMER,
    },
    validation,
  };
}
