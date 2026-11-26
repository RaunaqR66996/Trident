import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type {
  AmrAnimationDemo,
  AmrMaterialRole,
  AmrPrimitiveSpec,
  AmrRackCompatibilityReport,
  AmrRobotModel,
  AmrStatusMode,
  AmrSubAssemblyLod,
} from '../../equipment/amrRobotTypes';
import type { EquipmentLodPreviewMode } from '../../equipment/equipmentTypes';
import { createRackLocationLabelAtlas } from '../../equipment/storageRackAtlas';
import type {
  RackLabelInstanceSpec,
  RackMaterialRole,
  RackPrimitiveSpec,
  StorageRackModel,
} from '../../equipment/storageRackTypes';
import {
  BARCODE_ATLAS_RECTS,
  createAtlasInstancedMaterial,
} from '../../rendering/barcodeAtlas';
import {
  createAtlasPlaneGeometry,
  getSharedBarcodeAtlasTexture,
  getSharedUnitBox,
  getSharedUnitCylinder,
  getSharedUnitPlane,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import { writeTileRect } from '../../rendering/instancedPool';
import type { LodTier } from '../../types/rendering';
import { createDimensionLabelTexture } from './textureUtils';

export interface RobotInspectionStageProps {
  robot: AmrRobotModel;
  pairedRack: StorageRackModel;
  compatibilityReport: AmrRackCompatibilityReport;
  showPairedRack: boolean;
  showLoadedInventory: boolean;
  animationDemo: AmrAnimationDemo;
  animationPlaying: boolean;
  manualLiftFraction: number;
  statusMode: AmrStatusMode;
  lodPreview: EquipmentLodPreviewMode;
  rotationDeg: number;
  showFootprint: boolean;
  showTurningEnvelope: boolean;
  showDimensions: boolean;
  showBarcodeCellPad: boolean;
  showCellGrid: boolean;
  shadowsEnabled: boolean;
  lodTierRef?: MutableRefObject<LodTier>;
}

const AMR_ROLE_ORDER: readonly AmrMaterialRole[] = [
  'chassisArmor',
  'accentHousing',
  'darkSteel',
  'rubberTire',
  'machinedAluminum',
  'liftPlaten',
  'copperContact',
  'batteryModule',
  'sensorOptic',
  'safetyYellow',
  'estopRed',
  'barcodeOptic',
];

const RACK_ROLE_ORDER: readonly RackMaterialRole[] = [
  'structuralSteel',
  'safetyOrange',
  'uprightBlue',
  'darkSteel',
  'galvanizedDeck',
  'liftPlateSteel',
  'palletWood',
  'stretchWrap',
  'corrugatedCase',
  'binBlue',
  'binTeal',
  'binAmber',
];

const STATUS_LED_SPECS: Readonly<
  Record<AmrStatusMode, { readonly color: string; readonly emissive: string; readonly intensity: number }>
> = {
  idle: { color: '#38bdf8', emissive: '#0ea5e9', intensity: 1.15 },
  traveling: { color: '#4ade80', emissive: '#16a34a', intensity: 1.45 },
  lifting: { color: '#fbbf24', emissive: '#d97706', intensity: 1.6 },
  charging: { color: '#60a5fa', emissive: '#2563eb', intensity: 1.35 },
  estop: { color: '#f87171', emissive: '#dc2626', intensity: 2.0 },
};

const SCRATCH_MAT4 = new THREE.Matrix4();
const SCRATCH_POS = new THREE.Vector3();
const SCRATCH_EULER = new THREE.Euler();
const SCRATCH_QUAT = new THREE.Quaternion();
const SCRATCH_SCALE = new THREE.Vector3();

function buildCirclePoints(radiusFt: number, yFt: number, segments = 64): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([Math.cos(a) * radiusFt, yFt, Math.sin(a) * radiusFt]);
  }
  return pts;
}

function buildRectPoints(
  widthFt: number,
  depthFt: number,
  yFt: number,
): [number, number, number][] {
  const hw = widthFt / 2;
  const hd = depthFt / 2;
  return [
    [-hw, yFt, -hd],
    [hw, yFt, -hd],
    [hw, yFt, hd],
    [-hw, yFt, hd],
    [-hw, yFt, -hd],
  ];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function InstancedBatch<TRole extends string>({
  items,
  geometry,
  material,
  shadowsEnabled,
  disableFrustumCulling = false,
}: {
  items: ReadonlyArray<{
    readonly shape: 'box' | 'cylinder';
    readonly role: TRole;
    readonly pos: readonly [number, number, number];
    readonly scale: readonly [number, number, number];
    readonly rot?: readonly [number, number, number];
  }>;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  shadowsEnabled: boolean;
  disableFrustumCulling?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < items.length; i += 1) {
      const p = items[i];
      SCRATCH_POS.set(p.pos[0], p.pos[1], p.pos[2]);
      if (p.rot) {
        SCRATCH_EULER.set(p.rot[0], p.rot[1], p.rot[2], 'XYZ');
        SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
      } else {
        SCRATCH_QUAT.identity();
      }
      SCRATCH_SCALE.set(p.scale[0], p.scale[1], p.scale[2]);
      SCRATCH_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  if (items.length === 0) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, items.length]}
      castShadow={shadowsEnabled}
      receiveShadow={shadowsEnabled}
      frustumCulled={!disableFrustumCulling}
      raycast={NOOP_RAYCAST}
    />
  );
}

function InstancedAmrPrimitives({
  items,
  materials,
  shadowsEnabled,
  disableFrustumCulling = false,
}: {
  items: readonly AmrPrimitiveSpec[];
  materials: Readonly<Record<Exclude<AmrMaterialRole, 'statusLed'>, THREE.MeshStandardMaterial>>;
  shadowsEnabled: boolean;
  disableFrustumCulling?: boolean;
}) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const unitCyl = useMemo(() => getSharedUnitCylinder(), []);

  const buckets = useMemo(() => {
    const map = new Map<string, AmrPrimitiveSpec[]>();
    for (const p of items) {
      if (p.role === 'statusLed') continue;
      const key = `${p.role}:${p.shape}`;
      let arr = map.get(key);
      if (!arr) {
        arr = [];
        map.set(key, arr);
      }
      arr.push(p);
    }
    return map;
  }, [items]);

  return (
    <>
      {AMR_ROLE_ORDER.map((role) => {
        if (role === 'statusLed') return null;
        const boxes = buckets.get(`${role}:box`) ?? [];
        const cyls = buckets.get(`${role}:cylinder`) ?? [];
        const mat = materials[role];
        return (
          <group key={role}>
            {boxes.length > 0 && (
              <InstancedBatch
                items={boxes}
                geometry={unitBox}
                material={mat}
                shadowsEnabled={shadowsEnabled}
                disableFrustumCulling={disableFrustumCulling}
              />
            )}
            {cyls.length > 0 && (
              <InstancedBatch
                items={cyls}
                geometry={unitCyl}
                material={mat}
                shadowsEnabled={shadowsEnabled}
                disableFrustumCulling={disableFrustumCulling}
              />
            )}
          </group>
        );
      })}
    </>
  );
}

function InstancedStatusLedPrimitives({
  items,
  material,
}: {
  items: readonly AmrPrimitiveSpec[];
  material: THREE.MeshStandardMaterial;
}) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  return (
    <InstancedBatch
      items={items}
      geometry={unitBox}
      material={material}
      shadowsEnabled={false}
      disableFrustumCulling
    />
  );
}

function InstancedRackGroup({
  items,
  materials,
  shadowsEnabled,
}: {
  items: readonly RackPrimitiveSpec[];
  materials: Readonly<Record<RackMaterialRole, THREE.MeshStandardMaterial>>;
  shadowsEnabled: boolean;
}) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const unitCyl = useMemo(() => getSharedUnitCylinder(), []);

  const buckets = useMemo(() => {
    const map = new Map<string, RackPrimitiveSpec[]>();
    for (const p of items) {
      const key = `${p.role}:${p.shape}`;
      let arr = map.get(key);
      if (!arr) {
        arr = [];
        map.set(key, arr);
      }
      arr.push(p);
    }
    return map;
  }, [items]);

  return (
    <>
      {RACK_ROLE_ORDER.map((role) => {
        const boxes = buckets.get(`${role}:box`) ?? [];
        const cyls = buckets.get(`${role}:cylinder`) ?? [];
        const mat = materials[role];
        return (
          <group key={role}>
            {boxes.length > 0 && (
              <InstancedBatch
                items={boxes}
                geometry={unitBox}
                material={mat}
                shadowsEnabled={shadowsEnabled}
                disableFrustumCulling
              />
            )}
            {cyls.length > 0 && (
              <InstancedBatch
                items={cyls}
                geometry={unitCyl}
                material={mat}
                shadowsEnabled={shadowsEnabled}
                disableFrustumCulling
              />
            )}
          </group>
        );
      })}
    </>
  );
}

function InstancedIdLabels({ labels }: { labels: readonly RackLabelInstanceSpec[] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const labelCodesKey = labels.map((l) => l.code).join(',');

  const atlas = useMemo(
    () => createRackLocationLabelAtlas(labels.map((l) => l.code)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [labelCodesKey],
  );

  useEffect(() => {
    return () => {
      atlas.texture.dispose();
    };
  }, [atlas]);

  const tileRects = useMemo(() => {
    const arr = new Float32Array(labels.length * 4);
    for (let i = 0; i < labels.length; i += 1) {
      writeTileRect(arr, i, atlas.tileRects.get(labels[i].code) ?? [0, 0, 1, 1]);
    }
    return arr;
  }, [labels, atlas]);

  const geometry = useMemo(() => createAtlasPlaneGeometry(tileRects), [tileRects]);
  const material = useMemo(
    () => createAtlasInstancedMaterial(atlas.texture, [], { opacity: 1, alphaTest: 0.08 }),
    [atlas.texture],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || labels.length === 0) return;

    for (let i = 0; i < labels.length; i += 1) {
      const l = labels[i];
      SCRATCH_POS.set(l.pos[0], l.pos[1], l.pos[2]);
      SCRATCH_EULER.set(0, l.rotY, 0, 'XYZ');
      SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
      SCRATCH_SCALE.set(l.scale[0], l.scale[1], 1);
      SCRATCH_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.count = labels.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [labels]);

  if (labels.length === 0) return null;
  return (
    <instancedMesh
      key={`amr-id-labels-${labels.length}`}
      ref={meshRef}
      args={[geometry, material, labels.length]}
      frustumCulled={false}
      raycast={NOOP_RAYCAST}
    />
  );
}

function DimensionSprite({
  text,
  position,
  scaleX = 2.4,
  scaleY = 0.52,
}: {
  text: string;
  position: [number, number, number];
  scaleX?: number;
  scaleY?: number;
}) {
  const labelTex = useMemo(() => createDimensionLabelTexture(text), [text]);
  useEffect(() => () => labelTex.texture.dispose(), [labelTex]);
  return (
    <sprite position={position} scale={[scaleX, scaleY, 1]} raycast={NOOP_RAYCAST}>
      <spriteMaterial map={labelTex.texture} transparent depthWrite={false} />
    </sprite>
  );
}

export const RobotInspectionStage = memo(function RobotInspectionStage({
  robot,
  pairedRack,
  compatibilityReport,
  showPairedRack,
  showLoadedInventory,
  animationDemo,
  animationPlaying,
  manualLiftFraction,
  statusMode,
  lodPreview,
  rotationDeg,
  showFootprint,
  showTurningEnvelope,
  showDimensions,
  showBarcodeCellPad,
  showCellGrid,
  shadowsEnabled,
  lodTierRef,
}: RobotInspectionStageProps) {
  const [autoTier, setAutoTier] = useState<'far' | 'medium' | 'close'>('close');
  const effectiveTier: 'far' | 'medium' | 'close' =
    lodPreview === 'auto' ? autoTier : lodPreview;

  // Refs driven smoothly during demonstration animations without React re-renders
  const robotMoverGroupRef = useRef<THREE.Group>(null);
  const liftPlatformGroupRef = useRef<THREE.Group>(null);
  const leftWheelGroupRef = useRef<THREE.Group>(null);
  const rightWheelGroupRef = useRef<THREE.Group>(null);
  const pairedRackGroupRef = useRef<THREE.Group>(null);
  const barcodePadRef = useRef<THREE.InstancedMesh>(null);
  const animClockRef = useRef(0);

  // Robot material palette (chassis accent differentiates heavy pallet vs mobile rack AMR)
  const amrMaterials = useMemo<
    Record<Exclude<AmrMaterialRole, 'statusLed'>, THREE.MeshStandardMaterial>
  >(() => {
    const isHeavy = robot.key === 'heavy_pallet_amr';
    return {
      chassisArmor: new THREE.MeshStandardMaterial({
        color: isHeavy ? '#1e293b' : '#263142',
        metalness: 0.62,
        roughness: 0.36,
      }),
      accentHousing: new THREE.MeshStandardMaterial({
        color: isHeavy ? '#d97706' : '#0284c7',
        metalness: 0.42,
        roughness: 0.32,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: '#0f172a',
        metalness: 0.72,
        roughness: 0.42,
      }),
      rubberTire: new THREE.MeshStandardMaterial({
        color: '#111827',
        metalness: 0.08,
        roughness: 0.88,
      }),
      machinedAluminum: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        metalness: 0.82,
        roughness: 0.24,
      }),
      liftPlaten: new THREE.MeshStandardMaterial({
        color: isHeavy ? '#ea580c' : '#38bdf8',
        metalness: 0.55,
        roughness: 0.3,
      }),
      copperContact: new THREE.MeshStandardMaterial({
        color: '#b45309',
        metalness: 0.88,
        roughness: 0.22,
      }),
      batteryModule: new THREE.MeshStandardMaterial({
        color: '#334155',
        metalness: 0.48,
        roughness: 0.46,
      }),
      sensorOptic: new THREE.MeshStandardMaterial({
        color: '#06b6d4',
        emissive: '#0891b2',
        emissiveIntensity: 0.45,
        metalness: 0.78,
        roughness: 0.12,
      }),
      safetyYellow: new THREE.MeshStandardMaterial({
        color: '#eab308',
        metalness: 0.24,
        roughness: 0.44,
      }),
      estopRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.25,
        metalness: 0.3,
        roughness: 0.35,
      }),
      barcodeOptic: new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.85,
        metalness: 0.35,
        roughness: 0.2,
      }),
    };
  }, [robot.key]);

  const statusLedMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: STATUS_LED_SPECS.idle.color,
        emissive: STATUS_LED_SPECS.idle.emissive,
        emissiveIntensity: STATUS_LED_SPECS.idle.intensity,
        metalness: 0.2,
        roughness: 0.25,
      }),
    [],
  );

  const rackMaterials = useMemo<Record<RackMaterialRole, THREE.MeshStandardMaterial>>(
    () => ({
      structuralSteel: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.34 }),
      safetyOrange: new THREE.MeshStandardMaterial({ color: '#ea580c', metalness: 0.35, roughness: 0.42 }),
      uprightBlue: new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.42, roughness: 0.38 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.4 }),
      galvanizedDeck: new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.65, roughness: 0.35 }),
      liftPlateSteel: new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.55, roughness: 0.32 }),
      palletWood: new THREE.MeshStandardMaterial({ color: '#b48a5a', metalness: 0.05, roughness: 0.86 }),
      stretchWrap: new THREE.MeshStandardMaterial({ color: '#bae6fd', metalness: 0.15, roughness: 0.22, transparent: true, opacity: 0.76 }),
      corrugatedCase: new THREE.MeshStandardMaterial({ color: '#c29b6b', metalness: 0.04, roughness: 0.82 }),
      binBlue: new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.18, roughness: 0.48 }),
      binTeal: new THREE.MeshStandardMaterial({ color: '#0d9488', metalness: 0.18, roughness: 0.48 }),
      binAmber: new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.18, roughness: 0.48 }),
    }),
    [],
  );

  const barcodeAtlas = useMemo(() => getSharedBarcodeAtlasTexture(), []);
  const barcodePadGeo = useMemo(() => {
    const rects = new Float32Array(2 * 4);
    writeTileRect(rects, 0, BARCODE_ATLAS_RECTS.storage);
    writeTileRect(rects, 1, BARCODE_ATLAS_RECTS.travel);
    return createAtlasPlaneGeometry(rects);
  }, []);
  const barcodePadMat = useMemo(
    () => createAtlasInstancedMaterial(barcodeAtlas, [], { opacity: 1, alphaTest: 0.12 }),
    [barcodeAtlas],
  );

  useEffect(() => {
    return () => {
      Object.values(amrMaterials).forEach((m) => m.dispose());
      Object.values(rackMaterials).forEach((m) => m.dispose());
      statusLedMaterial.dispose();
      barcodePadGeo.dispose();
      barcodePadMat.dispose();
    };
  }, [amrMaterials, rackMaterials, statusLedMaterial, barcodePadGeo, barcodePadMat]);

  // Apply base status LED colors immediately whenever statusMode changes (idle-safe)
  useEffect(() => {
    const spec = STATUS_LED_SPECS[statusMode];
    statusLedMaterial.color.set(spec.color);
    statusLedMaterial.emissive.set(spec.emissive);
    statusLedMaterial.emissiveIntensity = spec.intensity;
    statusLedMaterial.needsUpdate = true;
  }, [statusMode, statusLedMaterial]);

  // Reset clock when switching demos so every animation starts cleanly at frame 0
  useEffect(() => {
    animClockRef.current = 0;
  }, [animationDemo, robot.key]);

  // Populate floor barcode pads (travel lane & bay QR barcode aligned below optical reader)
  useLayoutEffect(() => {
    const mesh = barcodePadRef.current;
    if (!mesh || !showBarcodeCellPad) return;
    // Pad 0: Center station navigation barcode under robot origin
    SCRATCH_POS.set(0, 0.005, 0);
    SCRATCH_EULER.set(-Math.PI / 2, 0, 0);
    SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
    SCRATCH_SCALE.set(0.85, 0.85, 1);
    SCRATCH_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
    mesh.setMatrixAt(0, SCRATCH_MAT4);

    // Pad 1: Approach travel lane barcode at Z = +4.8 ft
    SCRATCH_POS.set(0, 0.005, 4.8);
    SCRATCH_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
    mesh.setMatrixAt(1, SCRATCH_MAT4);

    mesh.count = 2;
    mesh.instanceMatrix.needsUpdate = true;
  }, [showBarcodeCellPad]);

  const activeAmrLod: AmrSubAssemblyLod = useMemo(() => {
    if (effectiveTier === 'far') return robot.geometry.far;
    if (effectiveTier === 'medium') return robot.geometry.medium;
    return robot.geometry.close;
  }, [robot, effectiveTier]);

  const activeRackPrims: readonly RackPrimitiveSpec[] = useMemo(() => {
    if (!showPairedRack) return [];
    const base =
      effectiveTier === 'far'
        ? pairedRack.geometry.far
        : effectiveTier === 'medium'
          ? pairedRack.geometry.medium
          : pairedRack.geometry.close;
    if (!showLoadedInventory) return base;
    const inv =
      effectiveTier === 'far'
        ? pairedRack.geometry.inventoryFar
        : effectiveTier === 'medium'
          ? pairedRack.geometry.inventoryMedium
          : pairedRack.geometry.inventoryClose;
    return [...base, ...inv];
  }, [pairedRack, effectiveTier, showPairedRack, showLoadedInventory]);

  // Apply static / manual pose outside animation loop so demand frameloop updates cleanly
  useLayoutEffect(() => {
    if (animationDemo !== 'static') return;
    const liftY = clamp01(manualLiftFraction) * robot.params.liftHeightFt;
    if (robotMoverGroupRef.current) {
      robotMoverGroupRef.current.position.set(0, 0, 0);
      robotMoverGroupRef.current.rotation.set(0, 0, 0);
    }
    if (liftPlatformGroupRef.current) {
      liftPlatformGroupRef.current.position.set(0, liftY, 0);
    }
    if (leftWheelGroupRef.current) leftWheelGroupRef.current.rotation.set(0, 0, 0);
    if (rightWheelGroupRef.current) rightWheelGroupRef.current.rotation.set(0, 0, 0);
    if (pairedRackGroupRef.current) {
      const tunnelClearH = pairedRack.underRideTunnelFt.clearHeightFt;
      const platenTopY = robot.params.heightFt + liftY;
      const rackRiseY = Math.max(0, platenTopY - tunnelClearH);
      pairedRackGroupRef.current.position.set(0, rackRiseY, 0);
      pairedRackGroupRef.current.rotation.set(0, 0, 0);
    }
  }, [animationDemo, manualLiftFraction, robot.params.liftHeightFt, robot.params.heightFt, pairedRack.underRideTunnelFt.clearHeightFt]);

  // Continuous camera-distance LOD + GPU animation updates (only invalidates when animating)
  useFrame((state, delta) => {
    const dist = state.camera.position.length();
    const nextAutoTier: 'far' | 'medium' | 'close' =
      dist < 16 ? 'close' : dist < 34 ? 'medium' : 'far';
    if (lodPreview === 'auto' && nextAutoTier !== autoTier) {
      setAutoTier(nextAutoTier);
    }
    if (lodTierRef) {
      lodTierRef.current = effectiveTier;
    }

    if (animationDemo === 'static' || !animationPlaying) {
      return;
    }

    const dt = Math.min(delta, 0.05);
    animClockRef.current += dt;
    const t = animClockRef.current;

    const wheelR = robot.geometry.driveWheelRadiusFt;
    const halfTrack = robot.geometry.driveAxleHalfTrackFt;
    const liftMax = robot.params.liftHeightFt;
    const tunnelClearH = pairedRack.underRideTunnelFt.clearHeightFt;

    let zPos = 0;
    let rotY = 0;
    let liftFraction = 0;
    let leftWheelRad = 0;
    let rightWheelRad = 0;
    let rackZ = 0;
    let rackRotY = 0;

    if (animationDemo === 'wheel_spin') {
      const omega = robot.params.travelSpeedFps / Math.max(0.1, wheelR);
      leftWheelRad = t * omega;
      rightWheelRad = t * omega;
    } else if (animationDemo === 'lift_cycle') {
      liftFraction = 0.5 - 0.5 * Math.cos((t / 3.2) * Math.PI * 2);
    } else if (animationDemo === 'rack_pickup') {
      const cycle = t % 6.2;
      const distFt = 5.2;
      if (cycle < 1.8) {
        const u = clamp01(cycle / 1.8);
        const s = u * u * (3 - 2 * u);
        zPos = distFt * (1 - s);
        const roll = (distFt - zPos) / wheelR;
        leftWheelRad = -roll;
        rightWheelRad = -roll;
      } else if (cycle < 2.3) {
        zPos = 0;
        leftWheelRad = -distFt / wheelR;
        rightWheelRad = -distFt / wheelR;
      } else if (cycle < 3.8) {
        liftFraction = clamp01((cycle - 2.3) / 1.5);
        leftWheelRad = -distFt / wheelR;
        rightWheelRad = -distFt / wheelR;
      } else if (cycle < 5.4) {
        const u = clamp01((cycle - 3.8) / 1.6);
        const s = u * u * (3 - 2 * u);
        zPos = distFt * s;
        rackZ = zPos;
        liftFraction = 1;
        const roll = (zPos - distFt) / wheelR;
        leftWheelRad = roll;
        rightWheelRad = roll;
      } else {
        zPos = distFt;
        rackZ = distFt;
        liftFraction = 1;
      }
    } else if (animationDemo === 'rack_lower') {
      const cycle = t % 6.2;
      const distFt = 5.2;
      if (cycle < 1.6) {
        const u = clamp01(cycle / 1.6);
        const s = u * u * (3 - 2 * u);
        zPos = distFt * (1 - s);
        rackZ = zPos;
        liftFraction = 1;
        const roll = (distFt - zPos) / wheelR;
        leftWheelRad = -roll;
        rightWheelRad = -roll;
      } else if (cycle < 3.2) {
        zPos = 0;
        rackZ = 0;
        liftFraction = 1 - clamp01((cycle - 1.6) / 1.6);
      } else if (cycle < 5.0) {
        const u = clamp01((cycle - 3.2) / 1.8);
        const s = u * u * (3 - 2 * u);
        zPos = distFt * s;
        rackZ = 0;
        liftFraction = 0;
        const roll = zPos / wheelR;
        leftWheelRad = roll;
        rightWheelRad = roll;
      } else {
        zPos = distFt;
        rackZ = 0;
        liftFraction = 0;
      }
    } else if (animationDemo === 'robot_rotate') {
      rotY = ((t % 4.5) / 4.5) * Math.PI * 2;
      const wheelTravelRad = (rotY * halfTrack) / Math.max(0.1, wheelR);
      leftWheelRad = -wheelTravelRad;
      rightWheelRad = wheelTravelRad;
      if (showPairedRack) {
        liftFraction = 1;
        rackRotY = rotY;
      }
    }

    const liftY = liftFraction * liftMax;

    if (robotMoverGroupRef.current) {
      robotMoverGroupRef.current.position.set(0, 0, zPos);
      robotMoverGroupRef.current.rotation.set(0, rotY, 0);
    }
    if (liftPlatformGroupRef.current) {
      liftPlatformGroupRef.current.position.set(0, liftY, 0);
    }
    if (leftWheelGroupRef.current) {
      leftWheelGroupRef.current.rotation.set(leftWheelRad, 0, 0);
    }
    if (rightWheelGroupRef.current) {
      rightWheelGroupRef.current.rotation.set(rightWheelRad, 0, 0);
    }
    if (pairedRackGroupRef.current) {
      const platenTopY = robot.params.heightFt + liftY;
      const rackRiseY = Math.max(0, platenTopY - tunnelClearH);
      pairedRackGroupRef.current.position.set(0, rackRiseY, rackZ);
      pairedRackGroupRef.current.rotation.set(0, rackRotY, 0);
    }

    // Subtle status beacon breathing modulation during active demonstration
    const baseSpec = STATUS_LED_SPECS[statusMode];
    statusLedMaterial.emissiveIntensity =
      baseSpec.intensity * (0.78 + 0.35 * (0.5 + 0.5 * Math.sin(t * 4.5)));

    state.invalidate();
  });

  const turningColor = compatibilityReport.compatible ? '#f59e0b' : '#ef4444';
  const unloadedCirclePts = useMemo(
    () => buildCirclePoints(robot.unloadedTurningEnvelopeFt / 2, 0.025),
    [robot.unloadedTurningEnvelopeFt],
  );
  const loadedCirclePts = useMemo(
    () => buildCirclePoints(compatibilityReport.loadedTurningEnvelopeFt / 2, 0.03),
    [compatibilityReport.loadedTurningEnvelopeFt],
  );
  const robotFootprintPts = useMemo(
    () => buildRectPoints(robot.params.widthFt, robot.params.depthFt, 0.02),
    [robot.params.widthFt, robot.params.depthFt],
  );
  const loadedFootprintPts = useMemo(
    () =>
      buildRectPoints(
        compatibilityReport.loadedFootprintFt.widthFt,
        compatibilityReport.loadedFootprintFt.depthFt,
        0.024,
      ),
    [compatibilityReport.loadedFootprintFt],
  );

  const unitPlane = useMemo(() => getSharedUnitPlane(), []);
  const unitBox = useMemo(() => getSharedUnitBox(), []);

  return (
    <group name="robot-inspection-stage">
      {/* Ground concrete floor apron */}
      <mesh
        geometry={unitPlane}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[34, 34, 1]}
        position={[0, -0.002, 0]}
        receiveShadow={shadowsEnabled}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#e2e8f0" roughness={0.86} metalness={0.05} />
      </mesh>

      {/* Single-lane center travel stripe aligned with barcode reader */}
      <mesh
        geometry={unitBox}
        scale={[3.8, 0.004, 18]}
        position={[0, 0.001, 2.2]}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#cbd5e1" roughness={0.78} metalness={0.05} />
      </mesh>

      {showCellGrid && (
        <gridHelper args={[28, 14, '#94a3b8', '#cbd5e1']} position={[0, 0.004, 0]} />
      )}

      {/* Turntable assembly driven by user turntable slider */}
      <group rotation={[0, (rotationDeg * Math.PI) / 180, 0]}>
        {showBarcodeCellPad && (
          <instancedMesh
            ref={barcodePadRef}
            args={[barcodePadGeo, barcodePadMat, 2]}
            raycast={NOOP_RAYCAST}
          />
        )}

        {/* Footprints & Clearance Turning Envelopes */}
        {showFootprint && (
          <>
            <Line points={robotFootprintPts} color="#0284c7" lineWidth={2} />
            {showPairedRack && (
              <Line points={loadedFootprintPts} color={turningColor} lineWidth={2} />
            )}
          </>
        )}

        {showTurningEnvelope && (
          <>
            <Line
              points={unloadedCirclePts}
              color="#0ea5e9"
              lineWidth={1.75}
              dashed
              dashScale={2}
              dashSize={0.5}
              gapSize={0.28}
            />
            {showPairedRack && (
              <Line
                points={loadedCirclePts}
                color={turningColor}
                lineWidth={2}
                dashed
                dashScale={2}
                dashSize={0.6}
                gapSize={0.25}
              />
            )}
          </>
        )}

        {/* Animated Robot Assembly */}
        <group ref={robotMoverGroupRef}>
          {/* Static chassis + casters + motors + sensors + E-stop + battery + contacts + barcode reader */}
          <InstancedAmrPrimitives
            items={activeAmrLod.chassis}
            materials={amrMaterials}
            shadowsEnabled={shadowsEnabled}
            disableFrustumCulling
          />

          {/* Dynamic Multi-State Status Indicator Strips */}
          <InstancedStatusLedPrimitives
            items={activeAmrLod.statusLights}
            material={statusLedMaterial}
          />

          {/* Elevating Lift Platform Sub-Assembly */}
          <group ref={liftPlatformGroupRef}>
            <InstancedAmrPrimitives
              items={activeAmrLod.liftPlatform}
              materials={amrMaterials}
              shadowsEnabled={shadowsEnabled}
              disableFrustumCulling
            />
          </group>

          {/* Left Articulated Drive Wheel */}
          <group
            ref={leftWheelGroupRef}
            position={[
              -robot.geometry.driveAxleHalfTrackFt,
              robot.geometry.driveWheelRadiusFt,
              0,
            ]}
          >
            <InstancedAmrPrimitives
              items={activeAmrLod.leftWheel}
              materials={amrMaterials}
              shadowsEnabled={shadowsEnabled}
              disableFrustumCulling
            />
          </group>

          {/* Right Articulated Drive Wheel */}
          <group
            ref={rightWheelGroupRef}
            position={[
              robot.geometry.driveAxleHalfTrackFt,
              robot.geometry.driveWheelRadiusFt,
              0,
            ]}
          >
            <InstancedAmrPrimitives
              items={activeAmrLod.rightWheel}
              materials={amrMaterials}
              shadowsEnabled={shadowsEnabled}
              disableFrustumCulling
            />
          </group>

          {/* Close-LOD Robot Identification Plates */}
          {effectiveTier === 'close' && (
            <InstancedIdLabels labels={robot.geometry.labelsClose} />
          )}
        </group>

        {/* Optional Paired Stage 04.1 Storage Rack (demonstrates under-ride, lift engagement & loaded turning envelope) */}
        {showPairedRack && (
          <group ref={pairedRackGroupRef}>
            <InstancedRackGroup
              items={activeRackPrims}
              materials={rackMaterials}
              shadowsEnabled={shadowsEnabled}
            />
            {effectiveTier === 'close' && pairedRack.geometry.labelsClose.length > 0 && (
              <InstancedIdLabels labels={pairedRack.geometry.labelsClose} />
            )}
          </group>
        )}

        {/* 3D Dimensional & Clearance Callout Labels */}
        {showDimensions && (
          <group>
            <DimensionSprite
              text={`W: ${robot.params.widthFt.toFixed(2)} ft × D: ${robot.params.depthFt.toFixed(2)} ft`}
              position={[0, 0.42, robot.params.depthFt / 2 + 1.15]}
              scaleX={3.1}
            />
            <DimensionSprite
              text={`H: ${robot.params.heightFt.toFixed(2)} ft (+${robot.params.liftHeightFt.toFixed(2)} lift)`}
              position={[robot.params.widthFt / 2 + 1.35, robot.params.heightFt + 0.5, 0]}
              scaleX={3.0}
            />
            <DimensionSprite
              text={
                showPairedRack
                  ? `Loaded Ø: ${compatibilityReport.loadedTurningEnvelopeFt.toFixed(2)} ft (${compatibilityReport.compatible ? 'PASS' : 'FAIL'})`
                  : `Unloaded Ø: ${robot.unloadedTurningEnvelopeFt.toFixed(2)} ft`
              }
              position={[0, 0.35, -compatibilityReport.loadedTurningEnvelopeFt / 2 - 0.7]}
              scaleX={3.4}
            />
          </group>
        )}
      </group>
    </group>
  );
});
