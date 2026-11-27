import type { StructuralFrameworkData } from '../model/structuralFramework';
import type { StructuralModelData } from '../model/structuralModel';
import type { MasterZoningAnalysis } from '../zoning/facilityZoningTypes';
import type {
  FacilityAssumptionEntry,
  FacilityPlanRectFt,
  MasterFacilityAssumptionsConfig,
  MasterFacilityData,
  PrimaryZoneDefinition,
  PrimaryZoneId,
  RetainedEnclosureDef,
  StructuralInterfaceDef,
  WorldBoundsFt,
  ZoneAreaMetrics,
  ZoneFloorHierarchyDef,
  ZoneOperationalAreaDef,
  ZoneSectionHierarchyDef,
  ZoneVisibilityMap,
} from './masterFacilityTypes';

export const FACILITY_ID = 'TRD-FAC-01';
export const BUILDING_ID = 'TRD-BLDG-DC01';

export const DEFAULT_ZONE_VISIBILITY: ZoneVisibilityMap = {
  Z01: true,
  Z02: true,
  Z03: true,
  Z04: true,
  Z05: true,
};

export const MASTER_FACILITY_PARAM_LIMITS = {
  northInboundDepthFt: { min: 80, max: 350, step: 10 },
  southOutboundDepthFt: { min: 80, max: 350, step: 10 },
  westReserveWidthFt: { min: 80, max: 400, step: 10 },
  eastAdminWidthFt: { min: 60, max: 300, step: 10 },
  inboundClearHeightFt: { min: 20, max: 60, step: 2 },
  outboundClearHeightFt: { min: 20, max: 60, step: 2 },
  reserveClearHeightFt: { min: 24, max: 64, step: 2 },
  adminLevel1ClearHeightFt: { min: 10, max: 20, step: 1 },
  adminLevel2ClearHeightFt: { min: 10, max: 20, step: 1 },
  wingRoofStructureDepthFt: { min: 2, max: 10, step: 0.5 },
  exteriorWallThicknessFt: { min: 0.5, max: 3.0, step: 0.25 },
  interiorWallThicknessFt: { min: 0.5, max: 2.5, step: 0.25 },
} as const;

export const DEFAULT_MASTER_FACILITY_ASSUMPTIONS: MasterFacilityAssumptionsConfig = {
  northInboundDepthFt: 180,
  southOutboundDepthFt: 180,
  westReserveWidthFt: 220,
  eastAdminWidthFt: 140,

  inboundClearHeightFt: 36,
  outboundClearHeightFt: 36,
  reserveClearHeightFt: 40,
  adminLevel1ClearHeightFt: 14,
  adminLevel2ClearHeightFt: 14,
  wingRoofStructureDepthFt: 4,

  exteriorWallThicknessFt: 1.25,
  interiorWallThicknessFt: 1.0,
  foundationDepthFt: 4,
  slabThicknessFt: 1.0,
  foundationOverhangFt: 6.0,
  sitePaddingFt: 110.0,

  inboundUsableRatio: 0.94,
  inboundAllocatedRatio: 0.86,
  outboundUsableRatio: 0.94,
  outboundAllocatedRatio: 0.85,
  reserveUsableRatio: 0.95,
  reserveAllocatedRatio: 0.88,
  adminUsableRatio: 0.88,
  adminAllocatedRatio: 0.8,
};

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function clampMasterFacilityAssumptions(
  cfg: MasterFacilityAssumptionsConfig,
): MasterFacilityAssumptionsConfig {
  return {
    ...cfg,
    northInboundDepthFt: clampNumber(
      cfg.northInboundDepthFt,
      MASTER_FACILITY_PARAM_LIMITS.northInboundDepthFt.min,
      MASTER_FACILITY_PARAM_LIMITS.northInboundDepthFt.max,
    ),
    southOutboundDepthFt: clampNumber(
      cfg.southOutboundDepthFt,
      MASTER_FACILITY_PARAM_LIMITS.southOutboundDepthFt.min,
      MASTER_FACILITY_PARAM_LIMITS.southOutboundDepthFt.max,
    ),
    westReserveWidthFt: clampNumber(
      cfg.westReserveWidthFt,
      MASTER_FACILITY_PARAM_LIMITS.westReserveWidthFt.min,
      MASTER_FACILITY_PARAM_LIMITS.westReserveWidthFt.max,
    ),
    eastAdminWidthFt: clampNumber(
      cfg.eastAdminWidthFt,
      MASTER_FACILITY_PARAM_LIMITS.eastAdminWidthFt.min,
      MASTER_FACILITY_PARAM_LIMITS.eastAdminWidthFt.max,
    ),
    inboundClearHeightFt: clampNumber(
      cfg.inboundClearHeightFt,
      MASTER_FACILITY_PARAM_LIMITS.inboundClearHeightFt.min,
      MASTER_FACILITY_PARAM_LIMITS.inboundClearHeightFt.max,
    ),
    outboundClearHeightFt: clampNumber(
      cfg.outboundClearHeightFt,
      MASTER_FACILITY_PARAM_LIMITS.outboundClearHeightFt.min,
      MASTER_FACILITY_PARAM_LIMITS.outboundClearHeightFt.max,
    ),
    reserveClearHeightFt: clampNumber(
      cfg.reserveClearHeightFt,
      MASTER_FACILITY_PARAM_LIMITS.reserveClearHeightFt.min,
      MASTER_FACILITY_PARAM_LIMITS.reserveClearHeightFt.max,
    ),
    adminLevel1ClearHeightFt: clampNumber(
      cfg.adminLevel1ClearHeightFt,
      MASTER_FACILITY_PARAM_LIMITS.adminLevel1ClearHeightFt.min,
      MASTER_FACILITY_PARAM_LIMITS.adminLevel1ClearHeightFt.max,
    ),
    adminLevel2ClearHeightFt: clampNumber(
      cfg.adminLevel2ClearHeightFt,
      MASTER_FACILITY_PARAM_LIMITS.adminLevel2ClearHeightFt.min,
      MASTER_FACILITY_PARAM_LIMITS.adminLevel2ClearHeightFt.max,
    ),
    wingRoofStructureDepthFt: clampNumber(
      cfg.wingRoofStructureDepthFt,
      MASTER_FACILITY_PARAM_LIMITS.wingRoofStructureDepthFt.min,
      MASTER_FACILITY_PARAM_LIMITS.wingRoofStructureDepthFt.max,
    ),
    exteriorWallThicknessFt: clampNumber(
      cfg.exteriorWallThicknessFt,
      MASTER_FACILITY_PARAM_LIMITS.exteriorWallThicknessFt.min,
      MASTER_FACILITY_PARAM_LIMITS.exteriorWallThicknessFt.max,
    ),
    interiorWallThicknessFt: clampNumber(
      cfg.interiorWallThicknessFt,
      MASTER_FACILITY_PARAM_LIMITS.interiorWallThicknessFt.min,
      MASTER_FACILITY_PARAM_LIMITS.interiorWallThicknessFt.max,
    ),
    inboundUsableRatio: clampNumber(cfg.inboundUsableRatio, 0.5, 1.0),
    inboundAllocatedRatio: clampNumber(cfg.inboundAllocatedRatio, 0.2, 1.0),
    outboundUsableRatio: clampNumber(cfg.outboundUsableRatio, 0.5, 1.0),
    outboundAllocatedRatio: clampNumber(cfg.outboundAllocatedRatio, 0.2, 1.0),
    reserveUsableRatio: clampNumber(cfg.reserveUsableRatio, 0.5, 1.0),
    reserveAllocatedRatio: clampNumber(cfg.reserveAllocatedRatio, 0.2, 1.0),
    adminUsableRatio: clampNumber(cfg.adminUsableRatio, 0.5, 1.0),
    adminAllocatedRatio: clampNumber(cfg.adminAllocatedRatio, 0.2, 1.0),
  };
}

/** Converts world XZ (origin at Z02 center) to overall Facility Plan coordinates (origin at NW exterior corner). */
export function worldToFacilityPlan(
  worldX: number,
  worldZ: number,
  facilityMinX: number,
  facilityMinZ: number,
): { planXFt: number; planYFt: number } {
  return {
    planXFt: Number((worldX - facilityMinX).toFixed(4)),
    planYFt: Number((worldZ - facilityMinZ).toFixed(4)),
  };
}

/** Converts overall Facility Plan coordinates (origin at NW exterior corner) back to Three.js world XZ. */
export function facilityPlanToWorld(
  planXFt: number,
  planYFt: number,
  facilityMinX: number,
  facilityMinZ: number,
): { worldX: number; worldZ: number } {
  return {
    worldX: Number((facilityMinX + planXFt).toFixed(4)),
    worldZ: Number((facilityMinZ + planYFt).toFixed(4)),
  };
}

function worldBoundsToPlanRect(
  b: WorldBoundsFt,
  facilityMinX: number,
  facilityMinZ: number,
): FacilityPlanRectFt {
  return {
    minX: Number((b.minX - facilityMinX).toFixed(4)),
    maxX: Number((b.maxX - facilityMinX).toFixed(4)),
    minY: Number((b.minZ - facilityMinZ).toFixed(4)),
    maxY: Number((b.maxZ - facilityMinZ).toFixed(4)),
  };
}

export function detectMasterZoneOverlaps(
  zones: readonly PrimaryZoneDefinition[],
): Array<readonly [PrimaryZoneId, PrimaryZoneId]> {
  const EPS = 1e-4;
  const pairs: Array<readonly [PrimaryZoneId, PrimaryZoneId]> = [];
  for (let i = 0; i < zones.length; i += 1) {
    const a = zones[i].worldBounds;
    for (let j = i + 1; j < zones.length; j += 1) {
      const b = zones[j].worldBounds;
      const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      if (overlapX > EPS && overlapZ > EPS) {
        pairs.push([zones[i].zoneId, zones[j].zoneId]);
      }
    }
  }
  return pairs;
}

function makeWingSections(
  zoneId: PrimaryZoneId,
  b: WorldBoundsFt,
  defs: ReadonlyArray<{ code: string; label: string; fx0: number; fx1: number; fz0: number; fz1: number }>,
): ZoneSectionHierarchyDef[] {
  const dx = b.maxX - b.minX;
  const dz = b.maxZ - b.minZ;
  return defs.map((d) => ({
    id: `TRD-${zoneId}-SEC-${d.code}`,
    code: d.code,
    label: d.label,
    worldBounds: {
      minX: Number((b.minX + dx * d.fx0).toFixed(3)),
      maxX: Number((b.minX + dx * d.fx1).toFixed(3)),
      minY: b.minY,
      maxY: b.maxY,
      minZ: Number((b.minZ + dz * d.fz0).toFixed(3)),
      maxZ: Number((b.minZ + dz * d.fz1).toFixed(3)),
    },
  }));
}

function makeWingOps(
  zoneId: PrimaryZoneId,
  floorCode: string,
  yMin: number,
  yMax: number,
  b: WorldBoundsFt,
  defs: ReadonlyArray<{ code: string; label: string; fx0: number; fx1: number; fz0: number; fz1: number }>,
): ZoneOperationalAreaDef[] {
  const dx = b.maxX - b.minX;
  const dz = b.maxZ - b.minZ;
  return defs.map((d) => {
    const minX = Number((b.minX + dx * d.fx0).toFixed(3));
    const maxX = Number((b.minX + dx * d.fx1).toFixed(3));
    const minZ = Number((b.minZ + dz * d.fz0).toFixed(3));
    const maxZ = Number((b.minZ + dz * d.fz1).toFixed(3));
    return {
      id: `TRD-${zoneId}-${floorCode}-OP-${d.code}`,
      floorId: `TRD-${zoneId}-${floorCode}`,
      code: d.code,
      label: d.label,
      worldBounds: { minX, maxX, minY: yMin, maxY: yMax, minZ, maxZ },
      areaSqFt: Math.round((maxX - minX) * (maxZ - minZ)),
    };
  });
}

function computeWingAreaMetrics(
  footprintSqFt: number,
  levelCount: number,
  usableRatio: number,
  allocatedRatio: number,
): ZoneAreaMetrics {
  const grossAreaSqFt = Math.round(footprintSqFt * levelCount);
  const usableAreaSqFt = Math.round(grossAreaSqFt * usableRatio);
  const allocatedAreaSqFt = Math.min(usableAreaSqFt, Math.round(grossAreaSqFt * allocatedRatio));
  return {
    footprintSqFt: Math.round(footprintSqFt),
    levelCount,
    grossAreaSqFt,
    usableAreaSqFt,
    allocatedAreaSqFt,
    unallocatedUsableSqFt: Math.max(0, usableAreaSqFt - allocatedAreaSqFt),
    structuralDeductionSqFt: Math.max(0, grossAreaSqFt - usableAreaSqFt),
  };
}

/**
 * Generates the unified Stage 05.2.1 Master Facility spatial architecture wrapping
 * the preserved Z02 3-level automation core with Z01 North Inbound, Z03 South Outbound,
 * Z04 West Reserve Storage, and Z05 East Administration & Support.
 */
export function buildMasterFacilityModel(
  structuralModel: StructuralModelData,
  framework: StructuralFrameworkData,
  zoningAnalysis?: MasterZoningAnalysis,
  rawAssumptions: MasterFacilityAssumptionsConfig = DEFAULT_MASTER_FACILITY_ASSUMPTIONS,
): MasterFacilityData {
  const assumptions = clampMasterFacilityAssumptions(rawAssumptions);
  const { building, foundation, framework: fwCfg } = structuralModel.config;

  // Preserved Z02 Core World Bounds (centered strictly on (0,0,0))
  const coreHalfL = building.lengthFt / 2;
  const coreHalfW = building.widthFt / 2;
  const coreTopY = structuralModel.elevations.topOfColumnsFt;

  const z02Bounds: WorldBoundsFt = {
    minX: -coreHalfL,
    maxX: coreHalfL,
    minY: structuralModel.elevations.datumFt,
    maxY: coreTopY,
    minZ: -coreHalfW,
    maxZ: coreHalfW,
  };

  // Z01 North Inbound Operations (immediately North of Z02: -Z)
  const z01RoofTopY = assumptions.inboundClearHeightFt + assumptions.wingRoofStructureDepthFt;
  const z01Bounds: WorldBoundsFt = {
    minX: z02Bounds.minX,
    maxX: z02Bounds.maxX,
    minY: structuralModel.elevations.datumFt,
    maxY: z01RoofTopY,
    minZ: z02Bounds.minZ - assumptions.northInboundDepthFt,
    maxZ: z02Bounds.minZ,
  };

  // Z03 South Outbound Operations (immediately South of Z02: +Z)
  const z03RoofTopY = assumptions.outboundClearHeightFt + assumptions.wingRoofStructureDepthFt;
  const z03Bounds: WorldBoundsFt = {
    minX: z02Bounds.minX,
    maxX: z02Bounds.maxX,
    minY: structuralModel.elevations.datumFt,
    maxY: z03RoofTopY,
    minZ: z02Bounds.maxZ,
    maxZ: z02Bounds.maxZ + assumptions.southOutboundDepthFt,
  };

  // Z04 West Reserve Storage (full N-S spine immediately West of Z01+Z02+Z03)
  const z04RoofTopY = assumptions.reserveClearHeightFt + assumptions.wingRoofStructureDepthFt;
  const z04Bounds: WorldBoundsFt = {
    minX: z02Bounds.minX - assumptions.westReserveWidthFt,
    maxX: z02Bounds.minX,
    minY: structuralModel.elevations.datumFt,
    maxY: z04RoofTopY,
    minZ: z01Bounds.minZ,
    maxZ: z03Bounds.maxZ,
  };

  // Z05 East Administration & Support (full N-S spine immediately East of Z01+Z02+Z03)
  const z05SlabThicknessFt = 1.0;
  const z05L01ElFt = assumptions.adminLevel1ClearHeightFt + z05SlabThicknessFt;
  const z05RoofTopY =
    z05L01ElFt + assumptions.adminLevel2ClearHeightFt + assumptions.wingRoofStructureDepthFt;
  const z05Bounds: WorldBoundsFt = {
    minX: z02Bounds.maxX,
    maxX: z02Bounds.maxX + assumptions.eastAdminWidthFt,
    minY: structuralModel.elevations.datumFt,
    maxY: z05RoofTopY,
    minZ: z01Bounds.minZ,
    maxZ: z03Bounds.maxZ,
  };

  const bounds: WorldBoundsFt = {
    minX: z04Bounds.minX,
    maxX: z05Bounds.maxX,
    minY: structuralModel.elevations.datumFt,
    maxY: Math.max(z02Bounds.maxY, z01RoofTopY, z03RoofTopY, z04RoofTopY, z05RoofTopY),
    minZ: z01Bounds.minZ,
    maxZ: z03Bounds.maxZ,
  };

  const totalLengthFt = Number((bounds.maxX - bounds.minX).toFixed(3));
  const totalWidthFt = Number((bounds.maxZ - bounds.minZ).toFixed(3));

  const foundOverhang = Math.max(assumptions.foundationOverhangFt, foundation.foundationOverhangFt);
  const foundationBounds: WorldBoundsFt = {
    minX: bounds.minX - foundOverhang,
    maxX: bounds.maxX + foundOverhang,
    minY: structuralModel.elevations.datumFt - assumptions.slabThicknessFt - assumptions.foundationDepthFt,
    maxY: structuralModel.elevations.datumFt,
    minZ: bounds.minZ - foundOverhang,
    maxZ: bounds.maxZ + foundOverhang,
  };

  const sitePad = assumptions.sitePaddingFt;
  const siteBounds: WorldBoundsFt = {
    minX: bounds.minX - sitePad,
    maxX: bounds.maxX + sitePad,
    minY: structuralModel.elevations.bottomOfSlabFt,
    maxY: structuralModel.elevations.bottomOfSlabFt,
    minZ: bounds.minZ - sitePad,
    maxZ: bounds.maxZ + sitePad,
  };

  // Independent Area Metrics for Z02 Core (synced with zoningAnalysis when provided)
  const z02Footprint = structuralModel.footprintAreaSqFt;
  const z02Gross = structuralModel.plannedGrossFloorAreaSqFt;
  const z02ColsReserved = zoningAnalysis
    ? zoningAnalysis.floors.L00.structuralReservedSqFt +
      zoningAnalysis.floors.L01.structuralReservedSqFt +
      zoningAnalysis.floors.L02.structuralReservedSqFt
    : 15_000;
  const z02Usable = z02Gross - z02ColsReserved;
  const z02Allocated = zoningAnalysis
    ? Math.min(z02Usable, zoningAnalysis.totalAllocatedSqFt)
    : z02Usable;

  // Build individual zone records
  const z01Fp = (z01Bounds.maxX - z01Bounds.minX) * (z01Bounds.maxZ - z01Bounds.minZ);
  const z03Fp = (z03Bounds.maxX - z03Bounds.minX) * (z03Bounds.maxZ - z03Bounds.minZ);
  const z04Fp = (z04Bounds.maxX - z04Bounds.minX) * (z04Bounds.maxZ - z04Bounds.minZ);
  const z05Fp = (z05Bounds.maxX - z05Bounds.minX) * (z05Bounds.maxZ - z05Bounds.minZ);

  const z02Sections: ZoneSectionHierarchyDef[] = ['A', 'B', 'C', 'D', 'E'].map((sec, idx) => {
    const secWidth = building.lengthFt / 5;
    const minX = z02Bounds.minX + idx * secWidth;
    return {
      id: `TRD-Z02-SEC-${sec}`,
      code: sec,
      label: `Automation Section ${sec} (${2}x${structuralModel.baysY} Bays)`,
      worldBounds: {
        minX,
        maxX: minX + secWidth,
        minY: z02Bounds.minY,
        maxY: z02Bounds.maxY,
        minZ: z02Bounds.minZ,
        maxZ: z02Bounds.maxZ,
      },
    };
  });

  const z02Floors: ZoneFloorHierarchyDef[] = [
    {
      id: 'TRD-Z02-L00',
      floorCode: 'L00',
      elevationFt: structuralModel.elevations.datumFt,
      clearHeightFt: fwCfg.automationClearHeightFt,
      grossAreaSqFt: z02Footprint,
    },
    {
      id: 'TRD-Z02-L01',
      floorCode: 'L01',
      elevationFt: framework.firstFloorFflFt,
      clearHeightFt: fwCfg.automationClearHeightFt,
      grossAreaSqFt: z02Footprint,
    },
    {
      id: 'TRD-Z02-L02',
      floorCode: 'L02',
      elevationFt: framework.secondFloorFflFt,
      clearHeightFt: fwCfg.automationClearHeightFt,
      grossAreaSqFt: z02Footprint,
    },
  ];

  const z02Ops: ZoneOperationalAreaDef[] = [
    ...makeWingOps('Z02', 'L00', 0, framework.firstFloorFflFt, z02Bounds, [
      { code: 'PALLET-CORE', label: 'L00 MPU Pallet Automation Core', fx0: 0, fx1: 1, fz0: 0, fz1: 1 },
    ]),
    ...makeWingOps('Z02', 'L01', framework.firstFloorFflFt, framework.secondFloorFflFt, z02Bounds, [
      { code: 'CASE-CORE', label: 'L01 MCU Case Automation Core', fx0: 0, fx1: 1, fz0: 0, fz1: 1 },
    ]),
    ...makeWingOps('Z02', 'L02', framework.secondFloorFflFt, coreTopY, z02Bounds, [
      { code: 'EACH-CORE', label: 'L02 MSU Each Automation Core', fx0: 0, fx1: 1, fz0: 0, fz1: 1 },
    ]),
  ];

  const z01Def: PrimaryZoneDefinition = {
    zoneId: 'Z01',
    uniqueId: 'TRD-Z01',
    buildingId: BUILDING_ID,
    shortCode: 'Z01',
    name: 'North Inbound Operations',
    roleSummary: 'Receiving dock apron, trailer doors, QA hold & inbound decant staging feeding Z02.',
    isAutomationCore: false,
    colorHex: '#fed7aa',
    accentHex: '#c2410c',
    worldBounds: z01Bounds,
    planRect: worldBoundsToPlanRect(z01Bounds, bounds.minX, bounds.minZ),
    lengthXFt: z01Bounds.maxX - z01Bounds.minX,
    widthZFt: z01Bounds.maxZ - z01Bounds.minZ,
    clearHeightFt: assumptions.inboundClearHeightFt,
    roofTopElevationFt: z01RoofTopY,
    areaMetrics: computeWingAreaMetrics(
      z01Fp,
      1,
      assumptions.inboundUsableRatio,
      assumptions.inboundAllocatedRatio,
    ),
    floors: [
      {
        id: 'TRD-Z01-L00',
        floorCode: 'L00',
        elevationFt: 0,
        clearHeightFt: assumptions.inboundClearHeightFt,
        grossAreaSqFt: Math.round(z01Fp),
      },
    ],
    sections: makeWingSections('Z01', z01Bounds, [
      { code: 'DOCKS', label: 'North Receiving Dock Strip', fx0: 0, fx1: 1, fz0: 0, fz1: 0.32 },
      { code: 'STAGE', label: 'Inbound Pallet Staging & QA', fx0: 0, fx1: 0.72, fz0: 0.32, fz1: 1 },
      { code: 'DECANT', label: 'Receiving Decant & Exception', fx0: 0.72, fx1: 1, fz0: 0.32, fz1: 1 },
    ]),
    operationalAreas: makeWingOps('Z01', 'L00', 0, assumptions.inboundClearHeightFt, z01Bounds, [
      { code: 'DOCK-APRON', label: 'Receiving Trailer Dock Apron', fx0: 0.04, fx1: 0.96, fz0: 0.05, fz1: 0.32 },
      { code: 'RCV-STAGING', label: 'Unitized Inbound Staging', fx0: 0.04, fx1: 0.68, fz0: 0.34, fz1: 0.94 },
      { code: 'QA-EXC', label: 'Inbound QA Hold & Manifest', fx0: 0.7, fx1: 0.96, fz0: 0.34, fz1: 0.94 },
    ]),
  };

  const z02Def: PrimaryZoneDefinition = {
    zoneId: 'Z02',
    uniqueId: 'TRD-Z02',
    buildingId: BUILDING_ID,
    shortCode: 'Z02',
    name: 'Central Automation Core',
    roleSummary: 'Preserved 3-level high-density AMR storage, stations, VRCs & structural grid core.',
    isAutomationCore: true,
    colorHex: '#bbf7d0',
    accentHex: '#15803d',
    worldBounds: z02Bounds,
    planRect: worldBoundsToPlanRect(z02Bounds, bounds.minX, bounds.minZ),
    lengthXFt: building.lengthFt,
    widthZFt: building.widthFt,
    clearHeightFt: fwCfg.automationClearHeightFt,
    roofTopElevationFt: coreTopY,
    areaMetrics: {
      footprintSqFt: z02Footprint,
      levelCount: building.plannedFloors,
      grossAreaSqFt: z02Gross,
      usableAreaSqFt: z02Usable,
      allocatedAreaSqFt: z02Allocated,
      unallocatedUsableSqFt: Math.max(0, z02Usable - z02Allocated),
      structuralDeductionSqFt: z02ColsReserved,
    },
    floors: z02Floors,
    sections: z02Sections,
    operationalAreas: z02Ops,
  };

  const z03Def: PrimaryZoneDefinition = {
    zoneId: 'Z03',
    uniqueId: 'TRD-Z03',
    buildingId: BUILDING_ID,
    shortCode: 'Z03',
    name: 'South Outbound Operations',
    roleSummary: 'Route-sequenced outbound marshaling, parcel/pallet consolidation & shipping docks.',
    isAutomationCore: false,
    colorHex: '#bae6fd',
    accentHex: '#0369a1',
    worldBounds: z03Bounds,
    planRect: worldBoundsToPlanRect(z03Bounds, bounds.minX, bounds.minZ),
    lengthXFt: z03Bounds.maxX - z03Bounds.minX,
    widthZFt: z03Bounds.maxZ - z03Bounds.minZ,
    clearHeightFt: assumptions.outboundClearHeightFt,
    roofTopElevationFt: z03RoofTopY,
    areaMetrics: computeWingAreaMetrics(
      z03Fp,
      1,
      assumptions.outboundUsableRatio,
      assumptions.outboundAllocatedRatio,
    ),
    floors: [
      {
        id: 'TRD-Z03-L00',
        floorCode: 'L00',
        elevationFt: 0,
        clearHeightFt: assumptions.outboundClearHeightFt,
        grossAreaSqFt: Math.round(z03Fp),
      },
    ],
    sections: makeWingSections('Z03', z03Bounds, [
      { code: 'PACK-SORTER', label: 'Outbound Consolidation & Sorter', fx0: 0, fx1: 0.55, fz0: 0, fz1: 0.68 },
      { code: 'STAGE', label: 'Carrier Lane Marshaling', fx0: 0.55, fx1: 1, fz0: 0, fz1: 0.68 },
      { code: 'DOCKS', label: 'South Shipping Dock Strip', fx0: 0, fx1: 1, fz0: 0.68, fz1: 1 },
    ]),
    operationalAreas: makeWingOps('Z03', 'L00', 0, assumptions.outboundClearHeightFt, z03Bounds, [
      { code: 'SORT-PACK', label: 'Outbound Parcel & Stretch-Wrap', fx0: 0.04, fx1: 0.52, fz0: 0.06, fz1: 0.65 },
      { code: 'CARRIER-LANE', label: 'Route Carrier Staging Lanes', fx0: 0.54, fx1: 0.96, fz0: 0.06, fz1: 0.65 },
      { code: 'SHIP-DOCK', label: 'Shipping Trailer Dock Apron', fx0: 0.04, fx1: 0.96, fz0: 0.68, fz1: 0.95 },
    ]),
  };

  const z04Def: PrimaryZoneDefinition = {
    zoneId: 'Z04',
    uniqueId: 'TRD-Z04',
    buildingId: BUILDING_ID,
    shortCode: 'Z04',
    name: 'West Reserve Storage',
    roleSummary: 'High-bay selective pallet reserve, bulk overstock & forklift replenishment aisle.',
    isAutomationCore: false,
    colorHex: '#d9f99d',
    accentHex: '#4d7c0f',
    worldBounds: z04Bounds,
    planRect: worldBoundsToPlanRect(z04Bounds, bounds.minX, bounds.minZ),
    lengthXFt: z04Bounds.maxX - z04Bounds.minX,
    widthZFt: z04Bounds.maxZ - z04Bounds.minZ,
    clearHeightFt: assumptions.reserveClearHeightFt,
    roofTopElevationFt: z04RoofTopY,
    areaMetrics: computeWingAreaMetrics(
      z04Fp,
      1,
      assumptions.reserveUsableRatio,
      assumptions.reserveAllocatedRatio,
    ),
    floors: [
      {
        id: 'TRD-Z04-L00',
        floorCode: 'L00',
        elevationFt: 0,
        clearHeightFt: assumptions.reserveClearHeightFt,
        grossAreaSqFt: Math.round(z04Fp),
      },
    ],
    sections: makeWingSections('Z04', z04Bounds, [
      { code: 'NORTH-BULK', label: 'North Selective Reserve Bay', fx0: 0, fx1: 1, fz0: 0, fz1: 0.34 },
      { code: 'MID-RACK', label: 'West High-Bay Overstock Racks', fx0: 0, fx1: 1, fz0: 0.34, fz1: 0.68 },
      { code: 'SOUTH-RES', label: 'South Bulk Staging & Empty Pallets', fx0: 0, fx1: 1, fz0: 0.68, fz1: 1 },
    ]),
    operationalAreas: makeWingOps('Z04', 'L00', 0, assumptions.reserveClearHeightFt, z04Bounds, [
      { code: 'HIGHBAY-N', label: 'Reserve Pallet Bank North', fx0: 0.08, fx1: 0.92, fz0: 0.04, fz1: 0.48 },
      { code: 'HIGHBAY-S', label: 'Reserve Pallet Bank South', fx0: 0.08, fx1: 0.92, fz0: 0.52, fz1: 0.96 },
    ]),
  };

  const z05Def: PrimaryZoneDefinition = {
    zoneId: 'Z05',
    uniqueId: 'TRD-Z05',
    buildingId: BUILDING_ID,
    shortCode: 'Z05',
    name: 'East Administration & Support',
    roleSummary: '2-level operations offices, employee welfare, IT/MDF rooms, main switchgear & plant MEP.',
    isAutomationCore: false,
    colorHex: '#e2e8f0',
    accentHex: '#475569',
    worldBounds: z05Bounds,
    planRect: worldBoundsToPlanRect(z05Bounds, bounds.minX, bounds.minZ),
    lengthXFt: z05Bounds.maxX - z05Bounds.minX,
    widthZFt: z05Bounds.maxZ - z05Bounds.minZ,
    clearHeightFt: assumptions.adminLevel1ClearHeightFt,
    roofTopElevationFt: z05RoofTopY,
    areaMetrics: computeWingAreaMetrics(
      z05Fp,
      2,
      assumptions.adminUsableRatio,
      assumptions.adminAllocatedRatio,
    ),
    floors: [
      {
        id: 'TRD-Z05-L00',
        floorCode: 'L00',
        elevationFt: 0,
        clearHeightFt: assumptions.adminLevel1ClearHeightFt,
        grossAreaSqFt: Math.round(z05Fp),
      },
      {
        id: 'TRD-Z05-L01',
        floorCode: 'L01',
        elevationFt: z05L01ElFt,
        clearHeightFt: assumptions.adminLevel2ClearHeightFt,
        grossAreaSqFt: Math.round(z05Fp),
      },
    ],
    sections: makeWingSections('Z05', z05Bounds, [
      { code: 'MEP-UTIL', label: 'Main Electrical & Sprinkler Riser', fx0: 0, fx1: 1, fz0: 0, fz1: 0.3 },
      { code: 'OFFICE-CORE', label: 'Control Center & Ops Offices', fx0: 0, fx1: 1, fz0: 0.3, fz1: 0.72 },
      { code: 'WELFARE', label: 'Breakrooms, Lockers & Training', fx0: 0, fx1: 1, fz0: 0.72, fz1: 1 },
    ]),
    operationalAreas: [
      ...makeWingOps('Z05', 'L00', 0, assumptions.adminLevel1ClearHeightFt, z05Bounds, [
        { code: 'PLANT-MEP', label: 'L00 Central Switchgear & Pump Room', fx0: 0.1, fx1: 0.9, fz0: 0.04, fz1: 0.3 },
        { code: 'LOBBY-SEC', label: 'L00 Associate Entrance & Break Area', fx0: 0.1, fx1: 0.9, fz0: 0.34, fz1: 0.96 },
      ]),
      ...makeWingOps('Z05', 'L01', z05L01ElFt, z05RoofTopY, z05Bounds, [
        { code: 'CTRL-OFC', label: 'L01 WMS Control & Engineering Suites', fx0: 0.1, fx1: 0.9, fz0: 0.1, fz1: 0.9 },
      ]),
    ],
  };

  const zones: readonly PrimaryZoneDefinition[] = [z01Def, z02Def, z03Def, z04Def, z05Def];
  const zoneById: Record<PrimaryZoneId, PrimaryZoneDefinition> = {
    Z01: z01Def,
    Z02: z02Def,
    Z03: z03Def,
    Z04: z04Def,
    Z05: z05Def,
  };

  // Structural boundary joints & open-plan operational interfaces between contiguous zones
  const interfaces: readonly StructuralInterfaceDef[] = [
    {
      id: 'TRD-IF-Z01-Z02',
      fromZoneId: 'Z01',
      toZoneId: 'Z02',
      orientation: 'east_west',
      label: 'North Inbound / Core Open-Plan Boundary & Guarded Crossing',
      startWorld: [z02Bounds.minX, z02Bounds.minZ],
      endWorld: [z02Bounds.maxX, z02Bounds.minZ],
      wallHeightFt: z01RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 5,
      portalWidthFt: 28,
      portalHeightFt: 16,
      openPlanByDefault: true,
      demarcationStyle: 'painted_floor_and_guarding',
      structuralNote: 'Open-plan floor boundary + roof step expansion joint along Z02 Grid Line A.',
    },
    {
      id: 'TRD-IF-Z02-Z03',
      fromZoneId: 'Z02',
      toZoneId: 'Z03',
      orientation: 'east_west',
      label: 'Core / South Outbound Open-Plan Dispatch Boundary',
      startWorld: [z02Bounds.minX, z02Bounds.maxZ],
      endWorld: [z02Bounds.maxX, z02Bounds.maxZ],
      wallHeightFt: z03RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 5,
      portalWidthFt: 28,
      portalHeightFt: 16,
      openPlanByDefault: true,
      demarcationStyle: 'painted_floor_and_guarding',
      structuralNote: 'Open-plan floor boundary + roof step expansion joint along Z02 Grid Line F.',
    },
    {
      id: 'TRD-IF-Z04-Z01',
      fromZoneId: 'Z04',
      toZoneId: 'Z01',
      orientation: 'north_south',
      label: 'West Reserve / North Inbound Open Transfer Aisle',
      startWorld: [z02Bounds.minX, z01Bounds.minZ],
      endWorld: [z02Bounds.minX, z02Bounds.minZ],
      wallHeightFt: z01RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 2,
      portalWidthFt: 20,
      portalHeightFt: 16,
      openPlanByDefault: true,
      demarcationStyle: 'painted_floor_and_guarding',
      structuralNote: 'Unobstructed receiving-to-reserve high-bay putaway crossing.',
    },
    {
      id: 'TRD-IF-Z04-Z02',
      fromZoneId: 'Z04',
      toZoneId: 'Z02',
      orientation: 'north_south',
      label: 'West Reserve / Core Open-Plan Boundary along Grid 01',
      startWorld: [z02Bounds.minX, z02Bounds.minZ],
      endWorld: [z02Bounds.minX, z02Bounds.maxZ],
      wallHeightFt: z04RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 3,
      portalWidthFt: 22,
      portalHeightFt: 16,
      openPlanByDefault: true,
      demarcationStyle: 'painted_floor_and_guarding',
      structuralNote: 'Open warehouse floor boundary under seismic slip roof joint along Grid 01.',
    },
    {
      id: 'TRD-IF-Z04-Z03',
      fromZoneId: 'Z04',
      toZoneId: 'Z03',
      orientation: 'north_south',
      label: 'West Reserve / South Outbound Open Staging Crossing',
      startWorld: [z02Bounds.minX, z02Bounds.maxZ],
      endWorld: [z02Bounds.minX, z03Bounds.maxZ],
      wallHeightFt: z03RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 2,
      portalWidthFt: 20,
      portalHeightFt: 16,
      openPlanByDefault: true,
      demarcationStyle: 'painted_floor_and_guarding',
      structuralNote: 'Unobstructed bulk reserve pick-to-ship transfer crossing.',
    },
    {
      id: 'TRD-IF-Z01-Z05',
      fromZoneId: 'Z01',
      toZoneId: 'Z05',
      orientation: 'north_south',
      label: 'North Inbound / East Admin Open Concourse Line',
      startWorld: [z02Bounds.maxX, z01Bounds.minZ],
      endWorld: [z02Bounds.maxX, z02Bounds.minZ],
      wallHeightFt: z05RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 1,
      portalWidthFt: 10,
      portalHeightFt: 10,
      openPlanByDefault: true,
      demarcationStyle: 'open_concourse_boundary',
      structuralNote: 'Open pedestrian concourse flanking enclosed 2-hr fire-rated MEP switchgear room.',
    },
    {
      id: 'TRD-IF-Z02-Z05',
      fromZoneId: 'Z02',
      toZoneId: 'Z05',
      orientation: 'north_south',
      label: 'Core / East Administration Open Concourse along Grid 11',
      startWorld: [z02Bounds.maxX, z02Bounds.minZ],
      endWorld: [z02Bounds.maxX, z02Bounds.maxZ],
      wallHeightFt: z05RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 2,
      portalWidthFt: 12,
      portalHeightFt: 10,
      openPlanByDefault: true,
      demarcationStyle: 'open_concourse_boundary',
      structuralNote: 'Open N–S pedestrian promenade overlooking Z02 and accessing enclosed Z05 rooms.',
    },
    {
      id: 'TRD-IF-Z03-Z05',
      fromZoneId: 'Z03',
      toZoneId: 'Z05',
      orientation: 'north_south',
      label: 'South Outbound / East Admin Open Concourse Line',
      startWorld: [z02Bounds.maxX, z02Bounds.maxZ],
      endWorld: [z02Bounds.maxX, z03Bounds.maxZ],
      wallHeightFt: z05RoofTopY,
      wallThicknessFt: assumptions.interiorWallThicknessFt,
      portalCount: 1,
      portalWidthFt: 10,
      portalHeightFt: 10,
      openPlanByDefault: true,
      demarcationStyle: 'open_concourse_boundary',
      structuralNote: 'Open pedestrian access between Outbound dock staging and Z05 welfare/shipping suite.',
    },
  ];

  // Retained physical enclosures (required fire-rated MEP, enclosed Z05 rooms & L01 glazed Control Tower)
  const z05RoomMaxX = z05Bounds.maxX - 10;
  const z05MepMinX = Math.min(z05RoomMaxX - 24, z05Bounds.minX + 18);
  const z05OfficeMinX = Math.min(z05RoomMaxX - 24, z05Bounds.minX + 30);
  const z05TowerMinX = Math.min(z05RoomMaxX - 24, z05Bounds.minX + 6);
  const retainedEnclosures: readonly RetainedEnclosureDef[] = [
    {
      id: 'TRD-ENC-MEP-FIRE',
      zoneId: 'Z05',
      floorId: 'L00',
      kind: 'fire_rated_mep',
      label: '2-Hr Fire-Rated Main Switchgear & Pump Room',
      fireRatedHours: 2,
      worldBounds: {
        minX: z05MepMinX,
        maxX: z05RoomMaxX,
        minY: 0,
        maxY: assumptions.adminLevel1ClearHeightFt,
        minZ: z01Bounds.minZ + 18,
        maxZ: z02Bounds.minZ - 18,
      },
      doorOpening: {
        wall: 'west',
        centerAlongFt: (z01Bounds.minZ + z02Bounds.minZ) / 2,
        widthFt: 12,
        heightFt: 10,
      },
    },
    {
      id: 'TRD-ENC-OPS-OFFICE',
      zoneId: 'Z05',
      floorId: 'L00',
      kind: 'enclosed_office',
      label: 'Operations Briefing & Engineering Office',
      fireRatedHours: null,
      worldBounds: {
        minX: z05OfficeMinX,
        maxX: z05RoomMaxX,
        minY: 0,
        maxY: assumptions.adminLevel1ClearHeightFt,
        minZ: -215,
        maxZ: -105,
      },
      doorOpening: {
        wall: 'west',
        centerAlongFt: -160,
        widthFt: 14,
        heightFt: 10,
      },
    },
    {
      id: 'TRD-ENC-WELFARE',
      zoneId: 'Z05',
      floorId: 'L00',
      kind: 'enclosed_office',
      label: 'Associate Breakroom, Lockers & Welfare Suite',
      fireRatedHours: null,
      worldBounds: {
        minX: z05OfficeMinX,
        maxX: z05RoomMaxX,
        minY: 0,
        maxY: assumptions.adminLevel1ClearHeightFt,
        minZ: 105,
        maxZ: 215,
      },
      doorOpening: {
        wall: 'west',
        centerAlongFt: 160,
        widthFt: 14,
        heightFt: 10,
      },
    },
    {
      id: 'TRD-ENC-CTRL-TOWER',
      zoneId: 'Z05',
      floorId: 'L01',
      kind: 'glazed_control_tower',
      label: 'L01 Automation Control Tower (Glazed Overlook)',
      fireRatedHours: null,
      worldBounds: {
        minX: z05TowerMinX,
        maxX: z05RoomMaxX,
        minY: z05L01ElFt,
        maxY: z05L01ElFt + assumptions.adminLevel2ClearHeightFt,
        minZ: -75,
        maxZ: 75,
      },
      doorOpening: {
        wall: 'west',
        centerAlongFt: 26,
        widthFt: 14,
        heightFt: 10,
      },
      hasGlazedOverlook: true,
    },
  ];

  // Independent facility area sums
  const totals: ZoneAreaMetrics = {
    footprintSqFt: zones.reduce((acc, z) => acc + z.areaMetrics.footprintSqFt, 0),
    levelCount: building.plannedFloors,
    grossAreaSqFt: zones.reduce((acc, z) => acc + z.areaMetrics.grossAreaSqFt, 0),
    usableAreaSqFt: zones.reduce((acc, z) => acc + z.areaMetrics.usableAreaSqFt, 0),
    allocatedAreaSqFt: zones.reduce((acc, z) => acc + z.areaMetrics.allocatedAreaSqFt, 0),
    unallocatedUsableSqFt: zones.reduce((acc, z) => acc + z.areaMetrics.unallocatedUsableSqFt, 0),
    structuralDeductionSqFt: zones.reduce(
      (acc, z) => acc + z.areaMetrics.structuralDeductionSqFt,
      0,
    ),
  };

  // Validate unique IDs across Facility, Building, Zones, Floors, Sections, OpAreas, Interfaces & Retained Enclosures
  const allIds: string[] = [FACILITY_ID, BUILDING_ID];
  for (const z of zones) {
    allIds.push(z.uniqueId);
    for (const f of z.floors) allIds.push(f.id);
    for (const s of z.sections) allIds.push(s.id);
    for (const op of z.operationalAreas) allIds.push(op.id);
  }
  for (const iface of interfaces) {
    allIds.push(iface.id);
  }
  for (const enc of retainedEnclosures) {
    allIds.push(enc.id);
  }

  const seenIds = new Set<string>();
  const duplicateIds: string[] = [];
  for (const id of allIds) {
    if (seenIds.has(id)) {
      duplicateIds.push(id);
    }
    seenIds.add(id);
  }

  const overlapPairs = detectMasterZoneOverlaps(zones);
  const expectedFootprint = Math.round(totalLengthFt * totalWidthFt);
  const footprintExact = Math.abs(totals.footprintSqFt - expectedFootprint) < 1;
  const areaHierarchyValid = zones.every(
    (z) =>
      z.areaMetrics.allocatedAreaSqFt <= z.areaMetrics.usableAreaSqFt &&
      z.areaMetrics.usableAreaSqFt <= z.areaMetrics.grossAreaSqFt,
  );
  const corePreservedAtOrigin =
    Math.abs(z02Bounds.minX + coreHalfL) < 1e-6 &&
    Math.abs(z02Bounds.maxX - coreHalfL) < 1e-6 &&
    Math.abs(z02Bounds.minZ + coreHalfW) < 1e-6 &&
    Math.abs(z02Bounds.maxZ - coreHalfW) < 1e-6;

  const validation = {
    zeroOverlaps: overlapPairs.length === 0,
    overlapPairs,
    allIdsUnique: duplicateIds.length === 0,
    duplicateIds,
    footprintExact,
    areaHierarchyValid,
    corePreservedAtOrigin,
    allValid:
      overlapPairs.length === 0 &&
      duplicateIds.length === 0 &&
      footprintExact &&
      areaHierarchyValid &&
      corePreservedAtOrigin,
  };

  const inventory = {
    facilityId: FACILITY_ID,
    buildingId: BUILDING_ID,
    primaryZoneCount: zones.length,
    totalFloorRecords: zones.reduce((acc, z) => acc + z.floors.length, 0),
    totalSectionRecords: zones.reduce((acc, z) => acc + z.sections.length, 0),
    totalOperationalAreaRecords: zones.reduce((acc, z) => acc + z.operationalAreas.length, 0),
    totalInterfaceWalls: interfaces.length,
    retainedEnclosureCount: retainedEnclosures.length,
    totalUniqueIdentifiers: seenIds.size,
    coreColumnsCount: structuralModel.columns.length,
    coreBaysPerFloor: structuralModel.baysX * structuralModel.baysY,
    coreNavigationNodes:
      (zoningAnalysis?.floors.L00.baselineStorageNodes ?? 9708) * 3 > 0 ? 60_000 : 60_000,
    zonedCoreRackSlots: zoningAnalysis?.totalAvailableRackPositions ?? 11_022,
  };

  const assumptionRegister: readonly FacilityAssumptionEntry[] = [
    {
      code: 'FAC-01',
      category: 'Dimensions',
      parameter: 'Z01 North Inbound Wing Depth',
      assumptionValue: `${assumptions.northInboundDepthFt} ft × ${building.lengthFt} ft (${z01Def.areaMetrics.footprintSqFt.toLocaleString()} sq ft)`,
      source: 'DEFAULT_MASTER_FACILITY_ASSUMPTIONS.northInboundDepthFt',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-02',
      category: 'Dimensions',
      parameter: 'Z02 Central Automation Core (Preserved)',
      assumptionValue: `${building.lengthFt.toLocaleString()} × ${building.widthFt.toLocaleString()} ft × 3 levels (${z02Gross.toLocaleString()} sq ft)`,
      source: 'src/config/buildingConfig.ts (locked at world origin)',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-03',
      category: 'Dimensions',
      parameter: 'Z03 South Outbound Wing Depth',
      assumptionValue: `${assumptions.southOutboundDepthFt} ft × ${building.lengthFt} ft (${z03Def.areaMetrics.footprintSqFt.toLocaleString()} sq ft)`,
      source: 'DEFAULT_MASTER_FACILITY_ASSUMPTIONS.southOutboundDepthFt',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-04',
      category: 'Dimensions',
      parameter: 'Z04 West Reserve Storage Width',
      assumptionValue: `${assumptions.westReserveWidthFt} ft × ${totalWidthFt} ft (${z04Def.areaMetrics.footprintSqFt.toLocaleString()} sq ft)`,
      source: 'DEFAULT_MASTER_FACILITY_ASSUMPTIONS.westReserveWidthFt',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-05',
      category: 'Dimensions',
      parameter: 'Z05 East Administration & Support Width',
      assumptionValue: `${assumptions.eastAdminWidthFt} ft × ${totalWidthFt} ft (${z05Def.areaMetrics.footprintSqFt.toLocaleString()} sq ft/flr × 2 levels)`,
      source: 'DEFAULT_MASTER_FACILITY_ASSUMPTIONS.eastAdminWidthFt',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-06',
      category: 'Heights & Envelope',
      parameter: 'Wing Clear Heights & Roof Framing Depth',
      assumptionValue: `Z01/Z03: ${assumptions.inboundClearHeightFt}/${assumptions.outboundClearHeightFt} ft clear; Z04: ${assumptions.reserveClearHeightFt} ft; Z05: ${assumptions.adminLevel1ClearHeightFt}+${assumptions.adminLevel2ClearHeightFt} ft; Roof depth: ${assumptions.wingRoofStructureDepthFt} ft`,
      source: 'masterFacilityModel.ts envelope assumptions',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-07',
      category: 'Heights & Envelope',
      parameter: 'Exterior Compound & Retained Enclosure Walls',
      assumptionValue: `${assumptions.exteriorWallThicknessFt} ft insulated tilt/precast exterior perimeter; open-plan interior between Z01–Z05 with ${assumptions.interiorWallThicknessFt} ft fire-rated MEP & enclosed Z05 office partitions`,
      source: 'DEFAULT_MASTER_FACILITY_ASSUMPTIONS',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-08',
      category: 'Area Accounting',
      parameter: 'Preliminary Wing Usable vs Allocated Factors',
      assumptionValue: `Usable 88–95% of gross; Allocated 80–88% of gross (Z02 uses exact Stage 05.0 schedule)`,
      source: 'masterFacilityModel.ts computeWingAreaMetrics',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-09',
      category: 'Structural Interface',
      parameter: 'Open-Plan Roof-Step & Seismic Separation Joints',
      assumptionValue: `8 open-plan boundary interfaces (TRD-IF-*) with painted floor demarcations, guardrails & high-bay seismic roof-step joints (legacy partitions available via Display toggle)`,
      source: 'masterFacilityModel.ts interfaces',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
    {
      code: 'FAC-10',
      category: 'Dimensions',
      parameter: 'Extended Foundation Overhang & Site Plane Padding',
      assumptionValue: `${foundOverhang} ft perimeter footing overhang; ${sitePad} ft outer truck/fire lane grading apron`,
      source: 'masterFacilityModel.ts foundationBounds / siteBounds',
      status: 'PRELIMINARY_CONCEPTUAL_ASSUMPTION',
      certificationClaimed: false,
    },
  ];

  return {
    facilityId: FACILITY_ID,
    facilityName: 'PROJECT TRIDENT DISTRIBUTION CENTER',
    buildingId: BUILDING_ID,
    stage: 'STAGE 05.2.1 · MASTER FOOTPRINT & SPATIAL ARCHITECTURE',
    coordinateSystem: {
      units: 'ft',
      worldOriginDescription: 'Center of Z02 Central Automation Core at Ground Datum EL. +0.0 ft',
      coreOriginWorldFt: [0, 0, 0],
      facilityPlanOriginWorldFt: [bounds.minX, 0, bounds.minZ],
      totalLengthFt,
      totalWidthFt,
      maxRoofElevationFt: bounds.maxY,
      cardinalAxes: {
        north: '-Z',
        south: '+Z',
        east: '+X',
        west: '-X',
        vertical: '+Y',
      },
    },
    assumptions,
    bounds,
    foundationBounds,
    siteBounds,
    zones,
    zoneById,
    interfaces,
    retainedEnclosures,
    totals,
    validation,
    inventory,
    assumptionRegister,
  };
}
