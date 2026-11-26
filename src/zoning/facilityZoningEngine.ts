import type { AutomationFieldData, NavigationNode } from '../model/automationField';
import type { FloorLevelId } from '../types/viewport';
import {
  ALL_FACILITY_ZONE_TYPES,
  FACILITY_ZONE_TYPE_META,
  deriveBayIdsForRect,
} from './facilityZoningDefaults';
import type {
  AreaScheduleBucket,
  AreaScheduleRow,
  FacilityZoneDefinition,
  FacilityZoneType,
  FloorZoningAnalysis,
  FloorZoningPlan,
  MasterFacilityZoningConfig,
  MasterZoningAnalysis,
  ZoneNodeImpact,
  ZoneRectPlanFt,
  ZoningMutationResult,
} from './facilityZoningTypes';

const FACILITY_LEN_FT = 1000;
const FACILITY_WID_FT = 500;
const SNAP_FT = 5;

function snap5(v: number): number {
  return Math.round(v / SNAP_FT) * SNAP_FT;
}

export function normalizeZoneRect(raw: ZoneRectPlanFt): ZoneRectPlanFt {
  const minX = Math.max(0, Math.min(FACILITY_LEN_FT - SNAP_FT, snap5(Math.min(raw.minX, raw.maxX))));
  const maxX = Math.max(minX + SNAP_FT, Math.min(FACILITY_LEN_FT, snap5(Math.max(raw.minX, raw.maxX))));
  const minY = Math.max(0, Math.min(FACILITY_WID_FT - SNAP_FT, snap5(Math.min(raw.minY, raw.maxY))));
  const maxY = Math.max(minY + SNAP_FT, Math.min(FACILITY_WID_FT, snap5(Math.max(raw.minY, raw.maxY))));
  return { minX, maxX, minY, maxY };
}

export function rectsOverlap(a: ZoneRectPlanFt, b: ZoneRectPlanFt): boolean {
  return a.minX < b.maxX - 1e-4 && a.maxX > b.minX + 1e-4 && a.minY < b.maxY - 1e-4 && a.maxY > b.minY + 1e-4;
}

export function pointInZoneRect(planXFt: number, planYFt: number, rect: ZoneRectPlanFt): boolean {
  return (
    planXFt >= rect.minX - 1e-4 &&
    planXFt <= rect.maxX + 1e-4 &&
    planYFt >= rect.minY - 1e-4 &&
    planYFt <= rect.maxY + 1e-4
  );
}

export function findOverlappingZones(
  zones: readonly FacilityZoneDefinition[],
  candidate: ZoneRectPlanFt,
  ignoreZoneId?: string,
): FacilityZoneDefinition[] {
  return zones.filter((z) => z.id !== ignoreZoneId && rectsOverlap(candidate, z.rect));
}

export function validateZonePlacement(
  floorId: FloorLevelId,
  zoneType: FacilityZoneType,
  rawRect: ZoneRectPlanFt,
  existingZones: readonly FacilityZoneDefinition[],
  ignoreZoneId?: string,
): { ok: boolean; rect: ZoneRectPlanFt; error?: string } {
  const meta = FACILITY_ZONE_TYPE_META[zoneType];
  if (meta.groundFloorOnly && floorId !== 'L00') {
    return {
      ok: false,
      rect: normalizeZoneRect(rawRect),
      error: `${meta.label} is restricted to ground floor L00.`,
    };
  }
  const rect = normalizeZoneRect(rawRect);
  if (rect.maxX - rect.minX < SNAP_FT || rect.maxY - rect.minY < SNAP_FT) {
    return {
      ok: false,
      rect,
      error: 'Zone width and depth must each be at least 5 ft.',
    };
  }
  const overlaps = findOverlappingZones(existingZones, rect, ignoreZoneId);
  if (overlaps.length > 0) {
    return {
      ok: false,
      rect,
      error: `Overlaps existing zone(s): ${overlaps.map((o) => o.name).join(', ')}.`,
    };
  }
  return { ok: true, rect };
}

export function parseBayBounds(bayId: string): ZoneRectPlanFt | null {
  const match = /^M(\d{2})$/.exec(bayId.trim().toUpperCase());
  if (!match) return null;
  const idx = Number(match[1]) - 1;
  if (idx < 0 || idx >= 50) return null;
  const row = Math.floor(idx / 10);
  const col = idx % 10;
  return {
    minX: col * 100,
    maxX: (col + 1) * 100,
    minY: row * 100,
    maxY: (row + 1) * 100,
  };
}

/**
 * Assigns an entire 100×100 ft structural bay to a zone type cleanly without overlap.
 * Existing zones completely contained inside the bay are replaced; zones strictly outside
 * are trimmed out; partial cross-bay overlaps require splitting or editing first.
 */
export function assignZoneToBay(
  config: MasterFacilityZoningConfig,
  floorId: FloorLevelId,
  bayId: string,
  zoneType: FacilityZoneType,
  customName?: string,
): ZoningMutationResult {
  const bayRect = parseBayBounds(bayId);
  if (!bayRect) {
    return { ok: false, config, error: `Invalid structural bay ID "${bayId}".` };
  }
  return combineAdjacentBaysIntoZone(config, floorId, [bayId], zoneType, customName);
}

/** Combines one or more contiguous bays forming an exact rectangle into one unified zone. */
export function combineAdjacentBaysIntoZone(
  config: MasterFacilityZoningConfig,
  floorId: FloorLevelId,
  bayIds: readonly string[],
  zoneType: FacilityZoneType,
  customName?: string,
): ZoningMutationResult {
  if (bayIds.length === 0) {
    return { ok: false, config, error: 'Select at least one structural bay.' };
  }
  const uniqueBays = Array.from(new Set(bayIds.map((b) => b.trim().toUpperCase())));
  const bounds = uniqueBays.map(parseBayBounds);
  if (bounds.some((b) => b === null)) {
    return { ok: false, config, error: 'One or more selected structural bay IDs are invalid.' };
  }
  const validBounds = bounds as ZoneRectPlanFt[];

  const minX = Math.min(...validBounds.map((b) => b.minX));
  const maxX = Math.max(...validBounds.map((b) => b.maxX));
  const minY = Math.min(...validBounds.map((b) => b.minY));
  const maxY = Math.max(...validBounds.map((b) => b.maxY));
  const expectedBays = ((maxX - minX) / 100) * ((maxY - minY) / 100);
  if (expectedBays !== uniqueBays.length) {
    return {
      ok: false,
      config,
      error: 'Selected bays must form a contiguous rectangular block (no L-shapes or gaps).',
    };
  }

  const targetRect: ZoneRectPlanFt = { minX, maxX, minY, maxY };
  const floorPlan = config.floors[floorId];

  // Replace zones completely inside targetRect; reject zones that only partially cross targetRect boundary
  const surviving: FacilityZoneDefinition[] = [];
  for (const z of floorPlan.zones) {
    if (!rectsOverlap(z.rect, targetRect)) {
      surviving.push(z);
    } else {
      const fullyInside =
        z.rect.minX >= targetRect.minX - 1e-4 &&
        z.rect.maxX <= targetRect.maxX + 1e-4 &&
        z.rect.minY >= targetRect.minY - 1e-4 &&
        z.rect.maxY <= targetRect.maxY + 1e-4;
      if (!fullyInside) {
        return {
          ok: false,
          config,
          error: `Zone "${z.name}" crosses outside ${uniqueBays.join(', ')}. Subdivide or edit it before combining bays.`,
        };
      }
    }
  }

  const check = validateZonePlacement(floorId, zoneType, targetRect, surviving);
  if (!check.ok) {
    return { ok: false, config, error: check.error };
  }

  const meta = FACILITY_ZONE_TYPE_META[zoneType];
  const labelSuffix =
    uniqueBays.length === 1 ? uniqueBays[0] : `${uniqueBays[0]}–${uniqueBays[uniqueBays.length - 1]}`;
  const newZone: FacilityZoneDefinition = {
    id: `${floorId}-Z-${meta.shortCode}-${Date.now().toString(36).slice(-4).toUpperCase()}-${surviving.length + 1}`,
    floorId,
    name: customName?.trim() || `${meta.label} (${labelSuffix})`,
    zoneType,
    rect: check.rect,
    bayIds: deriveBayIdsForRect(check.rect),
  };

  return {
    ok: true,
    createdOrUpdatedZoneId: newZone.id,
    config: {
      ...config,
      floors: {
        ...config.floors,
        [floorId]: {
          ...floorPlan,
          zones: [...surviving, newZone],
        },
      },
    },
  };
}

/** Subdivides an existing zone cleanly into two adjacent non-overlapping zones snapped to 5 ft. */
export function subdivideZone(
  config: MasterFacilityZoningConfig,
  floorId: FloorLevelId,
  zoneId: string,
  axis: 'horizontal' | 'vertical',
  splitPct = 50,
  secondZoneType?: FacilityZoneType,
): ZoningMutationResult {
  const floorPlan = config.floors[floorId];
  const target = floorPlan.zones.find((z) => z.id === zoneId);
  if (!target) {
    return { ok: false, config, error: `Zone "${zoneId}" not found on ${floorId}.` };
  }

  const secondaryType = secondZoneType ?? target.zoneType;
  const secondaryMeta = FACILITY_ZONE_TYPE_META[secondaryType];
  if (secondaryMeta.groundFloorOnly && floorId !== 'L00') {
    return {
      ok: false,
      config,
      error: `${secondaryMeta.label} cannot be placed on elevated floor ${floorId}.`,
    };
  }

  const clampedPct = Math.max(15, Math.min(85, splitPct)) / 100;
  const { minX, maxX, minY, maxY } = target.rect;
  let rectA: ZoneRectPlanFt;
  let rectB: ZoneRectPlanFt;

  if (axis === 'vertical') {
    const width = maxX - minX;
    if (width < 10) {
      return { ok: false, config, error: 'Zone is too narrow (< 10 ft) to subdivide vertically.' };
    }
    const splitX = Math.max(minX + SNAP_FT, Math.min(maxX - SNAP_FT, snap5(minX + width * clampedPct)));
    rectA = { minX, maxX: splitX, minY, maxY };
    rectB = { minX: splitX, maxX, minY, maxY };
  } else {
    const depth = maxY - minY;
    if (depth < 10) {
      return { ok: false, config, error: 'Zone is too shallow (< 10 ft) to subdivide horizontally.' };
    }
    const splitY = Math.max(minY + SNAP_FT, Math.min(maxY - SNAP_FT, snap5(minY + depth * clampedPct)));
    rectA = { minX, maxX, minY, maxY: splitY };
    rectB = { minX, maxX, minY: splitY, maxY };
  }

  const zoneA: FacilityZoneDefinition = {
    ...target,
    name: `${target.name} (A)`,
    rect: rectA,
    bayIds: deriveBayIdsForRect(rectA),
  };
  const zoneB: FacilityZoneDefinition = {
    id: `${target.id}-B`,
    floorId,
    name: `${secondaryMeta.label} (${target.bayIds[0] ?? floorId}-B)`,
    zoneType: secondaryType,
    rect: rectB,
    bayIds: deriveBayIdsForRect(rectB),
  };

  return {
    ok: true,
    createdOrUpdatedZoneId: zoneA.id,
    config: {
      ...config,
      floors: {
        ...config.floors,
        [floorId]: {
          ...floorPlan,
          zones: floorPlan.zones.map((z) => (z.id === zoneId ? zoneA : z)).concat(zoneB),
        },
      },
    },
  };
}

/** Updates a zone's name, type, or 5 ft-snapped rectangle while preventing overlaps. */
export function updateZoneDefinition(
  config: MasterFacilityZoningConfig,
  floorId: FloorLevelId,
  zoneId: string,
  patch: {
    readonly name?: string;
    readonly zoneType?: FacilityZoneType;
    readonly rect?: ZoneRectPlanFt;
  },
): ZoningMutationResult {
  const floorPlan = config.floors[floorId];
  const existing = floorPlan.zones.find((z) => z.id === zoneId);
  if (!existing) {
    return { ok: false, config, error: `Zone "${zoneId}" not found on ${floorId}.` };
  }

  const nextType = patch.zoneType ?? existing.zoneType;
  const nextRect = patch.rect ?? existing.rect;
  const check = validateZonePlacement(floorId, nextType, nextRect, floorPlan.zones, zoneId);
  if (!check.ok) {
    return { ok: false, config, error: check.error };
  }

  const updated: FacilityZoneDefinition = {
    ...existing,
    name: patch.name !== undefined ? patch.name.trim() || existing.name : existing.name,
    zoneType: nextType,
    rect: check.rect,
    bayIds: deriveBayIdsForRect(check.rect),
  };

  return {
    ok: true,
    createdOrUpdatedZoneId: updated.id,
    config: {
      ...config,
      floors: {
        ...config.floors,
        [floorId]: {
          ...floorPlan,
          zones: floorPlan.zones.map((z) => (z.id === zoneId ? updated : z)),
        },
      },
    },
  };
}

/** Removes a zone allocation cleanly, returning its footprint to unallocated_space. */
export function removeZone(
  config: MasterFacilityZoningConfig,
  floorId: FloorLevelId,
  zoneId: string,
): ZoningMutationResult {
  const floorPlan = config.floors[floorId];
  if (!floorPlan.zones.some((z) => z.id === zoneId)) {
    return { ok: false, config, error: `Zone "${zoneId}" not found.` };
  }
  return {
    ok: true,
    config: {
      ...config,
      floors: {
        ...config.floors,
        [floorId]: {
          ...floorPlan,
          zones: floorPlan.zones.filter((z) => z.id !== zoneId),
        },
      },
    },
  };
}

export function serializeZoningConfig(config: MasterFacilityZoningConfig): string {
  return JSON.stringify(config, null, 2);
}

export function deserializeZoningConfig(rawJson: string): ZoningMutationResult {
  try {
    const parsed = JSON.parse(rawJson) as MasterFacilityZoningConfig;
    if (!parsed || !parsed.floors || !parsed.floors.L00 || !parsed.floors.L01 || !parsed.floors.L02) {
      throw new Error('Missing L00/L01/L02 floor plans.');
    }
    const sanitizedFloors: Record<FloorLevelId, FloorZoningPlan> = {
      L00: { floorId: 'L00', zones: [] },
      L01: { floorId: 'L01', zones: [] },
      L02: { floorId: 'L02', zones: [] },
    };

    for (const fid of ['L00', 'L01', 'L02'] as const) {
      const srcZones = parsed.floors[fid].zones;
      if (!Array.isArray(srcZones)) {
        throw new Error(`Invalid zones array on ${fid}.`);
      }
      const acc: FacilityZoneDefinition[] = [];
      for (const z of srcZones) {
        if (!z || typeof z.zoneType !== 'string' || !(z.zoneType in FACILITY_ZONE_TYPE_META)) {
          throw new Error(`Unknown zoneType "${String(z?.zoneType)}" on ${fid}.`);
        }
        const zType = z.zoneType as FacilityZoneType;
        const chk = validateZonePlacement(fid, zType, z.rect, acc);
        if (!chk.ok) {
          throw new Error(`${fid} "${z.name}": ${chk.error}`);
        }
        acc.push({
          id: String(z.id || `${fid}-${acc.length + 1}`),
          floorId: fid,
          name: String(z.name || FACILITY_ZONE_TYPE_META[zType].label),
          zoneType: zType,
          rect: chk.rect,
          bayIds: deriveBayIdsForRect(chk.rect),
        });
      }
      sanitizedFloors[fid] = { floorId: fid, zones: acc };
    }

    return {
      ok: true,
      config: {
        version: String(parsed.version || 'stage-05.0-v1'),
        name: String(parsed.name || 'Restored TRIDENT Layout'),
        floors: sanitizedFloors,
      },
    };
  } catch (err) {
    return {
      ok: false,
      config: { version: 'invalid', name: 'invalid', floors: { L00: { floorId: 'L00', zones: [] }, L01: { floorId: 'L01', zones: [] }, L02: { floorId: 'L02', zones: [] } } },
      error: err instanceof Error ? err.message : 'Failed to parse zoning JSON.',
    };
  }
}

/**
 * Evaluates a single operational floor plan against the underlying Stage 02.4 automation grid,
 * generating a mutually-exclusive 500,000 sq ft Engineering Area Schedule, affected node counts,
 * recalculated available rack positions, highway connectivity, and pedestrian separation checks.
 */
export function analyzeFloorZoning(
  plan: FloorZoningPlan,
  field: AutomationFieldData,
): FloorZoningAnalysis {
  const { floorId, zones } = plan;

  // 1. Pairwise overlap & ground-only checks
  const overlapPairs: Array<readonly [string, string]> = [];
  for (let i = 0; i < zones.length; i += 1) {
    for (let j = i + 1; j < zones.length; j += 1) {
      if (rectsOverlap(zones[i].rect, zones[j].rect)) {
        overlapPairs.push([zones[i].id, zones[j].id]);
      }
    }
  }
  const zeroOverlaps = overlapPairs.length === 0;
  const groundOnlyTypesValid =
    floorId === 'L00' ||
    zones.every((z) => !FACILITY_ZONE_TYPE_META[z.zoneType].groundFloorOnly);

  // 2. Track per-zone & per-bucket mutually exclusive 5x5 ft cells (exact 500,000 sq ft conservation)
  const bucketAreaMap = new Map<AreaScheduleBucket, number>();
  const bucketGrossMap = new Map<AreaScheduleBucket, number>();
  const bucketZoneCountMap = new Map<AreaScheduleBucket, number>();

  for (const zType of ALL_FACILITY_ZONE_TYPES) {
    bucketAreaMap.set(zType, 0);
    bucketGrossMap.set(zType, 0);
    bucketZoneCountMap.set(zType, 0);
  }
  bucketAreaMap.set('structural_columns_reserved', 0);
  bucketAreaMap.set('unallocated_space', 0);

  for (const z of zones) {
    const gross = (z.rect.maxX - z.rect.minX) * (z.rect.maxY - z.rect.minY);
    bucketGrossMap.set(z.zoneType, (bucketGrossMap.get(z.zoneType) ?? 0) + gross);
    bucketZoneCountMap.set(z.zoneType, (bucketZoneCountMap.get(z.zoneType) ?? 0) + 1);
  }

  interface MutableImpact {
    grossAreaSqFt: number;
    netCellAreaSqFt: number;
    columnDeductSqFt: number;
    total: number;
    st: number;
    bf: number;
    hw: number;
    tr: number;
    rs: number;
    rackPos: number;
  }
  const impactAccum = new Map<string, MutableImpact>();
  for (const z of zones) {
    impactAccum.set(z.id, {
      grossAreaSqFt: (z.rect.maxX - z.rect.minX) * (z.rect.maxY - z.rect.minY),
      netCellAreaSqFt: 0,
      columnDeductSqFt: 0,
      total: 0,
      st: 0,
      bf: 0,
      hw: 0,
      tr: 0,
      rs: 0,
      rackPos: 0,
    });
  }

  const nodeZoneMap = new Map<string, FacilityZoneDefinition | null>();
  const separationViolationSet = new Set<string>();
  let baselineStorageNodes = 0;

  for (const node of field.nodes) {
    const cellArea = node.cellWidthFt * node.cellDepthFt;
    if (node.classification === 'ST' && node.rackEligible) {
      baselineStorageNodes += 1;
    }

    const matchedZone =
      zones.find((z) => pointInZoneRect(node.planXFt, node.planYFt, z.rect)) ?? null;
    nodeZoneMap.set(node.id, matchedZone);

    if (matchedZone) {
      const imp = impactAccum.get(matchedZone.id)!;
      imp.total += 1;
      if (node.classification === 'ST') imp.st += 1;
      else if (node.classification === 'BF') imp.bf += 1;
      else if (node.classification === 'HW') imp.hw += 1;
      else if (node.classification === 'TR') imp.tr += 1;
      else if (node.classification === 'RS') imp.rs += 1;
    }

    // Mutually-exclusive 500,000 sq ft schedule attribution
    if (node.subType === 'pillar_exclusion') {
      bucketAreaMap.set(
        'structural_columns_reserved',
        (bucketAreaMap.get('structural_columns_reserved') ?? 0) + cellArea,
      );
      if (matchedZone) {
        impactAccum.get(matchedZone.id)!.columnDeductSqFt += cellArea;
      }
    } else if (node.subType === 'vertical_lift_shaft') {
      bucketAreaMap.set(
        'vertical_transportation',
        (bucketAreaMap.get('vertical_transportation') ?? 0) + cellArea,
      );
      if (matchedZone && matchedZone.zoneType === 'vertical_transportation') {
        impactAccum.get(matchedZone.id)!.netCellAreaSqFt += cellArea;
      }
    } else if (matchedZone) {
      bucketAreaMap.set(
        matchedZone.zoneType,
        (bucketAreaMap.get(matchedZone.zoneType) ?? 0) + cellArea,
      );
      const imp = impactAccum.get(matchedZone.id)!;
      imp.netCellAreaSqFt += cellArea;

      // Recalculate valid rack positions strictly inside automated_rack_storage zones,
      // excluding nodes immediately adjacent to primary highway intersections (turning clearance)
      if (
        FACILITY_ZONE_TYPE_META[matchedZone.zoneType].allowsAutomatedRacks &&
        node.classification === 'ST' &&
        node.rackEligible &&
        !node.obstructed
      ) {
        const mod = field.moduleById.get(node.moduleId);
        const nearPrimaryCrossroads =
          mod !== undefined &&
          Math.abs(node.localCol - mod.midColStart) <= 1 &&
          Math.abs(node.localRow - mod.midRowStart) <= 1;
        if (!nearPrimaryCrossroads) {
          imp.rackPos += 1;
        }
      }
    } else {
      bucketAreaMap.set(
        'unallocated_space',
        (bucketAreaMap.get('unallocated_space') ?? 0) + cellArea,
      );
    }
  }

  // 3. Check zone-type separation (pedestrian/dock/office/services vs robot zones & active highways)
  for (const zPed of zones) {
    if (!FACILITY_ZONE_TYPE_META[zPed.zoneType].isPedestrianOrVehicleZone) continue;
    for (const zRobot of zones) {
      if (
        FACILITY_ZONE_TYPE_META[zRobot.zoneType].isRobotZone &&
        rectsOverlap(zPed.rect, zRobot.rect)
      ) {
        separationViolationSet.add(`"${zPed.name}" overlaps automation zone "${zRobot.name}".`);
      }
    }
  }
  const separationViolations = Array.from(separationViolationSet);
  const pedestrianRobotSeparated = separationViolations.length === 0;

  // 4. Verify continuous robot highway connectivity (BFS across robot-navigable graph nodes)
  const isRobotPassable = (n: NavigationNode): boolean => {
    if (n.obstructed || (n.classification !== 'HW' && n.classification !== 'TR' && n.classification !== 'BF' && n.classification !== 'ST')) {
      return false;
    }
    const z = nodeZoneMap.get(n.id);
    if (!z) return false;
    return FACILITY_ZONE_TYPE_META[z.zoneType].isRobotZone;
  };

  const hwSeeds: NavigationNode[] = [];
  for (const n of field.nodes) {
    const z = nodeZoneMap.get(n.id);
    if (
      z &&
      (z.zoneType === 'external_robot_highways' || z.zoneType === 'internal_robot_highways') &&
      isRobotPassable(n)
    ) {
      hwSeeds.push(n);
    }
  }

  const visited = new Set<string>();
  const queue: NavigationNode[] = [];
  if (hwSeeds.length > 0) {
    visited.add(hwSeeds[0].id);
    queue.push(hwSeeds[0]);
  }
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    for (const nbrId of curr.neighbors) {
      if (visited.has(nbrId)) continue;
      const nbr = field.nodeById.get(nbrId);
      if (nbr && isRobotPassable(nbr)) {
        visited.add(nbrId);
        queue.push(nbr);
      }
    }
  }

  const disconnectedRobotZones: string[] = [];
  for (const z of zones) {
    if (!FACILITY_ZONE_TYPE_META[z.zoneType].isRobotZone) continue;
    const hasNavNodeInside = field.nodes.some(
      (n) => nodeZoneMap.get(n.id)?.id === z.id && isRobotPassable(n),
    );
    if (!hasNavNodeInside) {
      disconnectedRobotZones.push(`${z.name} (no robot travel nodes inside footprint)`);
      continue;
    }
    const reached = field.nodes.some(
      (n) => nodeZoneMap.get(n.id)?.id === z.id && visited.has(n.id),
    );
    if (!reached) {
      disconnectedRobotZones.push(`${z.name} (isolated from robot highway network)`);
    }
  }
  const robotHighwayContinuous = hwSeeds.length > 0 && disconnectedRobotZones.length === 0;

  // 5. Build exact 500,000 sq ft Engineering Area Schedule
  const grossFloorSqFt = FACILITY_LEN_FT * FACILITY_WID_FT;
  const scheduleRows: AreaScheduleRow[] = [];

  for (const zType of ALL_FACILITY_ZONE_TYPES) {
    const meta = FACILITY_ZONE_TYPE_META[zType];
    if (meta.groundFloorOnly && floorId !== 'L00' && (bucketZoneCountMap.get(zType) ?? 0) === 0) {
      continue;
    }
    const scheduleAreaSqFt = Math.round(bucketAreaMap.get(zType) ?? 0);
    const grossAreaSqFt = Math.round(bucketGrossMap.get(zType) ?? 0);
    const zoneCount = bucketZoneCountMap.get(zType) ?? 0;
    if (zoneCount === 0 && scheduleAreaSqFt === 0) continue;

    scheduleRows.push({
      key: zType,
      label: meta.label,
      shortCode: meta.shortCode,
      zoneCount,
      grossAreaSqFt,
      scheduleAreaSqFt,
      pctOfFloor: Number(((scheduleAreaSqFt / grossFloorSqFt) * 100).toFixed(2)),
      color: meta.fillColor,
      isAllocated: true,
    });
  }

  const structuralReservedSqFt = Math.round(bucketAreaMap.get('structural_columns_reserved') ?? 0);
  const unallocatedAreaSqFt = Math.round(bucketAreaMap.get('unallocated_space') ?? 0);

  scheduleRows.push({
    key: 'structural_columns_reserved',
    label: 'Structural Columns & Pillar Buffers (66 Cols)',
    shortCode: 'COL',
    zoneCount: 0,
    grossAreaSqFt: structuralReservedSqFt,
    scheduleAreaSqFt: structuralReservedSqFt,
    pctOfFloor: Number(((structuralReservedSqFt / grossFloorSqFt) * 100).toFixed(2)),
    color: '#94a3b8',
    isAllocated: true,
  });

  scheduleRows.push({
    key: 'unallocated_space',
    label: 'Unallocated Floor Space',
    shortCode: 'UNA',
    zoneCount: 0,
    grossAreaSqFt: unallocatedAreaSqFt,
    scheduleAreaSqFt: unallocatedAreaSqFt,
    pctOfFloor: Number(((unallocatedAreaSqFt / grossFloorSqFt) * 100).toFixed(2)),
    color: '#f8fafc',
    isAllocated: false,
  });

  const totalScheduleAreaSqFt = scheduleRows.reduce((s, r) => s + r.scheduleAreaSqFt, 0);
  const allocatedZoneAreaSqFt = scheduleRows
    .filter((r) => r.key !== 'unallocated_space' && r.key !== 'structural_columns_reserved')
    .reduce((s, r) => s + r.scheduleAreaSqFt, 0);

  const areaExact500k = Math.abs(totalScheduleAreaSqFt - grossFloorSqFt) <= 1;

  const zoneImpacts: ZoneNodeImpact[] = zones.map((z) => {
    const imp = impactAccum.get(z.id)!;
    return {
      zoneId: z.id,
      floorId,
      name: z.name,
      zoneType: z.zoneType,
      grossAreaSqFt: Math.round(imp.grossAreaSqFt),
      netCellAreaSqFt: Math.round(imp.netCellAreaSqFt),
      structuralColumnDeductionSqFt: Math.round(imp.columnDeductSqFt),
      totalAffectedNodes: imp.total,
      storageNodes: imp.st,
      bufferNodes: imp.bf,
      highwayNodes: imp.hw,
      travelNodes: imp.tr,
      restrictedNodes: imp.rs,
      recalculatedRackPositions: imp.rackPos,
    };
  });

  const storageZoneGrossSqFt = Math.round(bucketGrossMap.get('automated_rack_storage') ?? 0);
  const recalculatedAvailableRackPositions = zoneImpacts.reduce(
    (s, imp) => s + imp.recalculatedRackPositions,
    0,
  );

  const allValid =
    zeroOverlaps &&
    areaExact500k &&
    groundOnlyTypesValid &&
    robotHighwayContinuous &&
    pedestrianRobotSeparated;

  return {
    floorId,
    grossFloorSqFt,
    allocatedZoneAreaSqFt,
    structuralReservedSqFt,
    unallocatedAreaSqFt,
    totalScheduleAreaSqFt,
    storageZoneGrossSqFt,
    recalculatedAvailableRackPositions,
    baselineStorageNodes,
    scheduleRows,
    zoneImpacts,
    zoneImpactById: new Map(zoneImpacts.map((zi) => [zi.zoneId, zi])),
    validation: {
      zeroOverlaps,
      overlapPairs,
      areaExact500k,
      groundOnlyTypesValid,
      robotHighwayContinuous,
      disconnectedRobotZones,
      pedestrianRobotSeparated,
      separationViolations,
      allValid,
    },
  };
}

export function analyzeMasterFacilityZoning(
  config: MasterFacilityZoningConfig,
  floorFields: readonly AutomationFieldData[],
): MasterZoningAnalysis {
  const floors: Record<FloorLevelId, FloorZoningAnalysis> = {
    L00: analyzeFloorZoning(config.floors.L00, floorFields[0]),
    L01: analyzeFloorZoning(config.floors.L01, floorFields[1]),
    L02: analyzeFloorZoning(config.floors.L02, floorFields[2]),
  };
  const list = [floors.L00, floors.L01, floors.L02];
  return {
    floors,
    totalGrossAreaSqFt: list.reduce((s, f) => s + f.grossFloorSqFt, 0),
    totalAllocatedSqFt: list.reduce(
      (s, f) => s + f.allocatedZoneAreaSqFt + f.structuralReservedSqFt,
      0,
    ),
    totalUnallocatedSqFt: list.reduce((s, f) => s + f.unallocatedAreaSqFt, 0),
    totalAvailableRackPositions: list.reduce(
      (s, f) => s + f.recalculatedAvailableRackPositions,
      0,
    ),
    allFloorsValid: list.every((f) => f.validation.allValid),
  };
}
