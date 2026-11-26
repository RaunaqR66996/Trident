import * as THREE from 'three';
import type { TileRectTuple } from '../rendering/barcodeAtlas';

export interface RackLabelAtlasResult {
  readonly texture: THREE.Texture;
  readonly tileRects: ReadonlyMap<string, TileRectTuple>;
  readonly aspect: number;
}

/**
 * Generates ONE packed 512x256 texture atlas containing crisp compartment/shelf
 * identification labels (e.g., A1..F4) with headless Node/SSR fallback.
 */
export function createRackLocationLabelAtlas(
  codes: readonly string[],
): RackLabelAtlasResult {
  const unique = Array.from(new Set(codes));
  const tileRects = new Map<string, TileRectTuple>();
  const aspect = 2.0;

  if (typeof document === 'undefined' || unique.length === 0) {
    unique.forEach((code) => tileRects.set(code, [0, 0, 1, 1]));
    const data = new Uint8Array([255, 255, 255, 255]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return { texture: tex, tileRects, aspect };
  }

  const cols = 8;
  const rows = Math.max(4, Math.ceil(unique.length / cols));
  const cellW = 128;
  const cellH = 64;
  const width = cols * cellW; // 1024
  const height = THREE.MathUtils.ceilPowerOfTwo(rows * cellH);
  const vTileSpan = cellH / height;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    unique.forEach((code) => tileRects.set(code, [0, 0, 1, 1]));
    const data = new Uint8Array([255, 255, 255, 255]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return { texture: tex, tileRects, aspect };
  }

  ctx.clearRect(0, 0, width, height);
  const padU = 2 / width;
  const padV = 2 / height;

  unique.forEach((code, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ox = col * cellW;
    const oy = row * cellH;

    ctx.fillStyle = '#fefce8';
    ctx.fillRect(ox + 3, oy + 3, cellW - 6, cellH - 6);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeRect(ox + 3, oy + 3, cellW - 6, cellH - 6);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 32px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, ox + cellW / 2, oy + cellH / 2 + 2);

    tileRects.set(code, [
      col / cols + padU,
      1 - (oy + cellH) / height + padV,
      1 / cols - padU * 2,
      vTileSpan - padV * 2,
    ]);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;

  return { texture, tileRects, aspect };
}
