import * as THREE from 'three';
import { MODULE_OPERATION_META, type ModuleOperationType } from '../config/buildingConfig';

export type AtlasTileId =
  | 'storage'
  | 'buffer'
  | 'travel'
  | 'intersection'
  | 'restricted'
  | 'storageSimple'
  | 'bufferSimple'
  | 'solidWhite';

export type TileRectTuple = readonly [uOffset: number, vOffset: number, uScale: number, vScale: number];

const COLS = 4;
const ROWS = 2;
const TILE_PX = 128;
const ATLAS_W = COLS * TILE_PX; // 512
const ATLAS_H = ROWS * TILE_PX; // 256
const PAD_U = 2 / ATLAS_W;
const PAD_V = 2 / ATLAS_H;

function tileRect(col: number, canvasRow: number): TileRectTuple {
  // CanvasTexture uses flipY = true by default: canvas row 0 is top row -> UV v in [0.5, 1.0]
  const uScale = 1 / COLS - PAD_U * 2;
  const vScale = 1 / ROWS - PAD_V * 2;
  const uOffset = col / COLS + PAD_U;
  const vOffset = 1 - (canvasRow + 1) / ROWS + PAD_V;
  return [uOffset, vOffset, uScale, vScale];
}

export const BARCODE_ATLAS_RECTS: Record<AtlasTileId, TileRectTuple> = {
  storage: tileRect(0, 0),
  buffer: tileRect(1, 0),
  travel: tileRect(2, 0),
  intersection: tileRect(3, 0),
  restricted: tileRect(0, 1),
  storageSimple: tileRect(1, 1),
  bufferSimple: tileRect(2, 1),
  solidWhite: tileRect(3, 1),
};

function createFallbackDataTexture(r: number, g: number, b: number, a: number): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, a]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

function finalizeAtlasTexture(
  canvas: HTMLCanvasElement,
  anisotropy = 4,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a single 512x256 texture atlas containing all detailed barcodes,
 * medium-LOD storage footprints, restricted hazard hatches, intersection markers,
 * and tintable highway quads (1 texture + 1 draw call across instanced layers).
 */
export function createBarcodeAtlasTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    return createFallbackDataTexture(255, 255, 255, 255);
  }

  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return createFallbackDataTexture(255, 255, 255, 255);
  }

  ctx.clearRect(0, 0, ATLAS_W, ATLAS_H);

  // Tile (0,0): Detailed green rack storage DataMatrix barcode
  {
    const ox = 0;
    const oy = 0;
    ctx.fillStyle = 'rgba(220, 252, 231, 0.94)';
    ctx.fillRect(ox + 6, oy + 6, TILE_PX - 12, TILE_PX - 12);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#15803d';
    ctx.strokeRect(ox + 6, oy + 6, TILE_PX - 12, TILE_PX - 12);
    ctx.fillStyle = '#166534';
    const d = 14;
    ctx.fillRect(ox + 10, oy + 10, d, d);
    ctx.fillRect(ox + TILE_PX - 10 - d, oy + 10, d, d);
    ctx.fillRect(ox + 10, oy + TILE_PX - 10 - d, d, d);
    ctx.fillRect(ox + TILE_PX - 10 - d, oy + TILE_PX - 10 - d, d, d);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(ox + 42, oy + 42, 44, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 48, oy + 48, 32, 32);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(ox + 52, oy + 52, 10, 10);
    ctx.fillRect(ox + 66, oy + 52, 10, 10);
    ctx.fillRect(ox + 52, oy + 66, 10, 10);
    ctx.fillRect(ox + 62, oy + 62, 12, 12);
  }

  // Tile (1,0): Detailed amber temporary buffer barcode
  {
    const ox = TILE_PX;
    const oy = 0;
    ctx.fillStyle = 'rgba(254, 243, 199, 0.95)';
    ctx.fillRect(ox + 6, oy + 6, TILE_PX - 12, TILE_PX - 12);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#b45309';
    ctx.setLineDash([12, 6]);
    ctx.strokeRect(ox + 6, oy + 6, TILE_PX - 12, TILE_PX - 12);
    ctx.setLineDash([]);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 42, oy + 42, 44, 44);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(ox + 48, oy + 48, 32, 32);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox + 54, oy + 54, 20, 8);
    ctx.fillRect(ox + 54, oy + 66, 20, 8);
  }

  // Tile (2,0): Travel floor fiducial barcode
  {
    const ox = TILE_PX * 2;
    const oy = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 10, oy + 10, TILE_PX - 20, TILE_PX - 20);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#1e1b4b';
    ctx.strokeRect(ox + 10, oy + 10, TILE_PX - 20, TILE_PX - 20);
    const cell = 18;
    const start = 37;
    const pattern = [
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 0],
    ];
    ctx.fillStyle = '#312e81';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (pattern[r][c] === 1) {
          ctx.fillRect(ox + start + c * cell, oy + start + r * cell, cell - 2, cell - 2);
        }
      }
    }
  }

  // Tile (3,0): Intersection & turning envelope reticle
  {
    const ox = TILE_PX * 3;
    const oy = 0;
    const cx = ox + TILE_PX / 2;
    const cy = oy + TILE_PX / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0284c7';
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx, cy + 24);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0369a1';
    ctx.stroke();
  }

  // Tile (0,1): Restricted exclusion hazard hatch
  {
    const ox = 0;
    const oy = TILE_PX;
    ctx.fillStyle = 'rgba(254, 226, 226, 0.9)';
    ctx.fillRect(ox + 4, oy + 4, TILE_PX - 8, TILE_PX - 8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 4, oy + 4, TILE_PX - 8, TILE_PX - 8);
    ctx.clip();
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.65)';
    ctx.lineWidth = 8;
    for (let offset = -TILE_PX; offset < TILE_PX * 2; offset += 24) {
      ctx.beginPath();
      ctx.moveTo(ox + offset, oy);
      ctx.lineTo(ox + offset + TILE_PX, oy + TILE_PX);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#b91c1c';
    ctx.strokeRect(ox + 4, oy + 4, TILE_PX - 8, TILE_PX - 8);
  }

  // Tile (1,1): Medium-LOD clean storage pad (low high-frequency aliasing)
  {
    const ox = TILE_PX;
    const oy = TILE_PX;
    ctx.fillStyle = 'rgba(187, 247, 208, 0.85)';
    ctx.fillRect(ox + 8, oy + 8, TILE_PX - 16, TILE_PX - 16);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#15803d';
    ctx.strokeRect(ox + 8, oy + 8, TILE_PX - 16, TILE_PX - 16);
  }

  // Tile (2,1): Medium-LOD clean buffer pad
  {
    const ox = TILE_PX * 2;
    const oy = TILE_PX;
    ctx.fillStyle = 'rgba(253, 230, 138, 0.88)';
    ctx.fillRect(ox + 8, oy + 8, TILE_PX - 16, TILE_PX - 16);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#b45309';
    ctx.strokeRect(ox + 8, oy + 8, TILE_PX - 16, TILE_PX - 16);
  }

  // Tile (3,1): Solid white tintable quad (multiplicative color via instanceColor)
  {
    const ox = TILE_PX * 3;
    const oy = TILE_PX;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox, oy, TILE_PX, TILE_PX);
  }

  return finalizeAtlasTexture(canvas, 4);
}

export interface PackedAtlasResult {
  readonly texture: THREE.Texture;
  readonly tileRects: ReadonlyMap<string, TileRectTuple>;
  readonly aspect: number;
}

/**
 * Packs all X and Y structural grid axis bubble labels into ONE GPU texture atlas.
 */
export function createGridBubbleAtlas(labels: readonly string[]): PackedAtlasResult {
  const tileRects = new Map<string, TileRectTuple>();
  const unique = Array.from(new Set(labels));
  if (typeof document === 'undefined' || unique.length === 0) {
    unique.forEach((l) => tileRects.set(l, [0, 0, 1, 1]));
    return {
      texture: createFallbackDataTexture(255, 255, 255, 255),
      tileRects,
      aspect: 1,
    };
  }

  const cell = 128;
  const cols = 8;
  const rows = Math.max(1, Math.ceil(unique.length / cols));
  const width = cols * cell;
  const height = THREE.MathUtils.ceilPowerOfTwo(rows * cell);
  const effectiveRows = height / cell;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      texture: createFallbackDataTexture(255, 255, 255, 255),
      tileRects,
      aspect: 1,
    };
  }

  ctx.clearRect(0, 0, width, height);
  const padU = 2 / width;
  const padV = 2 / height;

  unique.forEach((label, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ox = col * cell;
    const oy = row * cell;
    const cx = ox + cell / 2;
    const cy = oy + cell / 2;

    ctx.beginPath();
    ctx.arc(cx, cy, cell / 2 - 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    const fontSize = label.length >= 3 ? 44 : label.length === 2 ? 54 : 60;
    ctx.font = `800 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 2);

    tileRects.set(label, [
      col / cols + padU,
      1 - (row + 1) / effectiveRows + padV,
      1 / cols - padU * 2,
      1 / effectiveRows - padV * 2,
    ]);
  });

  return {
    texture: finalizeAtlasTexture(canvas, 4),
    tileRects,
    aspect: 1,
  };
}

/**
 * Packs all 50 module labels (e.g. "M01 · STR") onto ONE GPU texture atlas so
 * instanced module badges render in a single draw call instead of 50.
 */
export function createModuleLabelAtlas(
  modules: readonly { moduleId: string; operationType: ModuleOperationType }[],
): PackedAtlasResult {
  const tileRects = new Map<string, TileRectTuple>();
  const cellW = 256;
  const cellH = 96;
  const aspect = cellW / cellH;

  if (typeof document === 'undefined' || modules.length === 0) {
    modules.forEach((m) => tileRects.set(m.moduleId, [0, 0, 1, 1]));
    return {
      texture: createFallbackDataTexture(255, 255, 255, 255),
      tileRects,
      aspect,
    };
  }

  const cols = 8;
  const rows = Math.max(1, Math.ceil(modules.length / cols));
  const width = cols * cellW; // 2048
  const height = THREE.MathUtils.ceilPowerOfTwo(rows * cellH); // 1024 for 7 rows

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      texture: createFallbackDataTexture(255, 255, 255, 255),
      tileRects,
      aspect,
    };
  }

  ctx.clearRect(0, 0, width, height);
  const padU = 2 / width;
  const padV = 2 / height;
  const vTileSpan = cellH / height;

  modules.forEach((mod, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ox = col * cellW;
    const oy = row * cellH;
    const meta = MODULE_OPERATION_META[mod.operationType];

    ctx.beginPath();
    ctx.roundRect(ox + 6, oy + 6, cellW - 12, cellH - 12, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = meta.accentColor;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 38px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`${mod.moduleId} · ${meta.shortCode}`, ox + cellW / 2, oy + cellH / 2 + 2);

    tileRects.set(mod.moduleId, [
      col / cols + padU,
      1 - (oy + cellH) / height + padV,
      1 / cols - padU * 2,
      vTileSpan - padV * 2,
    ]);
  });

  return {
    texture: finalizeAtlasTexture(canvas, 4),
    tileRects,
    aspect,
  };
}

/**
 * Creates a WebGL 2 MeshBasicMaterial supporting per-instance UV sub-rectangle (`aTileRect`)
 * and Three.js section clipping planes without custom shader duplication.
 */
export function createAtlasInstancedMaterial(
  atlasTexture: THREE.Texture,
  clippingPlanes: THREE.Plane[],
  options: { opacity?: number; alphaTest?: number } = {},
): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({
    map: atlasTexture,
    transparent: true,
    opacity: options.opacity ?? 1.0,
    alphaTest: options.alphaTest ?? 0.02,
    depthWrite: false,
    clippingPlanes,
  });

  mat.customProgramCacheKey = () => 'trident-atlas-instanced-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <uv_pars_vertex>',
        '#include <uv_pars_vertex>\nattribute vec4 aTileRect;',
      )
      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = uv * aTileRect.zw + aTileRect.xy;\n#endif',
      );
  };

  return mat;
}
