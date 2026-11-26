import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AmrMaterialRole, AmrPrimitiveSpec } from '../../equipment/amrRobotTypes';
import type {
  ChargingDemoPhase,
  ChargingMaintenanceModel,
  ChargingMaterialRole,
  ChargingPrimitiveSpec,
} from '../../equipment/chargingMaintenanceTypes';
import type { EquipmentLodPreviewMode } from '../../equipment/equipmentTypes';
import { createRackLocationLabelAtlas } from '../../equipment/storageRackAtlas';
import type { RackLabelInstanceSpec } from '../../equipment/storageRackTypes';
import { BARCODE_ATLAS_RECTS, createAtlasInstancedMaterial } from '../../rendering/barcodeAtlas';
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

export interface ChargingMaintenanceStageProps {
  model: ChargingMaintenanceModel;
  demoPhase: ChargingDemoPhase;
  demoPlaying: boolean;
  showSpareRobots: boolean;
  showHighwayZone: boolean;
  showTurningEnvelope: boolean;
  showDimensions: boolean;
  showCellGrid: boolean;
  lodPreview: EquipmentLodPreviewMode;
  rotationDeg: number;
  shadowsEnabled: boolean;
  lodTierRef?: MutableRefObject<LodTier>;
}

const CHARGING_ROLE_ORDER: readonly ChargingMaterialRole[] = [
  'chargerHousing',
  'chargerAccent',
  'copperContact',
  'insulatorDark',
  'powerCabinet',
  'conduitSteel',
  'dockRail',
  'workbenchSteel',
  'worktopEsd',
  'monitorBezel',
  'monitorGlow',
  'toolCabinetRed',
  'partsShelfSteel',
  'binBlue',
  'binAmber',
  'safetyYellow',
  'accessPathGreen',
  'recoveryAmber',
  'calibrationTarget',
  'estopRed',
];

const AMR_ROLE_ORDER: readonly Exclude<AmrMaterialRole, 'statusLed'>[] = [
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

const HALF_PI = Math.PI / 2;
const SCRATCH_MAT4 = new THREE.Matrix4();
const SCRATCH_POS = new THREE.Vector3();
const SCRATCH_EULER = new THREE.Euler();
const SCRATCH_QUAT = new THREE.Quaternion();
const SCRATCH_SCALE = new THREE.Vector3();

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function buildCirclePoints(radiusFt: number, yFt: number, segments = 64): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([Math.cos(a) * radiusFt, yFt, Math.sin(a) * radiusFt]);
  }
  return pts;
}

function buildRectPoints(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  yFt: number,
): [number, number, number][] {
  return [
    [minX, yFt, minZ],
    [maxX, yFt, minZ],
    [maxX, yFt, maxZ],
    [minX, yFt, maxZ],
    [minX, yFt, minZ],
  ];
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

function InstancedByRole<TRole extends string>({
  items,
  roleOrder,
  materials,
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
  roleOrder: readonly TRole[];
  materials: Readonly<Record<TRole, THREE.MeshStandardMaterial>>;
  shadowsEnabled: boolean;
  disableFrustumCulling?: boolean;
}) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const unitCyl = useMemo(() => getSharedUnitCylinder(), []);

  const buckets = useMemo(() => {
    const map = new Map<
      string,
      Array<{
        readonly shape: 'box' | 'cylinder';
        readonly role: TRole;
        readonly pos: readonly [number, number, number];
        readonly scale: readonly [number, number, number];
        readonly rot?: readonly [number, number, number];
      }>
    >();
    for (const p of items) {
      const k = `${p.role}:${p.shape}`;
      let list = map.get(k);
      if (!list) {
        list = [];
        map.set(k, list);
      }
      list.push(p);
    }
    return map;
  }, [items]);

  return (
    <>
      {roleOrder.map((role) => {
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

function InstancedStageLabels({ labels }: { labels: readonly RackLabelInstanceSpec[] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const codesKey = labels.map((l) => l.code).join(',');

  const atlas = useMemo(
    () => createRackLocationLabelAtlas(labels.map((l) => l.code)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [codesKey],
  );

  useEffect(() => () => atlas.texture.dispose(), [atlas]);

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
      key={`chg-labels-${labels.length}`}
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
  scaleX = 3.6,
  scaleY = 0.62,
}: {
  text: string;
  position: [number, number, number];
  scaleX?: number;
  scaleY?: number;
}) {
  const tex = useMemo(() => createDimensionLabelTexture(text), [text]);
  useEffect(() => () => tex.texture.dispose(), [tex]);
  return (
    <sprite position={position} scale={[scaleX, scaleY, 1]} raycast={NOOP_RAYCAST}>
      <spriteMaterial map={tex.texture} transparent depthWrite={false} />
    </sprite>
  );
}

export const ChargingMaintenanceStage = memo(function ChargingMaintenanceStage({
  model,
  demoPhase,
  demoPlaying,
  showSpareRobots,
  showHighwayZone,
  showTurningEnvelope,
  showDimensions,
  showCellGrid,
  lodPreview,
  rotationDeg,
  shadowsEnabled,
  lodTierRef,
}: ChargingMaintenanceStageProps) {
  const [autoTier, setAutoTier] = useState<'far' | 'medium' | 'close'>('close');
  const effectiveTier: 'far' | 'medium' | 'close' =
    lodPreview === 'auto' ? autoTier : lodPreview;

  // Animated hero AMR refs
  const amrMoverRef = useRef<THREE.Group>(null);
  const leftWheelRef = useRef<THREE.Group>(null);
  const rightWheelRef = useRef<THREE.Group>(null);
  const navBarcodesRef = useRef<THREE.InstancedMesh>(null);
  const animClockRef = useRef(0);

  const stageMaterials = useMemo<Record<ChargingMaterialRole, THREE.MeshStandardMaterial>>(
    () => ({
      chargerHousing: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.64, roughness: 0.36 }),
      chargerAccent: new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.45, roughness: 0.3 }),
      copperContact: new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.88, roughness: 0.2 }),
      insulatorDark: new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.2, roughness: 0.72 }),
      powerCabinet: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.38 }),
      conduitSteel: new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.82, roughness: 0.26 }),
      dockRail: new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.78, roughness: 0.3 }),
      workbenchSteel: new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.62, roughness: 0.38 }),
      worktopEsd: new THREE.MeshStandardMaterial({ color: '#0369a1', metalness: 0.15, roughness: 0.68 }),
      monitorBezel: new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.55, roughness: 0.32 }),
      monitorGlow: new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.75,
        metalness: 0.15,
        roughness: 0.25,
      }),
      toolCabinetRed: new THREE.MeshStandardMaterial({ color: '#b91c1c', metalness: 0.38, roughness: 0.38 }),
      partsShelfSteel: new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.7, roughness: 0.35 }),
      binBlue: new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.15, roughness: 0.5 }),
      binAmber: new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.15, roughness: 0.5 }),
      safetyYellow: new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.24, roughness: 0.42 }),
      accessPathGreen: new THREE.MeshStandardMaterial({ color: '#065f46', metalness: 0.08, roughness: 0.85 }),
      recoveryAmber: new THREE.MeshStandardMaterial({ color: '#92400e', metalness: 0.1, roughness: 0.8 }),
      calibrationTarget: new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.25, roughness: 0.45 }),
      estopRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.35,
        metalness: 0.25,
        roughness: 0.32,
      }),
    }),
    [],
  );

  const amrMaterials = useMemo<
    Record<Exclude<AmrMaterialRole, 'statusLed'>, THREE.MeshStandardMaterial>
  >(() => {
    const isHeavy = model.pairedAmr.key === 'heavy_pallet_amr';
    return {
      chassisArmor: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.62, roughness: 0.36 }),
      accentHousing: new THREE.MeshStandardMaterial({
        color: isHeavy ? '#d97706' : '#0284c7',
        metalness: 0.42,
        roughness: 0.32,
      }),
      darkSteel: new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.72, roughness: 0.42 }),
      rubberTire: new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.08, roughness: 0.88 }),
      machinedAluminum: new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.82, roughness: 0.24 }),
      liftPlaten: new THREE.MeshStandardMaterial({
        color: isHeavy ? '#ea580c' : '#38bdf8',
        metalness: 0.55,
        roughness: 0.3,
      }),
      copperContact: new THREE.MeshStandardMaterial({ color: '#b45309', metalness: 0.88, roughness: 0.22 }),
      batteryModule: new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.48, roughness: 0.46 }),
      sensorOptic: new THREE.MeshStandardMaterial({
        color: '#06b6d4',
        emissive: '#0891b2',
        emissiveIntensity: 0.45,
        metalness: 0.78,
        roughness: 0.12,
      }),
      safetyYellow: new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.24, roughness: 0.44 }),
      estopRed: new THREE.MeshStandardMaterial({ color: '#dc2626', metalness: 0.3, roughness: 0.35 }),
      barcodeOptic: new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.85,
        metalness: 0.35,
        roughness: 0.2,
      }),
    };
  }, [model.pairedAmr.key]);

  // Dynamic Charger / AMR Status LED Material
  const statusBeaconMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3b82f6',
        emissive: '#2563eb',
        emissiveIntensity: 1.4,
        metalness: 0.2,
        roughness: 0.2,
      }),
    [],
  );

  const barcodeAtlas = useMemo(() => getSharedBarcodeAtlasTexture(), []);
  const navBarcodesGeo = useMemo(() => {
    const arr = new Float32Array(model.navPositions.length * 4);
    for (let i = 0; i < model.navPositions.length; i += 1) {
      writeTileRect(arr, i, BARCODE_ATLAS_RECTS[model.navPositions[i].atlasKind]);
    }
    return createAtlasPlaneGeometry(arr);
  }, [model.navPositions]);
  const navBarcodesMat = useMemo(
    () => createAtlasInstancedMaterial(barcodeAtlas, [], { opacity: 1, alphaTest: 0.12 }),
    [barcodeAtlas],
  );

  useEffect(() => {
    return () => {
      Object.values(stageMaterials).forEach((m) => m.dispose());
      Object.values(amrMaterials).forEach((m) => m.dispose());
      statusBeaconMat.dispose();
      navBarcodesMat.dispose();
    };
  }, [stageMaterials, amrMaterials, statusBeaconMat, navBarcodesMat]);

  useEffect(() => () => navBarcodesGeo.dispose(), [navBarcodesGeo]);

  useLayoutEffect(() => {
    const mesh = navBarcodesRef.current;
    if (!mesh || model.navPositions.length === 0) return;
    SCRATCH_EULER.set(-Math.PI / 2, 0, 0);
    SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
    SCRATCH_SCALE.set(0.95, 0.95, 1);

    for (let i = 0; i < model.navPositions.length; i += 1) {
      const n = model.navPositions[i];
      SCRATCH_POS.set(n.pos[0], 0.012, n.pos[2]);
      SCRATCH_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.count = model.navPositions.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [model.navPositions]);

  useEffect(() => {
    animClockRef.current = 0;
  }, [model.key, demoPhase]);

  const activeStagePrims: readonly ChargingPrimitiveSpec[] = useMemo(() => {
    if (effectiveTier === 'far') return model.geometry.far;
    if (effectiveTier === 'medium') return model.geometry.medium;
    return model.geometry.close;
  }, [model.geometry, effectiveTier]);

  const amrChassisPrims = useMemo(() => {
    const sub =
      effectiveTier === 'far'
        ? model.pairedAmr.geometry.far
        : effectiveTier === 'medium'
          ? model.pairedAmr.geometry.medium
          : model.pairedAmr.geometry.close;
    return [...sub.chassis, ...sub.liftPlatform].filter(
      (p): p is AmrPrimitiveSpec & { role: Exclude<AmrMaterialRole, 'statusLed'> } =>
        p.role !== 'statusLed',
    );
  }, [model.pairedAmr.geometry, effectiveTier]);

  const amrStatusPrims = useMemo(
    () =>
      effectiveTier === 'far'
        ? model.pairedAmr.geometry.far.statusLights
        : effectiveTier === 'medium'
          ? model.pairedAmr.geometry.medium.statusLights
          : model.pairedAmr.geometry.close.statusLights,
    [model.pairedAmr.geometry, effectiveTier],
  );

  const amrWheelPrims = useMemo(
    () =>
      (effectiveTier === 'far'
        ? model.pairedAmr.geometry.far.leftWheel
        : effectiveTier === 'medium'
          ? model.pairedAmr.geometry.medium.leftWheel
          : model.pairedAmr.geometry.close.leftWheel
      ).filter(
        (p): p is AmrPrimitiveSpec & { role: Exclude<AmrMaterialRole, 'statusLed'> } =>
          p.role !== 'statusLed',
      ),
    [model.pairedAmr.geometry, effectiveTier],
  );

  // Conceptual 4-Step Docking Demo Pose
  const applyDockDemoPose = (phase: ChargingDemoPhase, rawT: number) => {
    const appP = model.geometry.approachPos;
    const dockP = model.geometry.primaryDockPos;
    const depP = model.geometry.departurePos;
    const qLaneZ = model.queueLaneZ;
    const wheelR = model.pairedAmr.geometry.driveWheelRadiusFt;

    let step = 0; // 0: static, 1: approach, 2: dock_engage, 3: charging_active, 4: undock_depart
    let u = 0;

    if (phase === 'static') {
      step = 0;
    } else if (phase === 'auto_loop') {
      const mod = rawT % 10.0;
      if (mod < 2.4) {
        step = 1;
        u = mod / 2.4;
      } else if (mod < 5.0) {
        step = 2;
        u = (mod - 2.4) / 2.6;
      } else if (mod < 7.6) {
        step = 3;
        u = (mod - 5.0) / 2.6;
      } else {
        step = 4;
        u = (mod - 7.6) / 2.4;
      }
    } else if (phase === 'approach_queue') {
      step = 1;
      u = demoPlaying ? (rawT % 2.4) / 2.4 : 0.85;
    } else if (phase === 'dock_engage') {
      step = 2;
      u = demoPlaying ? (rawT % 2.6) / 2.6 : 0.92;
    } else if (phase === 'charging_active') {
      step = 3;
      u = demoPlaying ? (rawT % 2.6) / 2.6 : 0.5;
    } else if (phase === 'undock_depart') {
      step = 4;
      u = demoPlaying ? (rawT % 2.4) / 2.4 : 0.8;
    }

    let x = dockP[0];
    let z = dockP[2];
    let rotY = 0;
    let wheelAngle = 0;

    if (step === 0) {
      x = dockP[0];
      z = dockP[2];
      rotY = 0;
      statusBeaconMat.color.set('#38bdf8');
      statusBeaconMat.emissive.set('#0284c7');
      statusBeaconMat.emissiveIntensity = 1.25;
    } else if (step === 1) {
      // Branch onto off-highway approach & queue corridor facing +X
      const smooth = u * u * (3 - 2 * u);
      x = lerp(appP[0], dockP[0], smooth);
      z = qLaneZ;
      rotY = HALF_PI;
      wheelAngle = (x - appP[0]) / wheelR;
      statusBeaconMat.color.set('#fbbf24');
      statusBeaconMat.emissive.set('#d97706');
      statusBeaconMat.emissiveIntensity = 1.35;
    } else if (step === 2) {
      // 90-deg turn toward dock contact face, then mate paddles onto contacts
      if (u < 0.42) {
        const s = u / 0.42;
        x = dockP[0];
        z = qLaneZ;
        rotY = lerp(HALF_PI, 0, s);
        wheelAngle = (HALF_PI * model.pairedAmr.geometry.driveAxleHalfTrackFt * s) / wheelR;
      } else {
        const s = (u - 0.42) / 0.58;
        const smooth = s * s * (3 - 2 * s);
        x = dockP[0];
        z = lerp(qLaneZ, dockP[2], smooth);
        rotY = 0;
        wheelAngle = (z - qLaneZ) / wheelR;
      }
      statusBeaconMat.color.set('#fbbf24');
      statusBeaconMat.emissive.set('#f59e0b');
      statusBeaconMat.emissiveIntensity = 1.6;
    } else if (step === 3) {
      // Mated on charging contact / diagnostic pad -> pulsing Cobalt Blue energy state
      x = dockP[0];
      z = dockP[2];
      rotY = 0;
      statusBeaconMat.color.set('#60a5fa');
      statusBeaconMat.emissive.set('#2563eb');
      statusBeaconMat.emissiveIntensity = 1.0 + 1.15 * (0.5 + 0.5 * Math.sin(u * Math.PI * 4));
    } else if (step === 4) {
      // Back straight out to off-highway departure lane, turn East, depart across DEP
      if (u < 0.35) {
        const s = u / 0.35;
        x = dockP[0];
        z = lerp(dockP[2], qLaneZ, s);
        rotY = 0;
        wheelAngle = (z - dockP[2]) / wheelR;
      } else if (u < 0.58) {
        const s = (u - 0.35) / 0.23;
        x = dockP[0];
        z = qLaneZ;
        rotY = lerp(0, HALF_PI, s);
      } else {
        const s = (u - 0.58) / 0.42;
        const smooth = s * s * (3 - 2 * s);
        x = lerp(dockP[0], depP[0], smooth);
        z = qLaneZ;
        rotY = HALF_PI;
        wheelAngle = (x - dockP[0]) / wheelR;
      }
      statusBeaconMat.color.set('#4ade80');
      statusBeaconMat.emissive.set('#16a34a');
      statusBeaconMat.emissiveIntensity = 1.65;
    }

    if (amrMoverRef.current) {
      amrMoverRef.current.position.set(x, 0, z);
      amrMoverRef.current.rotation.set(0, rotY, 0);
    }
    if (leftWheelRef.current) leftWheelRef.current.rotation.set(wheelAngle, 0, 0);
    if (rightWheelRef.current) rightWheelRef.current.rotation.set(wheelAngle, 0, 0);
  };

  useLayoutEffect(() => {
    applyDockDemoPose(demoPhase, animClockRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoPhase, demoPlaying, model.key, model.params.highwayOffsetFt, model.params.chargerQuantity, model.params.distributionMode]);

  useFrame((state, delta) => {
    const dist = state.camera.position.length();
    const nextTier: 'far' | 'medium' | 'close' =
      dist < 28 ? 'close' : dist < 52 ? 'medium' : 'far';
    if (lodPreview === 'auto' && nextTier !== autoTier) {
      setAutoTier(nextTier);
    }
    if (lodTierRef) {
      lodTierRef.current = effectiveTier;
    }

    if (demoPhase === 'static' || !demoPlaying) return;

    animClockRef.current += Math.min(delta, 0.05);
    applyDockDemoPose(demoPhase, animClockRef.current);
    state.invalidate();
  });

  const unitPlane = useMemo(() => getSharedUnitPlane(), []);
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const unitCyl = useMemo(() => getSharedUnitCylinder(), []);

  const turningCirclePts = useMemo(
    () => buildCirclePoints(model.validation.unloadedTurningEnvelopeFt / 2, 0.035),
    [model.validation.unloadedTurningEnvelopeFt],
  );
  const queueCenterLinePts = useMemo<[number, number, number][]>(
    () => [
      [-model.zoneWidthFt / 2 + 1, 0.02, model.queueLaneZ],
      [model.zoneWidthFt / 2 - 1, 0.02, model.queueLaneZ],
    ],
    [model.zoneWidthFt, model.queueLaneZ],
  );
  const highwayCenterLinePts = useMemo<[number, number, number][]>(
    () => [
      [-model.zoneWidthFt / 2 - 2, 0.02, model.highwayCenterZ],
      [model.zoneWidthFt / 2 + 2, 0.02, model.highwayCenterZ],
    ],
    [model.zoneWidthFt, model.highwayCenterZ],
  );
  const highwaySepGapPts = useMemo(
    () =>
      buildRectPoints(
        -model.zoneWidthFt / 2 + 1,
        model.zoneWidthFt / 2 - 1,
        model.highwayCenterZ + 2.0,
        model.queueLaneZ - model.validation.unloadedTurningEnvelopeFt / 2,
        0.04,
      ),
    [model.zoneWidthFt, model.highwayCenterZ, model.queueLaneZ, model.validation.unloadedTurningEnvelopeFt],
  );

  return (
    <group name="charging-maintenance-stage" rotation={[0, (rotationDeg * Math.PI) / 180, 0]}>
      {/* Concrete Floor Apron */}
      <mesh
        geometry={unitPlane}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[model.zoneWidthFt + 8, model.zoneDepthFt + 6, 1]}
        position={[0, -0.004, (6.5 + (model.highwayCenterZ - 3)) / 2]}
        receiveShadow={shadowsEnabled}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#e2e8f0" roughness={0.86} metalness={0.05} />
      </mesh>

      {/* Main Facility Highway Strip (Strictly Separated from Charging Queues) */}
      <mesh
        geometry={unitBox}
        scale={[model.zoneWidthFt + 6, 0.008, 4.0]}
        position={[0, 0.002, model.highwayCenterZ]}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#94a3b8" roughness={0.82} metalness={0.05} />
      </mesh>
      <Line points={highwayCenterLinePts} color="#f59e0b" lineWidth={2.2} dashed dashSize={1.0} gapSize={0.5} />

      {/* Off-Highway Charging / Maintenance Queue Corridor */}
      <mesh
        geometry={unitBox}
        scale={[model.zoneWidthFt, 0.008, 4.4]}
        position={[0, 0.002, model.queueLaneZ]}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} metalness={0.05} />
      </mesh>
      <Line points={queueCenterLinePts} color="#0284c7" lineWidth={1.6} dashed dashSize={0.8} gapSize={0.45} />

      {showHighwayZone && (
        <Line
          points={highwaySepGapPts}
          color={model.validation.queueSeparatedFromHighway ? '#16a34a' : '#dc2626'}
          lineWidth={2.4}
        />
      )}

      {showCellGrid && (
        <gridHelper
          args={[Math.max(model.zoneWidthFt + 8, 44), 22, '#94a3b8', '#cbd5e1']}
          position={[0, 0.005, -2]}
        />
      )}

      {/* Off-Highway Navigation Barcodes (APP, Q01..QN, DOCK-01..N, DEP) */}
      <instancedMesh
        ref={navBarcodesRef}
        args={[navBarcodesGeo, navBarcodesMat, model.navPositions.length]}
        raycast={NOOP_RAYCAST}
      />

      {/* Station Physical Infrastructure across selected LOD */}
      <InstancedByRole
        items={activeStagePrims}
        roleOrder={CHARGING_ROLE_ORDER}
        materials={stageMaterials}
        shadowsEnabled={shadowsEnabled}
      />

      {/* Dynamic Charger / Service Bay Status Beacons */}
      {model.geometry.statusLedPositions.map((pos, idx) => (
        <mesh
          key={`led-beacon-${idx}`}
          geometry={unitCyl}
          material={statusBeaconMat}
          position={[pos[0], pos[1], pos[2]]}
          scale={[0.38, 0.24, 0.38]}
          raycast={NOOP_RAYCAST}
        />
      ))}

      {/* Optional Spare / Offline Robots Parked in Secondary Bays */}
      {showSpareRobots &&
        model.geometry.spareParkingPositions.map((spPos, idx) => (
          <group key={`spare-amr-${idx}`} position={[spPos[0], 0, spPos[2]]}>
            <InstancedByRole
              items={amrChassisPrims}
              roleOrder={AMR_ROLE_ORDER}
              materials={amrMaterials}
              shadowsEnabled={shadowsEnabled}
            />
            <group
              position={[-model.pairedAmr.geometry.driveAxleHalfTrackFt, model.pairedAmr.geometry.driveWheelRadiusFt, 0]}
            >
              <InstancedByRole
                items={amrWheelPrims}
                roleOrder={AMR_ROLE_ORDER}
                materials={amrMaterials}
                shadowsEnabled={shadowsEnabled}
              />
            </group>
            <group
              position={[model.pairedAmr.geometry.driveAxleHalfTrackFt, model.pairedAmr.geometry.driveWheelRadiusFt, 0]}
            >
              <InstancedByRole
                items={amrWheelPrims}
                roleOrder={AMR_ROLE_ORDER}
                materials={amrMaterials}
                shadowsEnabled={shadowsEnabled}
              />
            </group>
          </group>
        ))}

      {/* Primary Hero Animated AMR Demonstrating Docking Sequence */}
      <group
        ref={amrMoverRef}
        position={[model.geometry.primaryDockPos[0], 0, model.geometry.primaryDockPos[2]]}
      >
        <InstancedByRole
          items={amrChassisPrims}
          roleOrder={AMR_ROLE_ORDER}
          materials={amrMaterials}
          shadowsEnabled={shadowsEnabled}
          disableFrustumCulling
        />
        <InstancedBatch
          items={amrStatusPrims}
          geometry={unitBox}
          material={statusBeaconMat}
          shadowsEnabled={false}
          disableFrustumCulling
        />
        <group
          ref={leftWheelRef}
          position={[-model.pairedAmr.geometry.driveAxleHalfTrackFt, model.pairedAmr.geometry.driveWheelRadiusFt, 0]}
        >
          <InstancedByRole
            items={amrWheelPrims}
            roleOrder={AMR_ROLE_ORDER}
            materials={amrMaterials}
            shadowsEnabled={shadowsEnabled}
            disableFrustumCulling
          />
        </group>
        <group
          ref={rightWheelRef}
          position={[model.pairedAmr.geometry.driveAxleHalfTrackFt, model.pairedAmr.geometry.driveWheelRadiusFt, 0]}
        >
          <InstancedByRole
            items={amrWheelPrims}
            roleOrder={AMR_ROLE_ORDER}
            materials={amrMaterials}
            shadowsEnabled={shadowsEnabled}
            disableFrustumCulling
          />
        </group>

        {showTurningEnvelope && (
          <Line
            points={turningCirclePts}
            color={model.validation.passed ? '#f59e0b' : '#ef4444'}
            lineWidth={1.85}
            dashed
            dashSize={0.5}
            gapSize={0.25}
          />
        )}
      </group>

      {/* Close-LOD Barcode & Station ID Plates */}
      {effectiveTier === 'close' && (
        <InstancedStageLabels labels={model.geometry.labelsClose} />
      )}

      {/* 3D Dimensional & Highway Separation Labels */}
      {showDimensions && (
        <group>
          <DimensionSprite
            text={`MAIN HIGHWAY (Separated by ${model.params.highwayOffsetFt.toFixed(1)} ft)`}
            position={[0, 0.85, model.highwayCenterZ]}
            scaleX={6.0}
          />
          <DimensionSprite
            text={`Off-Highway Queue Corridor (Center Z = ${model.queueLaneZ.toFixed(1)} ft)`}
            position={[-model.zoneWidthFt / 2 - 2.4, 0.9, model.queueLaneZ]}
            scaleX={5.6}
          />
          <DimensionSprite
            text={`Zone W: ${model.zoneWidthFt.toFixed(1)} ft (${model.params.distributionMode === 'distributed_pods' ? 'Distributed Pods' : 'Consolidated'})`}
            position={[0, 1.1, 6.8]}
            scaleX={6.2}
          />
        </group>
      )}
    </group>
  );
});
