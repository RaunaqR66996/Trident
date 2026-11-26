import type * as THREE from 'three';
import * as ThreeImpl from 'three';
import { createBarcodeAtlasTexture } from './barcodeAtlas';
import {
  createConcreteFloorTexture,
  createContactShadowTexture,
  createSteelDeckTexture,
} from '../components/scene/textureUtils';

/**
 * No-op raycast handler attached to non-interactive instanced geometry batches
 * so Three.js skips CPU ray-triangle intersection across tens of thousands of quads.
 */
export const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => {};

let sharedUnitBox: THREE.BoxGeometry | null = null;
let sharedUnitPlane: THREE.PlaneGeometry | null = null;
let sharedUnitCylinder: THREE.CylinderGeometry | null = null;
let sharedConcreteTexture: THREE.Texture | null = null;
let sharedSteelDeckTexture: THREE.Texture | null = null;
let sharedContactShadowTexture: THREE.Texture | null = null;
let sharedBarcodeAtlasTexture: THREE.Texture | null = null;

export function getSharedUnitBox(): THREE.BoxGeometry {
  if (!sharedUnitBox) {
    sharedUnitBox = new ThreeImpl.BoxGeometry(1, 1, 1);
  }
  return sharedUnitBox;
}

export function getSharedUnitPlane(): THREE.PlaneGeometry {
  if (!sharedUnitPlane) {
    sharedUnitPlane = new ThreeImpl.PlaneGeometry(1, 1);
  }
  return sharedUnitPlane;
}

export function getSharedUnitCylinder(): THREE.CylinderGeometry {
  if (!sharedUnitCylinder) {
    sharedUnitCylinder = new ThreeImpl.CylinderGeometry(0.5, 0.5, 1, 16);
  }
  return sharedUnitCylinder;
}

/**
 * Creates a lightweight BufferGeometry referencing the shared unit plane's
 * vertex/index GPU buffers while giving each InstancedMesh its own `aTileRect` attribute.
 */
export function createAtlasPlaneGeometry(tileRects: Float32Array): THREE.BufferGeometry {
  const base = getSharedUnitPlane();
  const geom = new ThreeImpl.BufferGeometry();
  const idx = base.getIndex();
  if (idx) geom.setIndex(idx);
  geom.setAttribute('position', base.getAttribute('position'));
  geom.setAttribute('normal', base.getAttribute('normal'));
  geom.setAttribute('uv', base.getAttribute('uv'));
  geom.setAttribute('aTileRect', new ThreeImpl.InstancedBufferAttribute(tileRects, 4));
  return geom;
}

export function getSharedConcreteTexture(): THREE.Texture {
  if (!sharedConcreteTexture) {
    if (typeof document === 'undefined') {
      sharedConcreteTexture = new ThreeImpl.DataTexture(
        new Uint8Array([211, 217, 226, 255]),
        1,
        1,
        ThreeImpl.RGBAFormat,
      );
      sharedConcreteTexture.needsUpdate = true;
    } else {
      sharedConcreteTexture = createConcreteFloorTexture(1 / 50, 1 / 50);
    }
  }
  return sharedConcreteTexture;
}

export function getSharedSteelDeckTexture(): THREE.Texture {
  if (!sharedSteelDeckTexture) {
    if (typeof document === 'undefined') {
      sharedSteelDeckTexture = new ThreeImpl.DataTexture(
        new Uint8Array([139, 149, 165, 255]),
        1,
        1,
        ThreeImpl.RGBAFormat,
      );
      sharedSteelDeckTexture.needsUpdate = true;
    } else {
      sharedSteelDeckTexture = createSteelDeckTexture(1 / 12, 1 / 12);
    }
  }
  return sharedSteelDeckTexture;
}

export function getSharedContactShadowTexture(): THREE.Texture {
  if (!sharedContactShadowTexture) {
    if (typeof document === 'undefined') {
      sharedContactShadowTexture = new ThreeImpl.DataTexture(
        new Uint8Array([15, 23, 42, 128]),
        1,
        1,
        ThreeImpl.RGBAFormat,
      );
      sharedContactShadowTexture.needsUpdate = true;
    } else {
      sharedContactShadowTexture = createContactShadowTexture();
    }
  }
  return sharedContactShadowTexture;
}

export function getSharedBarcodeAtlasTexture(): THREE.Texture {
  if (!sharedBarcodeAtlasTexture) {
    sharedBarcodeAtlasTexture = createBarcodeAtlasTexture();
  }
  return sharedBarcodeAtlasTexture;
}

export function disposeAllSharedGpuResources(): void {
  sharedUnitBox?.dispose();
  sharedUnitBox = null;
  sharedUnitPlane?.dispose();
  sharedUnitPlane = null;
  sharedUnitCylinder?.dispose();
  sharedUnitCylinder = null;
  sharedConcreteTexture?.dispose();
  sharedConcreteTexture = null;
  sharedSteelDeckTexture?.dispose();
  sharedSteelDeckTexture = null;
  sharedContactShadowTexture?.dispose();
  sharedContactShadowTexture = null;
  sharedBarcodeAtlasTexture?.dispose();
  sharedBarcodeAtlasTexture = null;
}
