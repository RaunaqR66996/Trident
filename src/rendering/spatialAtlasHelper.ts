import { BARCODE_ATLAS_RECTS, type TileRectTuple } from './barcodeAtlas';

export { BARCODE_ATLAS_RECTS };

export function writeTileRectSafe(
  out: Float32Array,
  idx: number,
  rect: TileRectTuple,
): void {
  const o = idx * 4;
  out[o] = rect[0];
  out[o + 1] = rect[1];
  out[o + 2] = rect[2];
  out[o + 3] = rect[3];
}
