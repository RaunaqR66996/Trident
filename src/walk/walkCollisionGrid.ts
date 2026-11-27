import type { FacilityDeploymentData } from '../equipment/facilityDeploymentTypes';
import type { MasterFacilityData } from '../facility/masterFacilityTypes';
import type { InboundOperationsData } from '../inbound/inboundOperationsTypes';
import type { StructuralFrameworkData } from '../model/structuralFramework';
import type { StructuralModelData } from '../model/structuralModel';
import type { OutboundOperationsData } from '../outbound/outboundOperationsTypes';
import type { ReserveStorageModel } from '../reserve/reserveStorageTypes';
import type { FloorLevelId } from '../types/viewport';
import type { VerticalTransportModel } from '../vertical/verticalTransportTypes';
import type {
  WalkColliderBox,
  WalkNavigationMode,
  WalkSpatialCollisionGrid,
} from './tridentWalkTypes';

const CELL_SIZE_FT = 24;
const PEDESTRIAN_RADIUS_FT = 1.65;

function pushSegmentedWallCollider(
  pushBox: (box: WalkColliderBox) => void,
  opts: {
    idPrefix: string;
    label: string;
    floorId: FloorLevelId;
    category: WalkColliderBox['category'];
    axis: 'x' | 'z';
    fixedCoord: number;
    thicknessFt: number;
    spanMin: number;
    spanMax: number;
    minY: number;
    maxY: number;
    openings?: ReadonlyArray<{ center: number; width: number }>;
  }
) {
  const halfT = opts.thicknessFt / 2;
  const sortedOpenings = [...(opts.openings ?? [])]
    .map((o) => ({
      min: Math.max(opts.spanMin, o.center - o.width / 2),
      max: Math.min(opts.spanMax, o.center + o.width / 2),
    }))
    .filter((o) => o.max > o.min)
    .sort((a, b) => a.min - b.min);

  const segments: Array<[number, number]> = [];
  let cursor = opts.spanMin;
  for (const op of sortedOpenings) {
    if (op.min > cursor + 0.5) {
      segments.push([cursor, op.min]);
    }
    cursor = Math.max(cursor, op.max);
  }
  if (opts.spanMax > cursor + 0.5) {
    segments.push([cursor, opts.spanMax]);
  }

  segments.forEach(([s0, s1], idx) => {
    const minX = opts.axis === 'x' ? s0 : opts.fixedCoord - halfT;
    const maxX = opts.axis === 'x' ? s1 : opts.fixedCoord + halfT;
    const minZ = opts.axis === 'z' ? s0 : opts.fixedCoord - halfT;
    const maxZ = opts.axis === 'z' ? s1 : opts.fixedCoord + halfT;
    pushBox({
      id: `${opts.idPrefix}-${idx}`,
      label: opts.label,
      floorId: opts.floorId,
      minX,
      maxX,
      minZ,
      maxZ,
      minY: opts.minY,
      maxY: opts.maxY,
      category: opts.category,
    });
  });
}

function addBoxToSpatialHash(
  grid: Map<string, WalkColliderBox[]>,
  box: WalkColliderBox
) {
  const cx0 = Math.floor((box.minX - PEDESTRIAN_RADIUS_FT) / CELL_SIZE_FT);
  const cx1 = Math.floor((box.maxX + PEDESTRIAN_RADIUS_FT) / CELL_SIZE_FT);
  const cz0 = Math.floor((box.minZ - PEDESTRIAN_RADIUS_FT) / CELL_SIZE_FT);
  const cz1 = Math.floor((box.maxZ + PEDESTRIAN_RADIUS_FT) / CELL_SIZE_FT);

  for (let cx = cx0; cx <= cx1; cx += 1) {
    for (let cz = cz0; cz <= cz1; cz += 1) {
      const key = `${cx}:${cz}`;
      let list = grid.get(key);
      if (!list) {
        list = [];
        grid.set(key, list);
      }
      list.push(box);
    }
  }
}

/**
 * Spatially accelerated 2D+elevation collision hash indexing modeled structural columns,
 * racks, workstations, reserve storage blocks, inbound/outbound machinery, vertical shafts,
 * the preserved external compound boundary wall, and retained enclosed rooms (Z05 MEP/Offices).
 * Inter-zone operational boundaries (Z01–Z05) remain open-plan with zero partition colliders.
 */
export function buildWalkCollisionGrid(inputs: {
  structuralModel: StructuralModelData;
  framework: StructuralFrameworkData;
  masterFacility: MasterFacilityData;
  facilityDeployment: FacilityDeploymentData;
  inboundOperations: InboundOperationsData;
  reserveStorage: ReserveStorageModel;
  outboundOperations: OutboundOperationsData;
  verticalTransport?: VerticalTransportModel;
}): WalkSpatialCollisionGrid {
  const {
    structuralModel,
    framework,
    masterFacility,
    facilityDeployment,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
  } = inputs;

  const floorElevations: Record<FloorLevelId, number> = {
    L00: structuralModel.elevations.datumFt,
    L01: framework.firstFloorFflFt,
    L02: framework.secondFloorFflFt,
  };

  const cellsByFloor: Record<FloorLevelId, Map<string, WalkColliderBox[]>> = {
    L00: new Map(),
    L01: new Map(),
    L02: new Map(),
  };
  const collidersByFloorCount: Record<FloorLevelId, number> = {
    L00: 0,
    L01: 0,
    L02: 0,
  };

  const pushBox = (box: WalkColliderBox) => {
    addBoxToSpatialHash(cellsByFloor[box.floorId], box);
    collidersByFloorCount[box.floorId] += 1;
  };

  // 1. Structural Columns across all 3 levels
  for (const col of structuralModel.columns) {
    const hw = col.widthXFt / 2;
    const hd = col.depthYFt / 2;
    for (const fid of ['L00', 'L01', 'L02'] as const) {
      pushBox({
        id: `${col.id}-${fid}`,
        label: `Structural Column ${col.id}`,
        floorId: fid,
        minX: col.worldX - hw,
        maxX: col.worldX + hw,
        minZ: col.worldZ - hd,
        maxZ: col.worldZ + hd,
        minY: floorElevations[fid],
        maxY: floorElevations[fid] + 18,
        category: 'column',
      });
    }
  }

  // 2. Deployed Z02 Racks & Workstations per floor
  for (const fid of ['L00', 'L01', 'L02'] as const) {
    const fd = facilityDeployment.floors[fid];
    const baseY = floorElevations[fid];
    for (const rack of fd.racks) {
      const hw = rack.widthFt / 2;
      const hd = rack.depthFt / 2;
      pushBox({
        id: rack.id,
        label: `Rack ${rack.id}`,
        floorId: fid,
        minX: rack.worldX - hw,
        maxX: rack.worldX + hw,
        minZ: rack.worldZ - hd,
        maxZ: rack.worldZ + hd,
        minY: baseY,
        maxY: baseY + rack.heightFt,
        category: 'rack',
      });
    }
    for (const st of fd.stations) {
      const hw = st.widthFt / 2;
      const hd = st.depthFt / 2;
      pushBox({
        id: st.id,
        label: st.label,
        floorId: fid,
        minX: st.worldX - hw,
        maxX: st.worldX + hw,
        minZ: st.worldZ - hd,
        maxZ: st.worldZ + hd,
        minY: baseY,
        maxY: baseY + 10,
        category: 'station',
      });
    }
  }

  // 3. Z04 Reserve Storage Blocks (L00)
  for (const block of reserveStorage.blocks) {
    pushBox({
      id: block.blockId,
      label: block.name,
      floorId: 'L00',
      minX: block.boundsFt.minX,
      maxX: block.boundsFt.maxX,
      minZ: block.boundsFt.minZ,
      maxZ: block.boundsFt.maxZ,
      minY: 0,
      maxY: block.heightFt,
      category: 'reserve',
    });
  }

  // 4. Z01 Inbound & Z03 Outbound machinery (skipping open truck aprons/walkable staging)
  for (const inb of inboundOperations.assets) {
    if (
      inb.category === 'trailer_unloading' ||
      inb.category === 'receiving_dock' ||
      inb.category === 'pallet_staging_lane'
    ) {
      continue;
    }
    pushBox({
      id: inb.id,
      label: inb.name,
      floorId: 'L00',
      minX: inb.worldBounds.minX,
      maxX: inb.worldBounds.maxX,
      minZ: inb.worldBounds.minZ,
      maxZ: inb.worldBounds.maxZ,
      minY: 0,
      maxY: inb.envelopeFt.heightY,
      category: 'inbound',
    });
  }

  for (const out of outboundOperations.assets) {
    if (
      out.category === 'outbound_dock_door' ||
      out.category === 'carrier_lane' ||
      out.category.endsWith('_staging')
    ) {
      continue;
    }
    pushBox({
      id: out.id,
      label: out.name,
      floorId: 'L00',
      minX: out.worldBounds.minX,
      maxX: out.worldBounds.maxX,
      minZ: out.worldBounds.minZ,
      maxZ: out.worldBounds.maxZ,
      minY: 0,
      maxY: out.envelopeFt.heightY,
      category: 'outbound',
    });
  }

  // 5. Preserved External Compound Perimeter Walls (L00) with open yard entry gates
  const b = masterFacility.bounds;
  const extT = masterFacility.assumptions.exteriorWallThicknessFt;
  pushSegmentedWallCollider(pushBox, {
    idPrefix: 'EXT-WALL-N',
    label: 'External Compound North Wall',
    floorId: 'L00',
    category: 'wall',
    axis: 'x',
    fixedCoord: b.minZ + extT / 2,
    thicknessFt: extT,
    spanMin: b.minX,
    spanMax: b.maxX,
    minY: 0,
    maxY: 36,
    openings: [{ center: 0, width: 36 }],
  });
  pushSegmentedWallCollider(pushBox, {
    idPrefix: 'EXT-WALL-S',
    label: 'External Compound South Wall',
    floorId: 'L00',
    category: 'wall',
    axis: 'x',
    fixedCoord: b.maxZ - extT / 2,
    thicknessFt: extT,
    spanMin: b.minX,
    spanMax: b.maxX,
    minY: 0,
    maxY: 36,
    openings: [{ center: 0, width: 36 }],
  });
  pushSegmentedWallCollider(pushBox, {
    idPrefix: 'EXT-WALL-W',
    label: 'External Compound West Wall',
    floorId: 'L00',
    category: 'wall',
    axis: 'z',
    fixedCoord: b.minX + extT / 2,
    thicknessFt: extT,
    spanMin: b.minZ,
    spanMax: b.maxZ,
    minY: 0,
    maxY: 40,
    openings: [{ center: 0, width: 36 }],
  });
  pushSegmentedWallCollider(pushBox, {
    idPrefix: 'EXT-WALL-E',
    label: 'External Compound East Wall',
    floorId: 'L00',
    category: 'wall',
    axis: 'z',
    fixedCoord: b.maxX - extT / 2,
    thicknessFt: extT,
    spanMin: b.minZ,
    spanMax: b.maxZ,
    minY: 0,
    maxY: 28,
    openings: [{ center: 0, width: 36 }],
  });

  // 6. Retained Fire-Rated MEP & Necessary Enclosed Z05 Rooms (with walkable doorways)
  // NOTE: No colliders are added for open-plan Z01–Z05 zone boundaries (TRD-IF-*).
  const encWallT = Math.max(0.75, masterFacility.assumptions.interiorWallThicknessFt);
  for (const enc of masterFacility.retainedEnclosures) {
    const eb = enc.worldBounds;
    const midX = (eb.minX + eb.maxX) / 2;
    const midZ = (eb.minZ + eb.maxZ) / 2;
    const lobbyDoorNorth =
      enc.id === 'TRD-ENC-WELFARE' ? [{ center: midX, width: 14 }] : undefined;
    const lobbyDoorSouth =
      enc.id === 'TRD-ENC-OPS-OFFICE' ? [{ center: midX, width: 14 }] : undefined;

    pushSegmentedWallCollider(pushBox, {
      idPrefix: `${enc.id}-N`,
      label: enc.label,
      floorId: enc.floorId,
      category: 'enclosure',
      axis: 'x',
      fixedCoord: eb.minZ,
      thicknessFt: encWallT,
      spanMin: eb.minX,
      spanMax: eb.maxX,
      minY: eb.minY,
      maxY: eb.maxY,
      openings:
        enc.doorOpening.wall === 'north'
          ? [{ center: enc.doorOpening.centerAlongFt, width: enc.doorOpening.widthFt }]
          : lobbyDoorNorth,
    });
    pushSegmentedWallCollider(pushBox, {
      idPrefix: `${enc.id}-S`,
      label: enc.label,
      floorId: enc.floorId,
      category: 'enclosure',
      axis: 'x',
      fixedCoord: eb.maxZ,
      thicknessFt: encWallT,
      spanMin: eb.minX,
      spanMax: eb.maxX,
      minY: eb.minY,
      maxY: eb.maxY,
      openings:
        enc.doorOpening.wall === 'south'
          ? [{ center: enc.doorOpening.centerAlongFt, width: enc.doorOpening.widthFt }]
          : lobbyDoorSouth,
    });
    pushSegmentedWallCollider(pushBox, {
      idPrefix: `${enc.id}-W`,
      label: enc.label,
      floorId: enc.floorId,
      category: 'enclosure',
      axis: 'z',
      fixedCoord: eb.minX,
      thicknessFt: encWallT,
      spanMin: eb.minZ,
      spanMax: eb.maxZ,
      minY: eb.minY,
      maxY: eb.maxY,
      openings:
        enc.doorOpening.wall === 'west'
          ? [{ center: enc.doorOpening.centerAlongFt, width: enc.doorOpening.widthFt }]
          : undefined,
    });
    pushSegmentedWallCollider(pushBox, {
      idPrefix: `${enc.id}-E`,
      label: enc.label,
      floorId: enc.floorId,
      category: 'enclosure',
      axis: 'z',
      fixedCoord: eb.maxX,
      thicknessFt: encWallT,
      spanMin: eb.minZ,
      spanMax: eb.maxZ,
      minY: eb.minY,
      maxY: eb.maxY,
      openings:
        enc.doorOpening.wall === 'east'
          ? [{ center: enc.doorOpening.centerAlongFt, width: enc.doorOpening.widthFt }]
          : undefined,
    });
    void midZ;
  }

  // 7. Modeled Vertical Material Transport Shafts (L00/L01/L02 structural enclosures)
  if (verticalTransport) {
    for (const asset of verticalTransport.assets) {
      if (asset.equipmentType === 'transfer_conveyor') continue;
      const sb = asset.shaftBounds;
      for (const opening of asset.floorOpenings) {
        const fid = opening.floorId;
        pushBox({
          id: `${asset.equipmentId}-${fid}`,
          label: `${asset.name} (${asset.equipmentId})`,
          floorId: fid,
          minX: sb.minX,
          maxX: sb.maxX,
          minZ: sb.minZ,
          maxZ: sb.maxZ,
          minY: opening.elevationFt,
          maxY: opening.elevationFt + 18,
          category: 'shaft',
        });
      }
    }
  }

  const totalColliders =
    collidersByFloorCount.L00 + collidersByFloorCount.L01 + collidersByFloorCount.L02;

  return {
    cellSizeFt: CELL_SIZE_FT,
    floorElevations,
    facilityBounds: masterFacility.siteBounds,
    cellsByFloor,
    collidersByFloorCount,
    totalColliders,
  };
}

/**
 * Checks whether a continuous horizontal segment across a floor (e.g. crossing between Z01–Z05)
 * is completely free of solid wall or equipment colliders in the spatial collision grid.
 */
export function isSegmentClearOfColliders(
  grid: WalkSpatialCollisionGrid,
  floorId: FloorLevelId,
  fromXZ: readonly [number, number],
  toXZ: readonly [number, number],
  options?: { radiusFt?: number; stepFt?: number }
): { clear: boolean; blockedByLabel: string | null } {
  const radius = options?.radiusFt ?? PEDESTRIAN_RADIUS_FT;
  const stepFt = options?.stepFt ?? 2.0;
  const dx = toXZ[0] - fromXZ[0];
  const dz = toXZ[1] - fromXZ[1];
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / stepFt));

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = fromXZ[0] + dx * t;
    const pz = fromXZ[1] + dz * t;
    const nearby = queryNearbyColliders(grid, floorId, px, pz);
    for (const box of nearby) {
      if (intersectsCircleBox2D(px, pz, radius, box)) {
        return { clear: false, blockedByLabel: box.label };
      }
    }
  }
  return { clear: true, blockedByLabel: null };
}

function queryNearbyColliders(
  grid: WalkSpatialCollisionGrid,
  floorId: FloorLevelId,
  x: number,
  z: number
): WalkColliderBox[] {
  const floorCells = grid.cellsByFloor[floorId];
  const cx0 = Math.floor((x - PEDESTRIAN_RADIUS_FT - 2) / grid.cellSizeFt);
  const cx1 = Math.floor((x + PEDESTRIAN_RADIUS_FT + 2) / grid.cellSizeFt);
  const cz0 = Math.floor((z - PEDESTRIAN_RADIUS_FT - 2) / grid.cellSizeFt);
  const cz1 = Math.floor((z + PEDESTRIAN_RADIUS_FT + 2) / grid.cellSizeFt);

  const seen = new Set<string>();
  const hits: WalkColliderBox[] = [];
  for (let cx = cx0; cx <= cx1; cx += 1) {
    for (let cz = cz0; cz <= cz1; cz += 1) {
      const bucket = floorCells.get(`${cx}:${cz}`);
      if (!bucket) continue;
      for (const b of bucket) {
        if (!seen.has(b.id)) {
          seen.add(b.id);
          hits.push(b);
        }
      }
    }
  }
  return hits;
}

function intersectsCircleBox2D(
  x: number,
  z: number,
  radius: number,
  box: WalkColliderBox
): boolean {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

/**
 * Resolves frame-rate-independent movement with axis-separated sliding collision
 * against structural columns, racks, stations, and storage blocks in pedestrian/robot modes,
 * while clamping floor elevation cleanly and permitting free 3D inspection in Fly mode.
 */
export function resolveWalkMovement(
  grid: WalkSpatialCollisionGrid,
  floorId: FloorLevelId,
  currentPos: readonly [number, number, number],
  desiredPos: readonly [number, number, number],
  options: {
    mode: WalkNavigationMode;
    eyeHeightFt: number;
    radiusFt?: number;
  }
): {
  position: readonly [number, number, number];
  collided: boolean;
  hitColliderLabel: string | null;
} {
  const sb = grid.facilityBounds;
  const clampedSiteX = Math.max(sb.minX + 4, Math.min(sb.maxX - 4, desiredPos[0]));
  const clampedSiteZ = Math.max(sb.minZ + 4, Math.min(sb.maxZ - 4, desiredPos[2]));

  // Fly mode is explicitly unrestricted virtual engineering inspection above ground plane
  if (options.mode === 'fly') {
    const safeFlyY = Math.max(2.0, Math.min(260.0, desiredPos[1]));
    return {
      position: [clampedSiteX, safeFlyY, clampedSiteZ],
      collided: false,
      hitColliderLabel: null,
    };
  }

  const lockedY = grid.floorElevations[floorId] + options.eyeHeightFt;
  const radius = options.radiusFt ?? PEDESTRIAN_RADIUS_FT;

  let resolvedX = currentPos[0];
  let resolvedZ = currentPos[2];
  let collided = false;
  let hitLabel: string | null = null;

  // Axis X pass (swept in <=1.5 ft steps so fast movement never tunnels through 1 ft walls)
  const dx = clampedSiteX - currentPos[0];
  const xSteps = Math.max(1, Math.ceil(Math.abs(dx) / 1.5));
  for (let i = 1; i <= xSteps; i += 1) {
    const testX = currentPos[0] + (dx * i) / xSteps;
    const nearbyX = queryNearbyColliders(grid, floorId, testX, resolvedZ);
    let blocked = false;
    for (const box of nearbyX) {
      if (intersectsCircleBox2D(testX, resolvedZ, radius, box)) {
        collided = true;
        hitLabel = box.label;
        blocked = true;
        break;
      }
    }
    if (blocked) break;
    resolvedX = testX;
  }

  // Axis Z pass (swept in <=1.5 ft steps; enables smooth wall sliding)
  const dz = clampedSiteZ - currentPos[2];
  const zSteps = Math.max(1, Math.ceil(Math.abs(dz) / 1.5));
  for (let i = 1; i <= zSteps; i += 1) {
    const testZ = currentPos[2] + (dz * i) / zSteps;
    const nearbyZ = queryNearbyColliders(grid, floorId, resolvedX, testZ);
    let blocked = false;
    for (const box of nearbyZ) {
      if (intersectsCircleBox2D(resolvedX, testZ, radius, box)) {
        collided = true;
        hitLabel = hitLabel ?? box.label;
        blocked = true;
        break;
      }
    }
    if (blocked) break;
    resolvedZ = testZ;
  }

  return {
    position: [resolvedX, lockedY, resolvedZ],
    collided,
    hitColliderLabel: hitLabel,
  };
}
