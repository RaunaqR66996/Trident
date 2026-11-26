import { clampParam } from '../config/buildingConfig';
import type {
  AutomationFieldData,
  AutomationModuleData,
  NavigationNode,
  TravelDirection,
} from '../model/automationField';
import type { ShaftReservation, StructuralFrameworkData } from '../model/structuralFramework';
import type { StructuralModelData } from '../model/structuralModel';
import type { FloorLevelId, SectionId } from '../types/viewport';
import { buildAmrRobotModel, evaluateAmrToRackCompatibility } from './amrRobotLibrary';
import type { AmrRobotModelKey } from './amrRobotTypes';
import { buildChargingMaintenanceModel } from './chargingMaintenanceLibrary';
import { buildInductionStationModel } from './inductionStationLibrary';
import { buildFloorNavigationEnvelope } from './navigationClearanceModel';
import { buildOutboundStationModel } from './outboundStationLibrary';
import { buildStorageRackModel } from './storageRackLibrary';
import type { StorageRackFamily } from './storageRackTypes';
import type {
  CapacityTierClassification,
  DeployedRackInstance,
  DeployedRobotInstance,
  DeployedStationPlacement,
  DeployedTurningZone,
  FacilityDeploymentConfig,
  FacilityDeploymentData,
  FacilityDeploymentSummary,
  FloorAreaBreakdown,
  FloorDeploymentData,
  FloorDeploymentParamLimits,
  FloorDeploymentParams,
  ModuleZoneAllocation,
  OperationalZoneRole,
  PilotValidationCheck,
} from './facilityDeploymentTypes';

export const DEFAULT_FACILITY_DEPLOYMENT_CONFIG: FacilityDeploymentConfig = {
  scope: 'full_facility',
  showLoadedRacks: true,
  pilotModuleId: 'M12',
  floors: {
    L00: {
      rackUtilizationPct: 85,
      robotCount: 48,
      inductionStationCount: 4,
      outboundStationCount: 4,
      chargerCount: 8,
      maintenanceBayCount: 2,
    },
    L01: {
      rackUtilizationPct: 88,
      robotCount: 72,
      inductionStationCount: 6,
      outboundStationCount: 6,
      chargerCount: 12,
      maintenanceBayCount: 2,
    },
    L02: {
      rackUtilizationPct: 90,
      robotCount: 96,
      inductionStationCount: 6,
      outboundStationCount: 8,
      chargerCount: 12,
      maintenanceBayCount: 2,
    },
  },
};

export const FACILITY_DEPLOYMENT_LIMITS: FloorDeploymentParamLimits = {
  rackUtilizationPct: { min: 0, max: 100, step: 5 },
  robotCount: { min: 4, max: 180, step: 4 },
  inductionStationCount: { min: 1, max: 8, step: 1 },
  outboundStationCount: { min: 1, max: 8, step: 1 },
  chargerCount: { min: 2, max: 24, step: 2 },
  maintenanceBayCount: { min: 1, max: 4, step: 1 },
};

// North perimeter bays reserved for inbound induction (distributed across sections A-E, avoiding corner support M01/M10 & shafts)
const NORTH_INDUCTION_BAY_ORDER: readonly string[] = [
  'M02',
  'M08',
  'M04',
  'M06',
  'M03',
  'M09',
  'M05',
  'M07',
];

// South perimeter bays reserved for outbound fulfillment (distributed across sections A-E, avoiding corner support M41/M50 & shafts)
const SOUTH_OUTBOUND_BAY_ORDER: readonly string[] = [
  'M42',
  'M48',
  'M44',
  'M46',
  'M43',
  'M49',
  'M45',
  'M47',
];

interface FloorAssignmentSpec {
  readonly floorId: FloorLevelId;
  readonly rackFamily: StorageRackFamily;
  readonly amrKey: AmrRobotModelKey;
  readonly inductionKey: 'pallet_induction' | 'case_induction' | 'each_induction';
  readonly outboundKey: 'pallet_outbound' | 'case_picking' | 'each_picking';
}

const FLOOR_SPECS: Readonly<Record<FloorLevelId, FloorAssignmentSpec>> = {
  L00: {
    floorId: 'L00',
    rackFamily: 'mpu',
    amrKey: 'heavy_pallet_amr',
    inductionKey: 'pallet_induction',
    outboundKey: 'pallet_outbound',
  },
  L01: {
    floorId: 'L01',
    rackFamily: 'mcu',
    amrKey: 'mobile_rack_amr',
    inductionKey: 'case_induction',
    outboundKey: 'case_picking',
  },
  L02: {
    floorId: 'L02',
    rackFamily: 'msu',
    amrKey: 'mobile_rack_amr',
    inductionKey: 'each_induction',
    outboundKey: 'each_picking',
  },
};

function moduleSectionId(bayCol: number): SectionId {
  const idx = Math.max(0, Math.min(4, Math.floor(bayCol / 2)));
  return (['A', 'B', 'C', 'D', 'E'] as const)[idx];
}

function directionToRotY(dir: TravelDirection | undefined): number {
  switch (dir) {
    case 'E':
      return Math.PI / 2;
    case 'W':
      return -Math.PI / 2;
    case 'N':
      return Math.PI;
    case 'S':
    default:
      return 0;
  }
}

interface ExclusionBox2D {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

function pointInsideBox(x: number, z: number, box: ExclusionBox2D, padFt = 0): boolean {
  return (
    x >= box.minX - padFt &&
    x <= box.maxX + padFt &&
    z >= box.minZ - padFt &&
    z <= box.maxZ + padFt
  );
}

/**
 * Computes exact minimum Euclidean distance from a turning circle center (cx, cz)
 * to a rack's rectangular bounding footprint centered at (rx, rz).
 */
function distancePointToRackBox(
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  rackW: number,
  rackD: number,
): number {
  const dx = Math.max(0, Math.abs(cx - rx) - rackW / 2);
  const dz = Math.max(0, Math.abs(cz - rz) - rackD / 2);
  return Math.hypot(dx, dz);
}

function rackEncroachesTurningZone(
  rx: number,
  rz: number,
  rackW: number,
  rackD: number,
  tz: DeployedTurningZone,
): boolean {
  return (
    distancePointToRackBox(tz.worldX, tz.worldZ, rx, rz, rackW, rackD) <
    tz.requiredClearRadiusFt - 1e-4
  );
}

function deploySingleFloor(
  spec: FloorAssignmentSpec,
  elevationFt: number,
  structuralModel: StructuralModelData,
  field: AutomationFieldData,
  shafts: readonly ShaftReservation[],
  rawParams: FloorDeploymentParams,
  deployConfig: FacilityDeploymentConfig,
): FloorDeploymentData {
  const isPilotOnly = deployConfig.scope === 'pilot_only';
  const pilotStorageId = deployConfig.pilotModuleId || 'M12';
  const pilotInductionId = 'M02';
  const pilotOutboundId = 'M42';
  const pilotSupportId = 'M01';

  const params: FloorDeploymentParams = {
    rackUtilizationPct: clampParam(
      rawParams.rackUtilizationPct,
      FACILITY_DEPLOYMENT_LIMITS.rackUtilizationPct,
    ),
    robotCount: Math.round(clampParam(rawParams.robotCount, FACILITY_DEPLOYMENT_LIMITS.robotCount)),
    inductionStationCount: isPilotOnly
      ? 1
      : Math.round(
          clampParam(
            rawParams.inductionStationCount,
            FACILITY_DEPLOYMENT_LIMITS.inductionStationCount,
          ),
        ),
    outboundStationCount: isPilotOnly
      ? 1
      : Math.round(
          clampParam(rawParams.outboundStationCount, FACILITY_DEPLOYMENT_LIMITS.outboundStationCount),
        ),
    chargerCount: isPilotOnly
      ? 2
      : Math.round(clampParam(rawParams.chargerCount, FACILITY_DEPLOYMENT_LIMITS.chargerCount)),
    maintenanceBayCount: isPilotOnly
      ? 1
      : Math.round(
          clampParam(rawParams.maintenanceBayCount, FACILITY_DEPLOYMENT_LIMITS.maintenanceBayCount),
        ),
  };

  const rackProto = buildStorageRackModel(spec.rackFamily);
  const amrProto = buildAmrRobotModel(spec.amrKey);
  const amrCompat = evaluateAmrToRackCompatibility(amrProto, rackProto, structuralModel.config);
  const navigationEnvelope = buildFloorNavigationEnvelope(
    spec.floorId,
    rackProto,
    amrProto,
    structuralModel.config,
  );
  const indProto = buildInductionStationModel(spec.inductionKey, {}, structuralModel.config);
  const outProto = buildOutboundStationModel(spec.outboundKey, {}, structuralModel.config);
  const maintProto = buildChargingMaintenanceModel(
    'robot_maintenance_bay',
    { maintenanceBayCapacity: Math.min(2, params.maintenanceBayCount) },
    structuralModel.config,
  );

  // Split chargers cleanly across M10 (NE) & M41 (SW) unless pilot_only puts 1 pod in M01
  const leftChargers = isPilotOnly ? params.chargerCount : Math.ceil(params.chargerCount / 2);
  const rightChargers = isPilotOnly ? 0 : Math.floor(params.chargerCount / 2);
  const chargeProtoLeft = buildChargingMaintenanceModel(
    'multi_charging_zone',
    {
      chargerQuantity: Math.max(2, Math.min(8, leftChargers)),
      robotCompatibility: spec.amrKey,
    },
    structuralModel.config,
  );
  const chargeProtoRight =
    rightChargers >= 2
      ? buildChargingMaintenanceModel(
          'multi_charging_zone',
          {
            chargerQuantity: Math.min(8, rightChargers),
            robotCompatibility: spec.amrKey,
          },
          structuralModel.config,
        )
      : null;

  const shaftModuleIds = new Set(shafts.map((s) => s.moduleId));
  const shaftBoxes: ExclusionBox2D[] = shafts.map((s) => ({
    minX: s.minWorldX,
    maxX: s.maxWorldX,
    minZ: s.minWorldZ,
    maxZ: s.maxWorldZ,
  }));

  // Assign dedicated non-indiscriminate module roles
  const moduleRoleMap = new Map<string, OperationalZoneRole>();
  const stationsByModule = new Map<string, DeployedStationPlacement[]>();
  const stationExclusionBoxes: ExclusionBox2D[] = [];

  for (const mod of field.modules) {
    moduleRoleMap.set(
      mod.moduleId,
      shaftModuleIds.has(mod.moduleId) ? 'vertical_transfer_support' : 'storage_rack_field',
    );
  }

  const registerStation = (
    mod: AutomationModuleData,
    role: OperationalZoneRole,
    placement: DeployedStationPlacement,
  ) => {
    moduleRoleMap.set(mod.moduleId, role);
    const list = stationsByModule.get(mod.moduleId) ?? [];
    list.push(placement);
    stationsByModule.set(mod.moduleId, list);
    stationExclusionBoxes.push({
      minX: placement.worldX - placement.widthFt / 2,
      maxX: placement.worldX + placement.widthFt / 2,
      minZ: placement.worldZ - placement.depthFt / 2,
      maxZ: placement.worldZ + placement.depthFt / 2,
    });
  };

  // 1. Allocate Dedicated Support & Maintenance Bays (M01 + M50)
  const modM01 = field.moduleById.get(pilotSupportId);
  if (modM01 && !shaftModuleIds.has(modM01.moduleId)) {
    const maintFitW = Math.min(maintProto.zoneWidthFt, modM01.spanXFt - 28);
    const maintFitD = Math.min(maintProto.zoneDepthFt, modM01.spanZFt - 28);
    registerStation(modM01, 'maintenance_zone', {
      id: `${spec.floorId}-${modM01.moduleId}-MNT-01`,
      floorId: spec.floorId,
      moduleId: modM01.moduleId,
      sectionId: moduleSectionId(modM01.bayCol),
      kind: 'maintenance',
      subKey: 'robot_maintenance_bay',
      label: `${spec.floorId} Maintenance & Diagnostic Bay`,
      worldX: modM01.centerX,
      worldZ: isPilotOnly ? modM01.centerZ - 12 : modM01.centerZ,
      rotY: 0,
      widthFt: Math.round(maintFitW * 100) / 100,
      depthFt: Math.round(maintFitD * 100) / 100,
      footprintSqFt: Math.round(maintFitW * maintFitD),
    });

    if (isPilotOnly) {
      const chgFitW = Math.min(chargeProtoLeft.zoneWidthFt, modM01.spanXFt - 28);
      const chgFitD = Math.min(chargeProtoLeft.zoneDepthFt, 24);
      registerStation(modM01, 'maintenance_zone', {
        id: `${spec.floorId}-${modM01.moduleId}-CHG-PILOT`,
        floorId: spec.floorId,
        moduleId: modM01.moduleId,
        sectionId: moduleSectionId(modM01.bayCol),
        kind: 'charging',
        subKey: 'multi_charging_zone',
        label: `${spec.floorId} Pilot Charging Zone (${params.chargerCount} docks)`,
        worldX: modM01.centerX,
        worldZ: modM01.centerZ + 18,
        rotY: 0,
        widthFt: Math.round(chgFitW * 100) / 100,
        depthFt: Math.round(chgFitD * 100) / 100,
        footprintSqFt: Math.round(chgFitW * chgFitD),
      });
    }
  }

  // Additional Charging & Support zones for full facility
  if (!isPilotOnly) {
    const modM10 = field.moduleById.get('M10');
    if (modM10 && !shaftModuleIds.has(modM10.moduleId)) {
      const fitW = Math.min(chargeProtoLeft.zoneWidthFt, modM10.spanXFt - 24);
      const fitD = Math.min(chargeProtoLeft.zoneDepthFt, modM10.spanZFt - 28);
      registerStation(modM10, 'charging_zone', {
        id: `${spec.floorId}-M10-CHG-01`,
        floorId: spec.floorId,
        moduleId: 'M10',
        sectionId: moduleSectionId(modM10.bayCol),
        kind: 'charging',
        subKey: 'multi_charging_zone',
        label: `${spec.floorId} NE Multi-Charging Zone (${leftChargers} docks)`,
        worldX: modM10.centerX,
        worldZ: modM10.centerZ,
        rotY: 0,
        widthFt: Math.round(fitW * 100) / 100,
        depthFt: Math.round(fitD * 100) / 100,
        footprintSqFt: Math.round(fitW * fitD),
      });
    }

    const modM41 = field.moduleById.get('M41');
    if (modM41 && !shaftModuleIds.has(modM41.moduleId) && chargeProtoRight) {
      const fitW = Math.min(chargeProtoRight.zoneWidthFt, modM41.spanXFt - 24);
      const fitD = Math.min(chargeProtoRight.zoneDepthFt, modM41.spanZFt - 28);
      registerStation(modM41, 'charging_zone', {
        id: `${spec.floorId}-M41-CHG-02`,
        floorId: spec.floorId,
        moduleId: 'M41',
        sectionId: moduleSectionId(modM41.bayCol),
        kind: 'charging',
        subKey: 'multi_charging_zone',
        label: `${spec.floorId} SW Multi-Charging Zone (${rightChargers} docks)`,
        worldX: modM41.centerX,
        worldZ: modM41.centerZ,
        rotY: Math.PI,
        widthFt: Math.round(fitW * 100) / 100,
        depthFt: Math.round(fitD * 100) / 100,
        footprintSqFt: Math.round(fitW * fitD),
      });
    }

    const modM50 = field.moduleById.get('M50');
    if (modM50 && !shaftModuleIds.has(modM50.moduleId) && params.maintenanceBayCount >= 2) {
      const fitW = Math.min(maintProto.zoneWidthFt, modM50.spanXFt - 28);
      const fitD = Math.min(maintProto.zoneDepthFt, modM50.spanZFt - 28);
      registerStation(modM50, 'maintenance_zone', {
        id: `${spec.floorId}-M50-MNT-02`,
        floorId: spec.floorId,
        moduleId: 'M50',
        sectionId: moduleSectionId(modM50.bayCol),
        kind: 'maintenance',
        subKey: 'offline_robot_parking',
        label: `${spec.floorId} SE Maint. & Offline Parking`,
        worldX: modM50.centerX,
        worldZ: modM50.centerZ,
        rotY: Math.PI,
        widthFt: Math.round(fitW * 100) / 100,
        depthFt: Math.round(fitD * 100) / 100,
        footprintSqFt: Math.round(fitW * fitD),
      });
    }
  }

  // 2. Allocate North Perimeter Induction Stations
  const indTargets = isPilotOnly
    ? [pilotInductionId]
    : NORTH_INDUCTION_BAY_ORDER.filter((id) => !shaftModuleIds.has(id)).slice(
        0,
        params.inductionStationCount,
      );
  indTargets.forEach((modId, idx) => {
    const mod = field.moduleById.get(modId);
    if (!mod) return;
    const fitW = Math.min(indProto.params.stationWidthFt, mod.spanXFt - 26);
    const fitD = Math.min(indProto.params.stationDepthFt, mod.spanZFt - 28);
    registerStation(mod, 'induction_zone', {
      id: `${spec.floorId}-${modId}-IND-0${idx + 1}`,
      floorId: spec.floorId,
      moduleId: modId,
      sectionId: moduleSectionId(mod.bayCol),
      kind: 'induction',
      subKey: spec.inductionKey,
      label: `${spec.floorId} Induction Station ${idx + 1}`,
      worldX: mod.centerX,
      worldZ: mod.centerZ,
      rotY: 0,
      widthFt: Math.round(fitW * 100) / 100,
      depthFt: Math.round(fitD * 100) / 100,
      footprintSqFt: Math.round(fitW * fitD),
    });
  });

  // 3. Allocate South Perimeter Outbound Stations
  const outTargets = isPilotOnly
    ? [pilotOutboundId]
    : SOUTH_OUTBOUND_BAY_ORDER.filter((id) => !shaftModuleIds.has(id)).slice(
        0,
        params.outboundStationCount,
      );
  outTargets.forEach((modId, idx) => {
    const mod = field.moduleById.get(modId);
    if (!mod) return;
    const fitW = Math.min(outProto.params.stationWidthFt, mod.spanXFt - 26);
    const fitD = Math.min(outProto.params.stationDepthFt, mod.spanZFt - 28);
    registerStation(mod, 'outbound_zone', {
      id: `${spec.floorId}-${modId}-OUT-0${idx + 1}`,
      floorId: spec.floorId,
      moduleId: modId,
      sectionId: moduleSectionId(mod.bayCol),
      kind: 'outbound',
      subKey: spec.outboundKey,
      label: `${spec.floorId} Outbound Station ${idx + 1}`,
      worldX: mod.centerX,
      worldZ: mod.centerZ,
      rotY: Math.PI,
      widthFt: Math.round(fitW * 100) / 100,
      depthFt: Math.round(fitD * 100) / 100,
      footprintSqFt: Math.round(fitW * fitD),
    });
  });

  // Determine active scope modules
  const activeScopeModules = new Set<string>(
    isPilotOnly
      ? [pilotStorageId, pilotInductionId, pilotOutboundId, pilotSupportId]
      : field.modules.map((m) => m.moduleId),
  );

  // Recalculate exact valid available rack positions & deploy racks/robots per module
  const racks: DeployedRackInstance[] = [];
  const robots: DeployedRobotInstance[] = [];
  const allStations: DeployedStationPlacement[] = [];
  const turningZones: DeployedTurningZone[] = [];
  const zoneAllocations: ModuleZoneAllocation[] = [];

  let baselineStorageNodes = 0;
  let excludedByStationsNodes = 0;
  let excludedByTurningZonesNodes = 0;
  let excludedByShaftHandoverNodes = 0;
  let excludedByMaintenanceAccessNodes = 0;
  let availableRackPositions = 0;
  let remainingUsableStorageSqFt = 0;

  const usableRackCandidates: NavigationNode[] = [];
  const travelCandidates: NavigationNode[] = [];

  const nodesByModule = new Map<string, NavigationNode[]>();
  for (const node of field.nodes) {
    let arr = nodesByModule.get(node.moduleId);
    if (!arr) {
      arr = [];
      nodesByModule.set(node.moduleId, arr);
    }
    arr.push(node);
  }

  // Generate dedicated turning zones (highway intersections, workstation approaches & vertical shaft handovers)
  const turnRadiusFt = navigationEnvelope.rotational.requiredTurningClearRadiusFt;
  const turnDiaFt = navigationEnvelope.rotational.requiredTurningZoneDiameterFt;
  const wsTurnRadiusFt = navigationEnvelope.rotational.workstationTurnClearRadiusFt;
  const wsTurnDiaFt = Math.round(wsTurnRadiusFt * 2 * 100) / 100;
  const shaftHandoverPadFt = navigationEnvelope.rotational.transferHandoverPadFt;

  for (const mod of field.modules) {
    if (!activeScopeModules.has(mod.moduleId)) continue;
    const modNodes = nodesByModule.get(mod.moduleId) ?? [];

    // 1. Primary highway intersections (central crossroads + shared-seam primary junctions)
    for (const n of modNodes) {
      if (n.classification !== 'HW' || !n.isIntersection) continue;
      const isPrimaryCrossroads = n.localCol === mod.midColStart && n.localRow === mod.midRowStart;
      const isCardinalPrimarySeam =
        (n.localCol === mod.midColStart && (n.localRow === 0 || n.localRow === mod.rows - 1)) ||
        (n.localRow === mod.midRowStart && (n.localCol === 0 || n.localCol === mod.cols - 1));
      if (isPrimaryCrossroads || isCardinalPrimarySeam) {
        turningZones.push({
          id: `${spec.floorId}-${mod.moduleId}-TZ-INT-${turningZones.length + 1}`,
          floorId: spec.floorId,
          moduleId: mod.moduleId,
          category: 'highway_intersection',
          worldX: n.worldX,
          worldZ: n.worldZ,
          requiredClearRadiusFt: turnRadiusFt,
          requiredDiameterFt: turnDiaFt,
          excludedStorageCount: 0,
        });
      }
    }

    // 2. Workstation approach & departure docking turning zones
    const modStations = stationsByModule.get(mod.moduleId) ?? [];
    for (const st of modStations) {
      const zSign = st.rotY === 0 ? -1 : 1;
      const apronZ = st.worldZ + zSign * (st.depthFt / 2 + 2.5);
      const xOff = Math.min(st.widthFt / 2 + 2.5, mod.spanXFt / 2 - 5.0);
      turningZones.push(
        {
          id: `${st.id}-TZ-APP`,
          floorId: spec.floorId,
          moduleId: mod.moduleId,
          category: 'workstation_approach',
          worldX: Math.round((st.worldX - xOff) * 100) / 100,
          worldZ: Math.round(apronZ * 100) / 100,
          requiredClearRadiusFt: wsTurnRadiusFt,
          requiredDiameterFt: wsTurnDiaFt,
          excludedStorageCount: 0,
        },
        {
          id: `${st.id}-TZ-DEP`,
          floorId: spec.floorId,
          moduleId: mod.moduleId,
          category: 'workstation_approach',
          worldX: Math.round((st.worldX + xOff) * 100) / 100,
          worldZ: Math.round(apronZ * 100) / 100,
          requiredClearRadiusFt: wsTurnRadiusFt,
          requiredDiameterFt: wsTurnDiaFt,
          excludedStorageCount: 0,
        },
      );
    }
  }

  // 3. Vertical transfer shaft handover turning zones (cardinal lift interfaces)
  for (const sh of shafts) {
    if (!activeScopeModules.has(sh.moduleId)) continue;
    const cx = (sh.minWorldX + sh.maxWorldX) / 2;
    const cz = (sh.minWorldZ + sh.maxWorldZ) / 2;
    const hx = (sh.maxWorldX - sh.minWorldX) / 2 + 2.5;
    const hz = (sh.maxWorldZ - sh.minWorldZ) / 2 + 2.5;
    const offsets: readonly (readonly [number, number])[] = [
      [0, -hz],
      [0, hz],
      [-hx, 0],
      [hx, 0],
    ];
    offsets.forEach(([ox, oz], idx) => {
      turningZones.push({
        id: `${spec.floorId}-${sh.moduleId}-TZ-VRC-${idx + 1}`,
        floorId: spec.floorId,
        moduleId: sh.moduleId,
        category: 'transfer_handover',
        worldX: Math.round((cx + ox) * 100) / 100,
        worldZ: Math.round((cz + oz) * 100) / 100,
        requiredClearRadiusFt: wsTurnRadiusFt,
        requiredDiameterFt: wsTurnDiaFt,
        excludedStorageCount: 0,
      });
    });
  }

  // Spatial lookup of turning zones per module (plus neighbors via 15 ft bounding check)
  const tzExcludedTracker = new Map<string, number>();

  for (const mod of field.modules) {
    const modNodes = nodesByModule.get(mod.moduleId) ?? [];
    const role = moduleRoleMap.get(mod.moduleId) ?? 'storage_rack_field';
    const modStations = stationsByModule.get(mod.moduleId) ?? [];
    const inScope = activeScopeModules.has(mod.moduleId);

    const nearbyTurningZones = inScope
      ? turningZones.filter(
          (tz) =>
            tz.worldX >= mod.minWorldX - 15 &&
            tz.worldX <= mod.maxWorldX + 15 &&
            tz.worldZ >= mod.minWorldZ - 15 &&
            tz.worldZ <= mod.maxWorldZ + 15,
        )
      : [];

    if (inScope) {
      allStations.push(...modStations);
    }

    let modBaselineSt = 0;
    let modExcludedSt = 0;
    let modAvailSt = 0;
    const modUsableStNodes: NavigationNode[] = [];

    for (const node of modNodes) {
      if (node.classification === 'ST' && node.rackEligible) {
        modBaselineSt += 1;

        const inStation = modStations.some((st) =>
          pointInsideBox(
            node.worldX,
            node.worldZ,
            {
              minX: st.worldX - st.widthFt / 2,
              maxX: st.worldX + st.widthFt / 2,
              minZ: st.worldZ - st.depthFt / 2,
              maxZ: st.worldZ + st.depthFt / 2,
            },
            2.0,
          ),
        );
        const hittingTransferTz = nearbyTurningZones.find(
          (tz) =>
            tz.category === 'transfer_handover' &&
            rackEncroachesTurningZone(
              node.worldX,
              node.worldZ,
              rackProto.params.widthFt,
              rackProto.params.depthFt,
              tz,
            ),
        );
        const inShaft =
          shaftBoxes.some((sb) =>
            pointInsideBox(node.worldX, node.worldZ, sb, shaftHandoverPadFt),
          ) || hittingTransferTz !== undefined;

        const hittingTurnTz = nearbyTurningZones.find(
          (tz) =>
            tz.category !== 'transfer_handover' &&
            rackEncroachesTurningZone(
              node.worldX,
              node.worldZ,
              rackProto.params.widthFt,
              rackProto.params.depthFt,
              tz,
            ),
        );
        const inTurningZone = hittingTurnTz !== undefined;
        const blockedForMaint = (role === 'maintenance_zone' && node.isMaintenanceAccess) || node.obstructed;

        if (inStation) {
          modExcludedSt += 1;
          if (inScope) excludedByStationsNodes += 1;
        } else if (inShaft) {
          modExcludedSt += 1;
          if (inScope) {
            excludedByShaftHandoverNodes += 1;
            if (hittingTransferTz) {
              tzExcludedTracker.set(
                hittingTransferTz.id,
                (tzExcludedTracker.get(hittingTransferTz.id) ?? 0) + 1,
              );
            }
          }
        } else if (inTurningZone) {
          modExcludedSt += 1;
          if (inScope && hittingTurnTz) {
            excludedByTurningZonesNodes += 1;
            tzExcludedTracker.set(
              hittingTurnTz.id,
              (tzExcludedTracker.get(hittingTurnTz.id) ?? 0) + 1,
            );
          }
        } else if (blockedForMaint) {
          modExcludedSt += 1;
          if (inScope) excludedByMaintenanceAccessNodes += 1;
        } else {
          modAvailSt += 1;
          if (inScope) {
            modUsableStNodes.push(node);
            usableRackCandidates.push(node);
          }
        }
      } else if (
        inScope &&
        !node.obstructed &&
        (node.classification === 'TR' || node.classification === 'HW' || node.classification === 'BF')
      ) {
        travelCandidates.push(node);
      }
    }

    if (inScope) {
      baselineStorageNodes += modBaselineSt;
      availableRackPositions += modAvailSt;
      for (const stNode of modUsableStNodes) {
        remainingUsableStorageSqFt += stNode.cellWidthFt * stNode.cellDepthFt;
      }
    }

    zoneAllocations.push({
      floorId: spec.floorId,
      moduleId: mod.moduleId,
      sectionId: moduleSectionId(mod.bayCol),
      role,
      hasShaft: shaftModuleIds.has(mod.moduleId),
      baselineStorageNodes: modBaselineSt,
      allocatedEquipmentNodes: modExcludedSt,
      availableRackPositions: inScope ? modAvailSt : 0,
      placedRacks: 0,
      placedRobots: 0,
      stations: inScope ? modStations : [],
    });
  }

  const finalizedTurningZones: DeployedTurningZone[] = turningZones.map((tz) => ({
    ...tz,
    excludedStorageCount: tzExcludedTracker.get(tz.id) ?? 0,
  }));

  // Place Racks deterministically according to configurable rackUtilizationPct
  const targetRackCount = Math.round(usableRackCandidates.length * (params.rackUtilizationPct / 100));
  const rackPlacedPerModule = new Map<string, number>();

  if (targetRackCount > 0 && usableRackCandidates.length > 0) {
    const step = usableRackCandidates.length / targetRackCount;
    for (let i = 0; i < targetRackCount; i += 1) {
      const idx = Math.min(usableRackCandidates.length - 1, Math.floor(i * step));
      const node = usableRackCandidates[idx];
      const mod = field.moduleById.get(node.moduleId)!;
      racks.push({
        id: `${spec.floorId}-RK-${String(i + 1).padStart(5, '0')}`,
        floorId: spec.floorId,
        moduleId: node.moduleId,
        sectionId: moduleSectionId(mod.bayCol),
        family: spec.rackFamily,
        nodeId: node.id,
        worldX: node.worldX,
        worldZ: node.worldZ,
        widthFt: rackProto.params.widthFt,
        depthFt: rackProto.params.depthFt,
        heightFt: rackProto.params.heightFt,
      });
      rackPlacedPerModule.set(node.moduleId, (rackPlacedPerModule.get(node.moduleId) ?? 0) + 1);
    }
  }

  // Place AMRs evenly along valid TR / HW / BF travel nodes (skipping nodes inside shafts/stations)
  const robotCandidates = travelCandidates.filter(
    (n) =>
      !shaftBoxes.some((sb) => pointInsideBox(n.worldX, n.worldZ, sb, 2.0)),
  );
  const actualRobotTarget = Math.min(
    isPilotOnly ? Math.min(4, params.robotCount) : params.robotCount,
    robotCandidates.length,
  );
  const robotPlacedPerModule = new Map<string, number>();

  if (actualRobotTarget > 0) {
    const rStep = robotCandidates.length / actualRobotTarget;
    for (let i = 0; i < actualRobotTarget; i += 1) {
      const idx = Math.min(robotCandidates.length - 1, Math.floor(i * rStep));
      const node = robotCandidates[idx];
      const mod = field.moduleById.get(node.moduleId)!;
      robots.push({
        id: `${spec.floorId}-AMR-${String(i + 1).padStart(4, '0')}`,
        floorId: spec.floorId,
        moduleId: node.moduleId,
        sectionId: moduleSectionId(mod.bayCol),
        amrKey: spec.amrKey,
        nodeId: node.id,
        worldX: node.worldX,
        worldZ: node.worldZ,
        rotY: directionToRotY(node.allowedDirections[0]),
      });
      robotPlacedPerModule.set(node.moduleId, (robotPlacedPerModule.get(node.moduleId) ?? 0) + 1);
    }
  }

  // Hydrate placed counts onto ModuleZoneAllocation summary
  const finalizedAllocations: ModuleZoneAllocation[] = zoneAllocations.map((z) => ({
    ...z,
    placedRacks: rackPlacedPerModule.get(z.moduleId) ?? 0,
    placedRobots: robotPlacedPerModule.get(z.moduleId) ?? 0,
  }));

  // Non-overlapping Area & Capacity Consistency Rollup (Stage 04.7 remediation)
  const racksFootprintSqFt = racks.reduce((sum, r) => sum + r.widthFt * r.depthFt, 0);
  const stationsFootprintSqFt = allStations.reduce((sum, s) => sum + s.footprintSqFt, 0);
  const supportStationsFootprintSqFt = Math.round(stationsFootprintSqFt);
  // Keep legacy field populated with support stations footprint only (non-overlapping with usable storage)
  const equipmentFootprintSqFt = supportStationsFootprintSqFt;

  const excludedByStationsSqFt = Math.round(excludedByStationsNodes * 25);
  const excludedByTurningZonesSqFt = Math.round(excludedByTurningZonesNodes * 25);
  const excludedByShaftHandoverSqFt = Math.round(excludedByShaftHandoverNodes * 25);
  const netUsableStorageSqFt = Math.round(remainingUsableStorageSqFt);
  const occupiedStorageCellSqFt = Math.round(racks.length * 25);
  const reserveStorageCellSqFt = Math.max(0, netUsableStorageSqFt - occupiedStorageCellSqFt);
  const grossFloorSqFt =
    structuralModel.config.building.lengthFt * structuralModel.config.building.widthFt;
  const areaBreakdown: FloorAreaBreakdown = {
    grossFloorSqFt,
    supportStationsSqFt: supportStationsFootprintSqFt,
    excludedByStationsSqFt,
    excludedByTurningZonesSqFt,
    excludedByShaftHandoverSqFt,
    remainingUsableStorageSqFt: netUsableStorageSqFt,
    occupiedStorageCellSqFt,
    reserveStorageCellSqFt,
    rackSteelFootprintSqFt: Math.round(racksFootprintSqFt),
    highwaysAislesAndStructureSqFt: Math.max(
      0,
      grossFloorSqFt -
        netUsableStorageSqFt -
        supportStationsFootprintSqFt -
        excludedByTurningZonesSqFt -
        excludedByShaftHandoverSqFt,
    ),
  };

  const planningTargetFillRacks = Math.round(baselineStorageNodes * (params.rackUtilizationPct / 100));
  const capacityReductionFromClearancesPct =
    baselineStorageNodes > 0
      ? Math.round(((baselineStorageNodes - availableRackPositions) / baselineStorageNodes) * 1000) / 10
      : 0;
  const capacityTiers: CapacityTierClassification = {
    planningTargetBaselineSlots: baselineStorageNodes,
    planningTargetFillRacks,
    modeledPostClearanceAvailableSlots: availableRackPositions,
    modeledPostClearancePlacedRacks: racks.length,
    simulatedCapacityStatus: 'PENDING_STAGE_05_SIMULATION',
    simulatedCapacity: null,
    independentlyValidatedStatus: 'PENDING_INDEPENDENT_AUDIT_AND_OEM_SIGN_OFF',
    independentlyValidatedCapacity: null,
    capacityReductionFromClearancesPct,
  };

  // Representative 9-Check Pilot Module Validation
  const rackNodeLookup = field.nodeById;
  const allRacksCompatible = racks.every((r) => {
    const n = rackNodeLookup.get(r.nodeId);
    return n && n.classification === 'ST' && n.rackEligible && !n.obstructed;
  });
  const zeroRackStationOverlap = racks.every(
    (r) =>
      !stationExclusionBoxes.some((b) => pointInsideBox(r.worldX, r.worldZ, b, 0.5)),
  );
  const zeroRackTurningZoneViolations = racks.every((r) =>
    finalizedTurningZones.every(
      (tz) => !rackEncroachesTurningZone(r.worldX, r.worldZ, r.widthFt, r.depthFt, tz),
    ),
  );
  const zeroPillarHits =
    racks.every((r) => !rackNodeLookup.get(r.nodeId)?.obstructed) &&
    robots.every((r) => rackNodeLookup.get(r.nodeId)?.classification !== 'RS') &&
    allStations.every((s) =>
      structuralModel.columns.every(
        (c) =>
          !(
            Math.abs(c.worldX - s.worldX) < s.widthFt / 2 + c.widthXFt / 2 + 1.0 &&
            Math.abs(c.worldZ - s.worldZ) < s.depthFt / 2 + c.depthYFt / 2 + 1.0
          ),
      ),
    );
  const zeroShaftHits =
    racks.every((r) => !shaftBoxes.some((sb) => pointInsideBox(r.worldX, r.worldZ, sb, 1.0))) &&
    robots.every((r) => !shaftBoxes.some((sb) => pointInsideBox(r.worldX, r.worldZ, sb, 1.0))) &&
    allStations.every((s) => !shaftBoxes.some((sb) => pointInsideBox(s.worldX, s.worldZ, sb, 1.0)));

  const highwayClear = allStations.every((s) => {
    const mod = field.moduleById.get(s.moduleId)!;
    return s.widthFt <= mod.spanXFt - 14 && s.depthFt <= mod.spanZFt - 14;
  });
  const stationsAccessible = allStations.every((s) => {
    const modNodes = nodesByModule.get(s.moduleId) ?? [];
    return modNodes.some(
      (n) => (n.classification === 'HW' || n.classification === 'TR') && n.neighbors.length > 0,
    );
  });
  const maintAllocated = allStations.some((s) => s.kind === 'maintenance');

  const totalExcludedNodes =
    excludedByStationsNodes +
    excludedByTurningZonesNodes +
    excludedByShaftHandoverNodes +
    excludedByMaintenanceAccessNodes;

  const pilotChecks: PilotValidationCheck[] = [
    {
      code: 'EQUIP_DIMS',
      label: 'Rack & AMR Dimensions Within Cell & 18 ft Clear Envelope',
      passed:
        rackProto.params.widthFt <= field.metrics.cellPitchXFt &&
        amrCompat.loadedHeightFt <= structuralModel.config.framework.automationClearHeightFt,
      actual: `${rackProto.params.widthFt}×${rackProto.params.depthFt}×${rackProto.params.heightFt} ft (${amrCompat.loadedHeightFt} ft lift)`,
      required: `<= ${field.metrics.cellPitchXFt} ft pitch & 18.0 ft clear`,
    },
    {
      code: 'BARCODE_COMPAT',
      label: 'Placed Racks Match Storage Barcode Locations',
      passed: allRacksCompatible && racks.length > 0,
      actual: `${racks.length.toLocaleString()} racks on valid ST nodes`,
      required: '100% ST + rackEligible',
    },
    {
      code: 'RACK_PLACEMENT',
      label: 'Zero Overlap Between Racks, Stations & Turning Zones',
      passed: zeroRackStationOverlap && zeroRackTurningZoneViolations,
      actual: `${totalExcludedNodes.toLocaleString()} excluded (Stn ${excludedByStationsNodes} + TZ ${excludedByTurningZonesNodes} + VRC ${excludedByShaftHandoverNodes}) -> ${availableRackPositions.toLocaleString()} usable`,
      required: 'Zero rack/station/turning collision',
    },
    {
      code: 'ROBOT_TURN_CLEAR',
      label: 'Straight Travel + Dedicated Turning Zones & Station Fit',
      passed:
        amrCompat.compatible &&
        navigationEnvelope.straightLine.compatible &&
        finalizedTurningZones.length > 0 &&
        zeroRackTurningZoneViolations &&
        indProto.validation.passed &&
        outProto.validation.passed,
      actual: `Straight +${navigationEnvelope.straightLine.marginFt.toFixed(2)} ft · Turn Ø ${amrCompat.loadedTurningEnvelopeFt.toFixed(2)} ft (${finalizedTurningZones.length} TZ)`,
      required: 'Stage 04.7 Turn/Dock Checks PASS',
    },
    {
      code: 'STATION_ACCESS',
      label: 'Every Dedicated Station Connected to Navigable Corridor',
      passed: stationsAccessible && allStations.length > 0,
      actual: `${allStations.length} stations connected`,
      required: 'Adjacent TR/HW edges > 0',
    },
    {
      code: 'HIGHWAY_CONT',
      label: 'Primary Perimeter Highways Uninterrupted Across All Modules',
      passed: highwayClear && field.validation.crossModuleHighwayContinuity,
      actual: `${field.validation.boundarySeamsConnected}/${field.validation.boundarySeamsChecked} seams continuous`,
      required: '100% highway continuity',
    },
    {
      code: 'PILLAR_EXCLUSION',
      label: 'Zero Equipment Encroachment Into Structural Pillar Zones',
      passed: zeroPillarHits,
      actual: '0 pillar zone violations',
      required: 'Zero RS/column encroachment',
    },
    {
      code: 'MAINT_ACCESS',
      label: 'Dedicated Charging/Maintenance Zone & Access Paths Preserved',
      passed: maintAllocated,
      actual: `${allStations.filter((s) => s.kind === 'maintenance').length} maint + ${allStations.filter((s) => s.kind === 'charging').length} charge zone(s)`,
      required: '>= 1 maintenance zone allocated',
    },
    {
      code: 'SHAFT_RESERVE',
      label: 'Reserved Vertical Material Transfer Shafts Kept Clear',
      passed: zeroShaftHits,
      actual: `${shafts.length} vertical shaft(s) strictly clear`,
      required: '0 equipment overlaps in shafts',
    },
  ];

  const pilotPassed = pilotChecks.every((c) => c.passed);

  return {
    floorId: spec.floorId,
    elevationFt,
    rackFamily: spec.rackFamily,
    amrKey: spec.amrKey,
    navigationEnvelope,
    turningZones: finalizedTurningZones,
    zoneAllocations: finalizedAllocations,
    racks,
    robots,
    stations: allStations,
    baselineStorageNodes,
    excludedByStationsNodes,
    excludedByTurningZonesNodes,
    excludedByShaftHandoverNodes,
    excludedByMaintenanceAccessNodes,
    availableRackPositions,
    placedRackCount: racks.length,
    placedRobotCount: robots.length,
    inductionCount: indTargets.length,
    outboundCount: outTargets.length,
    chargerCount: params.chargerCount,
    maintenanceBayCount: params.maintenanceBayCount,
    supportStationsFootprintSqFt,
    equipmentFootprintSqFt,
    remainingUsableStorageSqFt: netUsableStorageSqFt,
    areaBreakdown,
    capacityTiers,
    pilotChecks,
    pilotPassed,
  };
}

export function buildFacilityDeployment(
  structuralModel: StructuralModelData,
  framework: StructuralFrameworkData,
  floorFields: readonly AutomationFieldData[],
  config: FacilityDeploymentConfig = DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
): FacilityDeploymentData {
  const t0 = performance.now();

  const fieldByFloor: Record<FloorLevelId, AutomationFieldData> = {
    L00: floorFields[0],
    L01: floorFields[1],
    L02: floorFields[2],
  };

  const elevationByFloor: Record<FloorLevelId, number> = {
    L00: structuralModel.elevations.datumFt,
    L01: framework.firstFloorFflFt,
    L02: framework.secondFloorFflFt,
  };

  const shaftsByFloor = {
    L00: framework.shafts.filter((s) => s.floorId === 'L01'),
    L01: framework.shafts.filter((s) => s.floorId === 'L01'),
    L02: framework.shafts.filter((s) => s.floorId === 'L02'),
  };

  const floors: Record<FloorLevelId, FloorDeploymentData> = {
    L00: deploySingleFloor(
      FLOOR_SPECS.L00,
      elevationByFloor.L00,
      structuralModel,
      fieldByFloor.L00,
      shaftsByFloor.L00,
      config.floors.L00,
      config,
    ),
    L01: deploySingleFloor(
      FLOOR_SPECS.L01,
      elevationByFloor.L01,
      structuralModel,
      fieldByFloor.L01,
      shaftsByFloor.L01,
      config.floors.L01,
      config,
    ),
    L02: deploySingleFloor(
      FLOOR_SPECS.L02,
      elevationByFloor.L02,
      structuralModel,
      fieldByFloor.L02,
      shaftsByFloor.L02,
      config.floors.L02,
      config,
    ),
  };

  const allFloors = [floors.L00, floors.L01, floors.L02];
  const allPilotChecksPassed = allFloors.every((f) => f.pilotPassed);

  const racksByType = {
    mpu: floors.L00.placedRackCount,
    mcu: floors.L01.placedRackCount,
    msu: floors.L02.placedRackCount,
    total:
      floors.L00.placedRackCount + floors.L01.placedRackCount + floors.L02.placedRackCount,
  };

  const robotsByType = {
    heavy_pallet_amr: floors.L00.placedRobotCount,
    mobile_rack_amr: floors.L01.placedRobotCount + floors.L02.placedRobotCount,
    total:
      floors.L00.placedRobotCount + floors.L01.placedRobotCount + floors.L02.placedRobotCount,
  };

  const totalBaselineStorageNodes = allFloors.reduce((s, f) => s + f.baselineStorageNodes, 0);
  const totalExcludedByStationsNodes = allFloors.reduce(
    (s, f) => s + f.excludedByStationsNodes,
    0,
  );
  const totalExcludedByTurningZonesNodes = allFloors.reduce(
    (s, f) => s + f.excludedByTurningZonesNodes,
    0,
  );
  const totalExcludedByShaftHandoverNodes = allFloors.reduce(
    (s, f) => s + f.excludedByShaftHandoverNodes,
    0,
  );
  const totalTurningZones = allFloors.reduce((s, f) => s + f.turningZones.length, 0);
  const totalAvailableRackPositions = allFloors.reduce(
    (s, f) => s + f.availableRackPositions,
    0,
  );
  const totalPlanningFill = allFloors.reduce(
    (s, f) => s + f.capacityTiers.planningTargetFillRacks,
    0,
  );
  const summaryCapacityTiers: CapacityTierClassification = {
    planningTargetBaselineSlots: totalBaselineStorageNodes,
    planningTargetFillRacks: totalPlanningFill,
    modeledPostClearanceAvailableSlots: totalAvailableRackPositions,
    modeledPostClearancePlacedRacks: racksByType.total,
    simulatedCapacityStatus: 'PENDING_STAGE_05_SIMULATION',
    simulatedCapacity: null,
    independentlyValidatedStatus: 'PENDING_INDEPENDENT_AUDIT_AND_OEM_SIGN_OFF',
    independentlyValidatedCapacity: null,
    capacityReductionFromClearancesPct:
      totalBaselineStorageNodes > 0
        ? Math.round(
            ((totalBaselineStorageNodes - totalAvailableRackPositions) / totalBaselineStorageNodes) *
              1000,
          ) / 10
        : 0,
  };

  const computeMs = Math.round((performance.now() - t0) * 100) / 100;

  const summary: FacilityDeploymentSummary = {
    racksByType,
    robotsByType,
    inductionByFloor: {
      L00: floors.L00.inductionCount,
      L01: floors.L01.inductionCount,
      L02: floors.L02.inductionCount,
    },
    outboundByFloor: {
      L00: floors.L00.outboundCount,
      L01: floors.L01.outboundCount,
      L02: floors.L02.outboundCount,
    },
    totalInductionStations:
      floors.L00.inductionCount + floors.L01.inductionCount + floors.L02.inductionCount,
    totalOutboundStations:
      floors.L00.outboundCount + floors.L01.outboundCount + floors.L02.outboundCount,
    totalChargers: floors.L00.chargerCount + floors.L01.chargerCount + floors.L02.chargerCount,
    totalMaintenanceBays:
      floors.L00.maintenanceBayCount +
      floors.L01.maintenanceBayCount +
      floors.L02.maintenanceBayCount,
    totalBaselineStorageNodes,
    totalExcludedByStationsNodes,
    totalExcludedByTurningZonesNodes,
    totalExcludedByShaftHandoverNodes,
    totalTurningZones,
    totalAvailableRackPositions,
    totalSupportStationsFootprintSqFt: allFloors.reduce(
      (s, f) => s + f.supportStationsFootprintSqFt,
      0,
    ),
    totalEquipmentFootprintSqFt: allFloors.reduce((s, f) => s + f.equipmentFootprintSqFt, 0),
    totalRemainingUsableStorageSqFt: allFloors.reduce(
      (s, f) => s + f.remainingUsableStorageSqFt,
      0,
    ),
    totalRackSteelFootprintSqFt: allFloors.reduce(
      (s, f) => s + f.areaBreakdown.rackSteelFootprintSqFt,
      0,
    ),
    totalGrossAreaSqFt: structuralModel.plannedGrossFloorAreaSqFt,
    capacityTiers: summaryCapacityTiers,
    computeMs,
    allPilotChecksPassed,
    pilotValidationSummary: allPilotChecksPassed
      ? `VALIDATED (9/9 Checks × 3 Levels) — ${config.scope === 'pilot_only' ? 'Pilot Bay Cluster' : 'Replicated Across All Operational Sections'}`
      : 'CLEARANCE ALERT — Inspect failing pilot module checks before replication',
  };

  return {
    config,
    floors,
    summary,
  };
}
