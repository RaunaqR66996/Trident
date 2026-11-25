import * as THREE from 'three';
import { MODULE_OPERATION_META, type NavigationLayoutMode } from '../config/buildingConfig';
import type { AutomationFieldData, NavigationNode } from '../model/automationField';
import { buildInspectionSections } from '../model/explorerModel';
import type { StructuralModelData } from '../model/structuralModel';
import type { LodBias, LodTier } from '../types/rendering';
import type { SectionId, VisibilityState } from '../types/viewport';
import { BARCODE_ATLAS_RECTS, writeTileRectSafe } from './spatialAtlasHelper';

export interface LodThresholds {
  readonly orthoFarMaxZoom: number;
  readonly orthoMediumMaxZoom: number;
  readonly perspFarMinDist: number;
  readonly perspMediumMinDist: number;
}

export function getLodThresholds(lodBias: LodBias): LodThresholds {
  if (lodBias === 'aggressive') {
    return {
      orthoFarMaxZoom: 0.96,
      orthoMediumMaxZoom: 2.9,
      perspFarMinDist: 560,
      perspMediumMinDist: 185,
    };
  }
  if (lodBias === 'detail') {
    return {
      orthoFarMaxZoom: 0.5,
      orthoMediumMaxZoom: 1.5,
      perspFarMinDist: 1050,
      perspMediumMinDist: 360,
    };
  }
  return {
    orthoFarMaxZoom: 0.72,
    orthoMediumMaxZoom: 2.2,
    perspFarMinDist: 780,
    perspMediumMinDist: 260,
  };
}

/**
 * Classifies active camera distance/zoom into Far / Medium / Close LOD tiers.
 */
export function computeLodTier(
  camera: THREE.Camera,
  floorY: number,
  lodBias: LodBias,
  isMultiFloorOverview: boolean,
): LodTier {
  const th = getLodThresholds(lodBias);
  if (camera instanceof THREE.OrthographicCamera) {
    if (camera.zoom < th.orthoFarMaxZoom && isMultiFloorOverview) {
      return 'far';
    }
    if (camera.zoom < th.orthoFarMaxZoom * 0.72) {
      return 'far';
    }
    if (camera.zoom < th.orthoMediumMaxZoom) {
      return 'medium';
    }
    return 'close';
  }

  const dx = camera.position.x;
  const dy = camera.position.y - floorY;
  const dz = camera.position.z;
  const dist = Math.hypot(dx, dy, dz);

  if (dist > th.perspFarMinDist && (isMultiFloorOverview || dist > th.perspFarMinDist * 1.35)) {
    return 'far';
  }
  if (dist > th.perspMediumMinDist) {
    return 'medium';
  }
  return 'close';
}

/**
 * O(1) constant-time spatial lookup resolving any floor (worldX, worldZ) click
 * directly to its NavigationNode without Three.js per-instance raycasting across 60,000+ cells.
 */
export function pickNavigationNodeAtWorldXZ(
  field: AutomationFieldData,
  structuralModel: StructuralModelData,
  activeModuleIds: ReadonlySet<string>,
  worldX: number,
  worldZ: number,
): NavigationNode | null {
  const { xLines, yLines } = structuralModel;
  if (xLines.length < 2 || yLines.length < 2) return null;

  const minX = xLines[0].worldPositionFt;
  const maxX = xLines[xLines.length - 1].worldPositionFt;
  const minZ = yLines[0].worldPositionFt;
  const maxZ = yLines[yLines.length - 1].worldPositionFt;

  if (worldX < minX || worldX > maxX || worldZ < minZ || worldZ > maxZ) {
    return null;
  }

  let bayCol = -1;
  for (let c = 0; c < xLines.length - 1; c++) {
    if (worldX >= xLines[c].worldPositionFt && worldX <= xLines[c + 1].worldPositionFt) {
      bayCol = c;
      break;
    }
  }
  let bayRow = -1;
  for (let r = 0; r < yLines.length - 1; r++) {
    if (worldZ >= yLines[r].worldPositionFt && worldZ <= yLines[r + 1].worldPositionFt) {
      bayRow = r;
      break;
    }
  }
  if (bayCol < 0 || bayRow < 0) return null;

  const bayIdx = bayRow * field.bayCols + bayCol;
  const mod = field.modules[bayIdx];
  if (!mod || !activeModuleIds.has(mod.moduleId)) return null;

  const localCol = THREE.MathUtils.clamp(
    Math.floor((worldX - mod.minWorldX) / mod.stepXFt),
    0,
    mod.cols - 1,
  );
  const localRow = THREE.MathUtils.clamp(
    Math.floor((worldZ - mod.minWorldZ) / mod.stepZFt),
    0,
    mod.rows - 1,
  );

  return mod.nodes[localRow * mod.cols + localCol] ?? null;
}

export interface InstancedAtlasBatchBuffers {
  readonly count: number;
  readonly matrices: Float32Array;
  readonly tileRects: Float32Array;
  readonly colors: Float32Array | null;
}

export interface SpatialChunkBatchData {
  readonly chunkId: string;
  readonly sectionId: SectionId;
  readonly boundingBox: THREE.Box3;
  readonly boundingSphere: THREE.Sphere;
  readonly farZones: InstancedAtlasBatchBuffers;
  readonly farHighways: InstancedAtlasBatchBuffers;
  readonly mediumCorridors: InstancedAtlasBatchBuffers;
  readonly mediumStorage: InstancedAtlasBatchBuffers;
  readonly closeAtlas: InstancedAtlasBatchBuffers;
}

export interface FloorSpatialChunksResult {
  readonly chunks: readonly SpatialChunkBatchData[];
  readonly totalFarInstances: number;
  readonly totalMediumInstances: number;
  readonly totalCloseInstances: number;
}

function packPlaneSlot(
  matrices: Float32Array,
  idx: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sz: number,
): void {
  const o = idx * 16;
  matrices[o] = sx;
  matrices[o + 6] = -sz;
  matrices[o + 9] = 1;
  matrices[o + 12] = x;
  matrices[o + 13] = y;
  matrices[o + 14] = z;
  matrices[o + 15] = 1;
}

function hexToLinearRgb(hex: string, scratch: THREE.Color): [number, number, number] {
  scratch.set(hex);
  return [scratch.r, scratch.g, scratch.b];
}

/**
 * Partitions active modules into up to 5 spatial chunks (Sections A..E) and generates
 * tightly typed-array-packed Far, Medium, and Close LOD instanced batches using the shared barcode atlas.
 */
export function buildFloorSpatialChunks(
  field: AutomationFieldData,
  _structuralModel: StructuralModelData,
  activeModuleIds: ReadonlySet<string>,
  datumFt: number,
  visibility: VisibilityState,
  laneWidthFt: number,
  layoutMode: NavigationLayoutMode,
  rackLengthXFt: number,
  rackDepthZFt: number,
): FloorSpatialChunksResult {
  const scratchColor = new THREE.Color();
  const hwRgb = hexToLinearRgb('#2563eb', scratchColor);
  const trSecRgb = hexToLinearRgb('#0ea5e9', scratchColor);
  const trMntRgb = hexToLinearRgb('#64748b', scratchColor);
  const stFarRgb = hexToLinearRgb('#86efac', scratchColor);
  const whiteRgb: [number, number, number] = [1, 1, 1];

  const rackScaleX = Math.min(0.92, rackLengthXFt / Math.max(1, field.metrics.cellPitchXFt));
  const rackScaleZ = Math.min(0.92, rackDepthZFt / Math.max(1, field.metrics.cellPitchZFt));
  const hwScaleX =
    layoutMode === 'single_lane_optimized'
      ? Math.min(0.96, Math.max(0.55, laneWidthFt / Math.max(1, field.metrics.cellPitchXFt)))
      : 0.96;
  const hwScaleZ =
    layoutMode === 'single_lane_optimized'
      ? Math.min(0.96, Math.max(0.55, laneWidthFt / Math.max(1, field.metrics.cellPitchZFt)))
      : 0.96;
  const trScaleX = Math.min(0.94, hwScaleX);
  const trScaleZ = Math.min(0.94, hwScaleZ);

  const chunks: SpatialChunkBatchData[] = [];
  let totalFarInstances = 0;
  let totalMediumInstances = 0;
  let totalCloseInstances = 0;

  const sections = buildInspectionSections(field);
  for (const sec of sections) {
    const secModules = field.modules.filter(
      (m) =>
        m.bayCol >= sec.bayColStart &&
        m.bayCol <= sec.bayColEnd &&
        activeModuleIds.has(m.moduleId),
    );
    if (secModules.length === 0) continue;

    const bbox = new THREE.Box3();
    for (const m of secModules) {
      bbox.expandByPoint(new THREE.Vector3(m.minWorldX, datumFt - 0.5, m.minWorldZ));
      bbox.expandByPoint(new THREE.Vector3(m.maxWorldX, datumFt + 2.0, m.maxWorldZ));
    }
    const bsphere = new THREE.Sphere();
    bbox.getBoundingSphere(bsphere);

    // 1. FAR LOD: 1 operational zone pad per module + thin highway cross-strips (2 per module)
    const farZoneCount = secModules.length;
    const farZoneMatrices = new Float32Array(farZoneCount * 16);
    const farZoneTiles = new Float32Array(farZoneCount * 4);
    const farZoneColors = new Float32Array(farZoneCount * 3);

    const farHwCount = visibility.primaryHighways ? secModules.length * 2 : 0;
    const farHwMatrices = new Float32Array(farHwCount * 16);
    const farHwTiles = new Float32Array(farHwCount * 4);
    const farHwColors = new Float32Array(farHwCount * 3);

    let fHwIdx = 0;
    for (let mi = 0; mi < secModules.length; mi++) {
      const mod = secModules[mi];
      packPlaneSlot(
        farZoneMatrices,
        mi,
        mod.centerX,
        datumFt + 0.03,
        mod.centerZ,
        mod.spanXFt - 1.5,
        mod.spanZFt - 1.5,
      );
      writeTileRectSafe(farZoneTiles, mi, BARCODE_ATLAS_RECTS.solidWhite);
      const rgb =
        mod.operationType === 'storage'
          ? stFarRgb
          : hexToLinearRgb(MODULE_OPERATION_META[mod.operationType].tintColor, scratchColor);
      farZoneColors[mi * 3] = rgb[0];
      farZoneColors[mi * 3 + 1] = rgb[1];
      farZoneColors[mi * 3 + 2] = rgb[2];

      if (visibility.primaryHighways) {
        const hwX = mod.minWorldX + (mod.midColStart + 0.5) * mod.stepXFt;
        const hwZ = mod.minWorldZ + (mod.midRowStart + 0.5) * mod.stepZFt;
        const hwW = mod.stepXFt * (mod.midColEnd - mod.midColStart + 1) * hwScaleX;
        const hwD = mod.stepZFt * (mod.midRowEnd - mod.midRowStart + 1) * hwScaleZ;

        // N-S highway strip
        packPlaneSlot(farHwMatrices, fHwIdx, hwX, datumFt + 0.04, mod.centerZ, hwW, mod.spanZFt);
        writeTileRectSafe(farHwTiles, fHwIdx, BARCODE_ATLAS_RECTS.solidWhite);
        farHwColors[fHwIdx * 3] = hwRgb[0];
        farHwColors[fHwIdx * 3 + 1] = hwRgb[1];
        farHwColors[fHwIdx * 3 + 2] = hwRgb[2];
        fHwIdx += 1;

        // E-W highway strip
        packPlaneSlot(farHwMatrices, fHwIdx, mod.centerX, datumFt + 0.041, hwZ, mod.spanXFt, hwD);
        writeTileRectSafe(farHwTiles, fHwIdx, BARCODE_ATLAS_RECTS.solidWhite);
        farHwColors[fHwIdx * 3] = hwRgb[0];
        farHwColors[fHwIdx * 3 + 1] = hwRgb[1];
        farHwColors[fHwIdx * 3 + 2] = hwRgb[2];
        fHwIdx += 1;
      }
    }

    // 2. Count Medium & Close items accurately for exact typed-array allocation
    let medCorridorCount = 0;
    let medStorageCount = 0;
    let closeCount = 0;

    for (const mod of secModules) {
      for (const n of mod.nodes) {
        if (n.classification === 'HW' && visibility.primaryHighways) {
          medCorridorCount += 1;
        } else if (n.classification === 'TR' && visibility.secondaryHighways) {
          medCorridorCount += 1;
        } else if (
          (n.classification === 'ST' || n.classification === 'BF') &&
          visibility.storageBarcodes
        ) {
          medStorageCount += 1;
          closeCount += 1;
        } else if (n.classification === 'RS' && visibility.restrictedLocations) {
          closeCount += 1;
        }
        if (n.isIntersection && visibility.intersections) {
          closeCount += 1;
        }
        if (n.barcodeType === 'travel' && visibility.travelBarcodes) {
          closeCount += 1;
        }
      }
    }

    const medCorMatrices = new Float32Array(medCorridorCount * 16);
    const medCorTiles = new Float32Array(medCorridorCount * 4);
    const medCorColors = new Float32Array(medCorridorCount * 3);

    const medStoMatrices = new Float32Array(medStorageCount * 16);
    const medStoTiles = new Float32Array(medStorageCount * 4);

    const closeMatrices = new Float32Array(closeCount * 16);
    const closeTiles = new Float32Array(closeCount * 4);

    let mc = 0;
    let ms = 0;
    let cl = 0;

    for (const mod of secModules) {
      for (const n of mod.nodes) {
        if (n.classification === 'HW' && visibility.primaryHighways) {
          packPlaneSlot(
            medCorMatrices,
            mc,
            n.worldX,
            datumFt + 0.036,
            n.worldZ,
            n.cellWidthFt * hwScaleX,
            n.cellDepthFt * hwScaleZ,
          );
          writeTileRectSafe(medCorTiles, mc, BARCODE_ATLAS_RECTS.solidWhite);
          medCorColors[mc * 3] = hwRgb[0];
          medCorColors[mc * 3 + 1] = hwRgb[1];
          medCorColors[mc * 3 + 2] = hwRgb[2];
          mc += 1;
        } else if (n.classification === 'TR' && visibility.secondaryHighways) {
          packPlaneSlot(
            medCorMatrices,
            mc,
            n.worldX,
            datumFt + (n.isMaintenanceAccess ? 0.043 : 0.041),
            n.worldZ,
            n.cellWidthFt * trScaleX,
            n.cellDepthFt * trScaleZ,
          );
          writeTileRectSafe(medCorTiles, mc, BARCODE_ATLAS_RECTS.solidWhite);
          const col = n.isMaintenanceAccess ? trMntRgb : trSecRgb;
          medCorColors[mc * 3] = col[0];
          medCorColors[mc * 3 + 1] = col[1];
          medCorColors[mc * 3 + 2] = col[2];
          mc += 1;
        } else if (
          (n.classification === 'ST' || n.classification === 'BF') &&
          visibility.storageBarcodes
        ) {
          const sx = n.cellWidthFt * rackScaleX;
          const sz = n.cellDepthFt * rackScaleZ;
          packPlaneSlot(medStoMatrices, ms, n.worldX, datumFt + 0.072, n.worldZ, sx, sz);
          writeTileRectSafe(
            medStoTiles,
            ms,
            n.classification === 'BF'
              ? BARCODE_ATLAS_RECTS.bufferSimple
              : BARCODE_ATLAS_RECTS.storageSimple,
          );
          ms += 1;

          packPlaneSlot(
            closeMatrices,
            cl,
            n.worldX,
            datumFt + (n.classification === 'BF' ? 0.079 : 0.078),
            n.worldZ,
            sx,
            sz,
          );
          writeTileRectSafe(
            closeTiles,
            cl,
            n.classification === 'BF' ? BARCODE_ATLAS_RECTS.buffer : BARCODE_ATLAS_RECTS.storage,
          );
          cl += 1;
        } else if (n.classification === 'RS' && visibility.restrictedLocations) {
          packPlaneSlot(
            closeMatrices,
            cl,
            n.worldX,
            datumFt + 0.068,
            n.worldZ,
            n.cellWidthFt * 0.94,
            n.cellDepthFt * 0.94,
          );
          writeTileRectSafe(closeTiles, cl, BARCODE_ATLAS_RECTS.restricted);
          cl += 1;
        }

        if (n.isIntersection && visibility.intersections) {
          packPlaneSlot(
            closeMatrices,
            cl,
            n.worldX,
            datumFt + 0.06,
            n.worldZ,
            n.cellWidthFt * 0.86,
            n.cellDepthFt * 0.86,
          );
          writeTileRectSafe(closeTiles, cl, BARCODE_ATLAS_RECTS.intersection);
          cl += 1;
        }

        if (n.barcodeType === 'travel' && visibility.travelBarcodes) {
          packPlaneSlot(
            closeMatrices,
            cl,
            n.worldX,
            datumFt + 0.088,
            n.worldZ,
            n.cellWidthFt * 0.44,
            n.cellDepthFt * 0.44,
          );
          writeTileRectSafe(closeTiles, cl, BARCODE_ATLAS_RECTS.travel);
          cl += 1;
        }
      }
    }

    const closeColors = new Float32Array(closeCount * 3);
    for (let i = 0; i < closeCount; i++) {
      closeColors[i * 3] = whiteRgb[0];
      closeColors[i * 3 + 1] = whiteRgb[1];
      closeColors[i * 3 + 2] = whiteRgb[2];
    }

    totalFarInstances += farZoneCount + fHwIdx;
    totalMediumInstances += mc + ms;
    totalCloseInstances += mc + cl;

    chunks.push({
      chunkId: `${field.floorId}-SEC-${sec.id}`,
      sectionId: sec.id,
      boundingBox: bbox,
      boundingSphere: bsphere,
      farZones: {
        count: farZoneCount,
        matrices: farZoneMatrices,
        tileRects: farZoneTiles,
        colors: farZoneColors,
      },
      farHighways: {
        count: fHwIdx,
        matrices: farHwMatrices,
        tileRects: farHwTiles,
        colors: farHwColors,
      },
      mediumCorridors: {
        count: mc,
        matrices: medCorMatrices,
        tileRects: medCorTiles,
        colors: medCorColors,
      },
      mediumStorage: {
        count: ms,
        matrices: medStoMatrices,
        tileRects: medStoTiles,
        colors: null,
      },
      closeAtlas: {
        count: cl,
        matrices: closeMatrices,
        tileRects: closeTiles,
        colors: closeColors,
      },
    });
  }

  return {
    chunks,
    totalFarInstances,
    totalMediumInstances,
    totalCloseInstances,
  };
}
