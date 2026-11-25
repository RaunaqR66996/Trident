/**
 * Zero-allocation typed-array transform & attribute packers for GPU InstancedMesh batches,
 * including Stage 03+ pre-allocated pool definitions for future racks and AMRs.
 */

export interface BoxTransformRecord {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
}

/**
 * Writes an axis-aligned horizontal quad transform rotated -PI/2 around X
 * directly into a column-major Matrix4 Float32Array slot (no temporary Object3D allocation).
 */
export function writeHorizontalPlaneMatrix(
  out: Float32Array,
  instanceIndex: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sz: number,
): void {
  const o = instanceIndex * 16;
  out[o] = sx;
  out[o + 1] = 0;
  out[o + 2] = 0;
  out[o + 3] = 0;

  out[o + 4] = 0;
  out[o + 5] = 0;
  out[o + 6] = -sz;
  out[o + 7] = 0;

  out[o + 8] = 0;
  out[o + 9] = 1;
  out[o + 10] = 0;
  out[o + 11] = 0;

  out[o + 12] = x;
  out[o + 13] = y;
  out[o + 14] = z;
  out[o + 15] = 1;
}

/**
 * Writes a vec4 [uOffset, vOffset, uScale, vScale] atlas tile rect directly into Float32Array.
 */
export function writeTileRect(
  out: Float32Array,
  instanceIndex: number,
  rect: readonly [number, number, number, number],
): void {
  const o = instanceIndex * 4;
  out[o] = rect[0];
  out[o + 1] = rect[1];
  out[o + 2] = rect[2];
  out[o + 3] = rect[3];
}

/**
 * Writes an RGB linear-compatible float triple into an instanceColor buffer.
 */
export function writeRgbColor(
  out: Float32Array,
  instanceIndex: number,
  r: number,
  g: number,
  b: number,
): void {
  const o = instanceIndex * 3;
  out[o] = r;
  out[o + 1] = g;
  out[o + 2] = b;
}

/**
 * Packs a list of axis-aligned box instances directly into a Float32Array matrix buffer.
 */
export function packBoxMatrices(boxes: readonly BoxTransformRecord[]): Float32Array {
  const out = new Float32Array(boxes.length * 16);
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const o = i * 16;
    out[o] = b.sx;
    out[o + 5] = b.sy;
    out[o + 10] = b.sz;
    out[o + 12] = b.x;
    out[o + 13] = b.y;
    out[o + 14] = b.z;
    out[o + 15] = 1;
  }
  return out;
}

export type FutureEquipmentCategory = 'rack_pod' | 'amr_robot' | 'transfer_lift';

export interface InstancedEquipmentPoolSpec {
  readonly category: FutureEquipmentCategory;
  readonly capacity: number;
  readonly matrices: Float32Array;
  readonly colors: Float32Array;
  readonly tileRects: Float32Array;
  readonly entityIds: string[];
}

/**
 * Allocates typed-array instanced GPU pool buffers ready for future Stage 03+ racks and robots
 * without instantiating any meshes before warehouse equipment is added.
 */
export function allocateInstancedEquipmentPool(
  category: FutureEquipmentCategory,
  capacity: number,
): InstancedEquipmentPoolSpec {
  const safeCap = Math.max(0, Math.floor(capacity));
  return {
    category,
    capacity: safeCap,
    matrices: new Float32Array(safeCap * 16),
    colors: new Float32Array(safeCap * 3),
    tileRects: new Float32Array(safeCap * 4),
    entityIds: new Array<string>(safeCap),
  };
}
