import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AmrMaterialRole, AmrPrimitiveSpec } from '../../equipment/amrRobotTypes';
import type { EquipmentLodPreviewMode } from '../../equipment/equipmentTypes';
import type {
  OutboundMaterialRole,
  OutboundPrimitiveSpec,
  OutboundSequencePhase,
  OutboundStationModel,
} from '../../equipment/outboundStationTypes';
import { createRackLocationLabelAtlas } from '../../equipment/storageRackAtlas';
import type {
  RackLabelInstanceSpec,
  RackMaterialRole,
  RackPrimitiveSpec,
} from '../../equipment/storageRackTypes';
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

export interface OutboundStationStageProps {
  station: OutboundStationModel;
  sequencePhase: OutboundSequencePhase;
  sequencePlaying: boolean;
  showSeparationZone: boolean;
  showTurningEnvelope: boolean;
  showDimensions: boolean;
  showCellGrid: boolean;
  lodPreview: EquipmentLodPreviewMode;
  rotationDeg: number;
  shadowsEnabled: boolean;
  lodTierRef?: MutableRefObject<LodTier>;
}

const STATION_ROLE_ORDER: readonly OutboundMaterialRole[] = [
  'workstationSteel',
  'worktopSlate',
  'monitorBezel',
  'monitorGlow',
  'scannerHousing',
  'scannerLaser',
  'dockRail',
  'conveyorFrame',
  'conveyorRoller',
  'conveyorBelt',
  'wrapperSteel',
  'wrapperFilm',
  'putWallFrame',
  'ptlLightbar',
  'toteBlue',
  'toteTeal',
  'palletWood',
  'corrugatedCase',
  'stretchWrap',
  'safetyYellow',
  'barrierMesh',
  'operatorFloor',
  'exceptionAmber',
  'estopRed',
  'andonPole',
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

function InstancedStationLabels({ labels }: { labels: readonly RackLabelInstanceSpec[] }) {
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
      key={`out-labels-${labels.length}`}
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
  scaleX = 3.5,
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

export const OutboundStationStage = memo(function OutboundStationStage({
  station,
  sequencePhase,
  sequencePlaying,
  showSeparationZone,
  showTurningEnvelope,
  showDimensions,
  showCellGrid,
  lodPreview,
  rotationDeg,
  shadowsEnabled,
  lodTierRef,
}: OutboundStationStageProps) {
  const [autoTier, setAutoTier] = useState<'far' | 'medium' | 'close'>('close');
  const [activeRackLoaded, setActiveRackLoaded] = useState(true);
  const [outboundCargoVisible, setOutboundCargoVisible] = useState(false);
  const activeRackLoadedRef = useRef(true);
  const outboundCargoVisibleRef = useRef(false);

  const effectiveTier: 'far' | 'medium' | 'close' =
    lodPreview === 'auto' ? autoTier : lodPreview;

  // Imperative animated refs
  const amrMoverRef = useRef<THREE.Group>(null);
  const amrLiftRef = useRef<THREE.Group>(null);
  const leftWheelRef = useRef<THREE.Group>(null);
  const rightWheelRef = useRef<THREE.Group>(null);
  const activeRackGroupRef = useRef<THREE.Group>(null);
  const outboundCargoRef = useRef<THREE.Group>(null);
  const navBarcodesRef = useRef<THREE.InstancedMesh>(null);
  const animClockRef = useRef(0);

  const stationMaterials = useMemo<Record<OutboundMaterialRole, THREE.MeshStandardMaterial>>(
    () => ({
      workstationSteel: new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.62, roughness: 0.38 }),
      worktopSlate: new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.3, roughness: 0.56 }),
      monitorBezel: new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.55, roughness: 0.32 }),
      monitorGlow: new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.75,
        metalness: 0.15,
        roughness: 0.25,
      }),
      scannerHousing: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.68, roughness: 0.32 }),
      scannerLaser: new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 1.4,
        metalness: 0.2,
        roughness: 0.2,
      }),
      dockRail: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.78, roughness: 0.3 }),
      conveyorFrame: new THREE.MeshStandardMaterial({ color: '#0369a1', metalness: 0.52, roughness: 0.36 }),
      conveyorRoller: new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.84, roughness: 0.22 }),
      conveyorBelt: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.12, roughness: 0.78 }),
      wrapperSteel: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.68, roughness: 0.32 }),
      wrapperFilm: new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        metalness: 0.2,
        roughness: 0.2,
        transparent: true,
        opacity: 0.72,
      }),
      putWallFrame: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.66, roughness: 0.38 }),
      ptlLightbar: new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.9,
        metalness: 0.2,
        roughness: 0.25,
      }),
      toteBlue: new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.18, roughness: 0.45 }),
      toteTeal: new THREE.MeshStandardMaterial({ color: '#0d9488', metalness: 0.18, roughness: 0.45 }),
      palletWood: new THREE.MeshStandardMaterial({ color: '#b48a5a', metalness: 0.05, roughness: 0.86 }),
      corrugatedCase: new THREE.MeshStandardMaterial({ color: '#c29b6b', metalness: 0.04, roughness: 0.82 }),
      stretchWrap: new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        metalness: 0.15,
        roughness: 0.22,
        transparent: true,
        opacity: 0.76,
      }),
      safetyYellow: new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.24, roughness: 0.42 }),
      barrierMesh: new THREE.MeshStandardMaterial({
        color: '#facc15',
        metalness: 0.2,
        roughness: 0.6,
        transparent: true,
        opacity: 0.26,
      }),
      operatorFloor: new THREE.MeshStandardMaterial({ color: '#065f46', metalness: 0.08, roughness: 0.85 }),
      exceptionAmber: new THREE.MeshStandardMaterial({ color: '#b45309', metalness: 0.1, roughness: 0.82 }),
      estopRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.35,
        metalness: 0.25,
        roughness: 0.32,
      }),
      andonPole: new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.28 }),
    }),
    [],
  );

  const amrMaterials = useMemo<
    Record<Exclude<AmrMaterialRole, 'statusLed'>, THREE.MeshStandardMaterial>
  >(() => {
    const isHeavy = station.pairedAmrKey === 'heavy_pallet_amr';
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
  }, [station.pairedAmrKey]);

  const rackMaterials = useMemo<Record<RackMaterialRole, THREE.MeshStandardMaterial>>(
    () => ({
      structuralSteel: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.34 }),
      safetyOrange: new THREE.MeshStandardMaterial({ color: '#ea580c', metalness: 0.35, roughness: 0.42 }),
      uprightBlue: new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.42, roughness: 0.38 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.4 }),
      galvanizedDeck: new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.65, roughness: 0.35 }),
      liftPlateSteel: new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.55, roughness: 0.32 }),
      palletWood: new THREE.MeshStandardMaterial({ color: '#b48a5a', metalness: 0.05, roughness: 0.86 }),
      stretchWrap: new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        metalness: 0.15,
        roughness: 0.22,
        transparent: true,
        opacity: 0.76,
      }),
      corrugatedCase: new THREE.MeshStandardMaterial({ color: '#c29b6b', metalness: 0.04, roughness: 0.82 }),
      binBlue: new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.18, roughness: 0.48 }),
      binTeal: new THREE.MeshStandardMaterial({ color: '#0d9488', metalness: 0.18, roughness: 0.48 }),
      binAmber: new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.18, roughness: 0.48 }),
    }),
    [],
  );

  const andonRedMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#7f1d1d', emissive: '#ef4444', emissiveIntensity: 0.1 }),
    [],
  );
  const andonAmberMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#92400e', emissive: '#f59e0b', emissiveIntensity: 0.9 }),
    [],
  );
  const andonGreenMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#14532d', emissive: '#22c55e', emissiveIntensity: 0.25 }),
    [],
  );

  const barcodeAtlas = useMemo(() => getSharedBarcodeAtlasTexture(), []);
  const navBarcodesGeo = useMemo(() => {
    const arr = new Float32Array(station.navPositions.length * 4);
    for (let i = 0; i < station.navPositions.length; i += 1) {
      const kind = station.navPositions[i].atlasKind;
      writeTileRect(arr, i, BARCODE_ATLAS_RECTS[kind]);
    }
    return createAtlasPlaneGeometry(arr);
  }, [station.navPositions]);
  const navBarcodesMat = useMemo(
    () => createAtlasInstancedMaterial(barcodeAtlas, [], { opacity: 1, alphaTest: 0.12 }),
    [barcodeAtlas],
  );

  useEffect(() => {
    return () => {
      Object.values(stationMaterials).forEach((m) => m.dispose());
      Object.values(amrMaterials).forEach((m) => m.dispose());
      Object.values(rackMaterials).forEach((m) => m.dispose());
      andonRedMat.dispose();
      andonAmberMat.dispose();
      andonGreenMat.dispose();
      navBarcodesMat.dispose();
    };
  }, [stationMaterials, amrMaterials, rackMaterials, andonRedMat, andonAmberMat, andonGreenMat, navBarcodesMat]);

  useEffect(() => () => navBarcodesGeo.dispose(), [navBarcodesGeo]);

  useLayoutEffect(() => {
    const mesh = navBarcodesRef.current;
    if (!mesh || station.navPositions.length === 0) return;
    SCRATCH_EULER.set(-Math.PI / 2, 0, 0);
    SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
    SCRATCH_SCALE.set(0.95, 0.95, 1);

    for (let i = 0; i < station.navPositions.length; i += 1) {
      const n = station.navPositions[i];
      SCRATCH_POS.set(n.pos[0], 0.012, n.pos[2]);
      SCRATCH_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.count = station.navPositions.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [station.navPositions]);

  useEffect(() => {
    animClockRef.current = 0;
  }, [station.key, sequencePhase]);

  const activeStationPrims: readonly OutboundPrimitiveSpec[] = useMemo(() => {
    if (effectiveTier === 'far') return station.geometry.far;
    if (effectiveTier === 'medium') return station.geometry.medium;
    return station.geometry.close;
  }, [station.geometry, effectiveTier]);

  const amrChassisPrims = useMemo(
    () =>
      (effectiveTier === 'far'
        ? station.pairedAmr.geometry.far.chassis
        : effectiveTier === 'medium'
          ? station.pairedAmr.geometry.medium.chassis
          : station.pairedAmr.geometry.close.chassis
      ).filter((p): p is AmrPrimitiveSpec & { role: Exclude<AmrMaterialRole, 'statusLed'> } => p.role !== 'statusLed'),
    [station.pairedAmr.geometry, effectiveTier],
  );
  const amrLiftPrims = useMemo(
    () =>
      (effectiveTier === 'far'
        ? station.pairedAmr.geometry.far.liftPlatform
        : effectiveTier === 'medium'
          ? station.pairedAmr.geometry.medium.liftPlatform
          : station.pairedAmr.geometry.close.liftPlatform
      ).filter((p): p is AmrPrimitiveSpec & { role: Exclude<AmrMaterialRole, 'statusLed'> } => p.role !== 'statusLed'),
    [station.pairedAmr.geometry, effectiveTier],
  );
  const amrWheelPrims = useMemo(
    () =>
      (effectiveTier === 'far'
        ? station.pairedAmr.geometry.far.leftWheel
        : effectiveTier === 'medium'
          ? station.pairedAmr.geometry.medium.leftWheel
          : station.pairedAmr.geometry.close.leftWheel
      ).filter((p): p is AmrPrimitiveSpec & { role: Exclude<AmrMaterialRole, 'statusLed'> } => p.role !== 'statusLed'),
    [station.pairedAmr.geometry, effectiveTier],
  );

  const emptyRackPrims: readonly RackPrimitiveSpec[] = useMemo(() => {
    if (effectiveTier === 'far') return station.pairedRack.geometry.far;
    if (effectiveTier === 'medium') return station.pairedRack.geometry.medium;
    return station.pairedRack.geometry.close;
  }, [station.pairedRack.geometry, effectiveTier]);

  const loadedRackPrims: readonly RackPrimitiveSpec[] = useMemo(() => {
    const inv =
      effectiveTier === 'far'
        ? station.pairedRack.geometry.inventoryFar
        : effectiveTier === 'medium'
          ? station.pairedRack.geometry.inventoryMedium
          : station.pairedRack.geometry.inventoryClose;
    return [...emptyRackPrims, ...inv];
  }, [emptyRackPrims, station.pairedRack.geometry, effectiveTier]);

  // 3-step Outbound Sequence: Rack Arrival -> Product Picking -> Rack Departure
  const applySequencePose = (phase: OutboundSequencePhase, rawT: number) => {
    const laneZ = station.robotLaneZ;
    const queueX = -station.queuePitchFt;
    const departX = station.geometry.departurePos[0] + 2.2;
    const wheelR = station.pairedAmr.geometry.driveWheelRadiusFt;
    const liftMax = station.pairedAmr.params.liftHeightFt;
    const tunnelClearH = station.pairedRack.underRideTunnelFt.clearHeightFt;
    const robotH = station.pairedAmr.params.heightFt;

    const wrapP = station.geometry.wrapperCenterPos;
    const pickP = station.geometry.pickTargetPos;
    const convStart = station.geometry.conveyorStartPos;
    const convEnd = station.geometry.conveyorEndPos;

    let step = 0; // 0: static, 1: rack_arrival, 2: product_picking, 3: rack_departure
    let u = 0;

    if (phase === 'static') {
      step = 0;
    } else if (phase === 'auto_loop') {
      const mod = rawT % 9.0;
      if (mod < 3.0) {
        step = 1;
        u = mod / 3.0;
      } else if (mod < 6.5) {
        step = 2;
        u = (mod - 3.0) / 3.5;
      } else {
        step = 3;
        u = (mod - 6.5) / 2.5;
      }
    } else if (phase === 'rack_arrival') {
      step = 1;
      u = sequencePlaying ? (rawT % 3.0) / 3.0 : 0.9;
    } else if (phase === 'product_picking') {
      step = 2;
      u = sequencePlaying ? (rawT % 3.5) / 3.5 : 0.65;
    } else if (phase === 'rack_departure') {
      step = 3;
      u = sequencePlaying ? (rawT % 2.5) / 2.5 : 0.85;
    }

    let amrX = 0;
    let rackX = 0;
    let liftFraction = 0;
    let wheelAngle = 0;
    let cargoX = pickP[0];
    let cargoY = pickP[1];
    let cargoZ = pickP[2];
    let cargoRotY = 0;
    let showCargo = false;
    let nextRackLoaded = true;

    if (step === 0) {
      amrX = 0;
      rackX = 0;
      liftFraction = 0;
      showCargo = false;
      nextRackLoaded = true;
      stationMaterials.ptlLightbar.emissiveIntensity = 0.85;
      andonRedMat.emissiveIntensity = station.validation.passed ? 0.08 : 1.8;
      andonAmberMat.emissiveIntensity = 0.75;
      andonGreenMat.emissiveIntensity = station.validation.passed ? 0.6 : 0.08;
    } else if (step === 1) {
      // Phase 1: Loaded Rack arrives from single-lane Queue to PRES dock
      showCargo = false;
      nextRackLoaded = true;
      if (u < 0.72) {
        const s = u / 0.72;
        const smooth = s * s * (3 - 2 * s);
        amrX = lerp(queueX, 0, smooth);
        rackX = amrX;
        liftFraction = 1;
        wheelAngle = (amrX - queueX) / wheelR;
      } else {
        const s = (u - 0.72) / 0.28;
        amrX = 0;
        rackX = 0;
        liftFraction = 1 - s;
        wheelAngle = -queueX / wheelR;
      }
      stationMaterials.ptlLightbar.emissiveIntensity = 0.45;
      andonRedMat.emissiveIntensity = 0.08;
      andonAmberMat.emissiveIntensity = 1.5;
      andonGreenMat.emissiveIntensity = 0.45;
    } else if (step === 2) {
      // Phase 2: Product picked / handed over -> wrapper or conveyor takeaway
      amrX = 0;
      rackX = 0;
      liftFraction = 0;
      showCargo = true;
      nextRackLoaded = station.key !== 'pallet_outbound' || u < 0.35;

      if (u < 0.32) {
        // Move from rack window across safety curtain onto pick/build/inspect bench
        const s = u / 0.32;
        const smooth = s * s * (3 - 2 * s);
        cargoX = lerp(0, station.key === 'pallet_outbound' ? 4.4 : pickP[0], smooth);
        cargoY = lerp(station.key === 'pallet_outbound' ? 0.9 : 2.8, pickP[1], smooth) + Math.sin(s * Math.PI) * 0.4;
        cargoZ = lerp(laneZ, pickP[2], smooth);
      } else if (u < 0.68) {
        // Wrapper turntable spin (L00/L01) or packing/put-wall PTL confirmation (L02)
        const s = (u - 0.32) / 0.36;
        if (station.key === 'pallet_outbound') {
          cargoX = lerp(4.4, wrapP[0], clamp01(s * 2.2));
          cargoY = wrapP[1];
          cargoZ = wrapP[2];
          cargoRotY = s > 0.35 ? (s - 0.35) * Math.PI * 3 : 0;
        } else if (station.key === 'case_picking') {
          cargoX = lerp(pickP[0], wrapP[0], s);
          cargoY = wrapP[1];
          cargoZ = wrapP[2];
          cargoRotY = s * Math.PI * 2;
        } else {
          // Each picking: consolidated tote travels from Put-Wall to Packing Bench
          cargoX = lerp(pickP[0], convStart[0] - 2.6, s);
          cargoY = lerp(pickP[1], convStart[1], s);
          cargoZ = convStart[2];
        }
      } else {
        // Outbound shipment staging (L00) or roller/parcel conveyor takeaway (L01/L02)
        const s = (u - 0.68) / 0.32;
        cargoX = lerp(station.key === 'each_picking' ? convStart[0] - 2.6 : convStart[0], convEnd[0], s);
        cargoY = lerp(convStart[1], convEnd[1], s);
        cargoZ = convEnd[2];
      }

      stationMaterials.ptlLightbar.emissiveIntensity = 1.9;
      andonRedMat.emissiveIntensity = 0.08;
      andonAmberMat.emissiveIntensity = 0.7;
      andonGreenMat.emissiveIntensity = 1.65;
    } else if (step === 3) {
      // Phase 3: Processed rack lifts & departs over single-lane DEP barcode toward storage
      showCargo = false;
      nextRackLoaded = station.key !== 'pallet_outbound';
      if (u < 0.28) {
        const s = u / 0.28;
        amrX = 0;
        rackX = 0;
        liftFraction = s;
      } else {
        const s = (u - 0.28) / 0.72;
        const smooth = s * s * (3 - 2 * s);
        amrX = lerp(0, departX, smooth);
        rackX = amrX;
        liftFraction = 1;
        wheelAngle = amrX / wheelR;
      }
      stationMaterials.ptlLightbar.emissiveIntensity = 0.55;
      andonRedMat.emissiveIntensity = 0.08;
      andonAmberMat.emissiveIntensity = 0.1;
      andonGreenMat.emissiveIntensity = 1.9;
    }

    const liftY = liftFraction * liftMax;
    const rackRiseY = Math.max(0, robotH + liftY - tunnelClearH);

    if (amrMoverRef.current) amrMoverRef.current.position.set(amrX, 0, laneZ);
    if (amrLiftRef.current) amrLiftRef.current.position.set(0, liftY, 0);
    if (leftWheelRef.current) leftWheelRef.current.rotation.set(wheelAngle, 0, 0);
    if (rightWheelRef.current) rightWheelRef.current.rotation.set(wheelAngle, 0, 0);
    if (activeRackGroupRef.current) activeRackGroupRef.current.position.set(rackX, rackRiseY, laneZ);
    if (outboundCargoRef.current) {
      outboundCargoRef.current.position.set(cargoX, cargoY, cargoZ);
      outboundCargoRef.current.rotation.set(0, cargoRotY, 0);
    }

    if (nextRackLoaded !== activeRackLoadedRef.current) {
      activeRackLoadedRef.current = nextRackLoaded;
      setActiveRackLoaded(nextRackLoaded);
    }
    if (showCargo !== outboundCargoVisibleRef.current) {
      outboundCargoVisibleRef.current = showCargo;
      setOutboundCargoVisible(showCargo);
    }
  };

  useLayoutEffect(() => {
    applySequencePose(sequencePhase, animClockRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sequencePhase, sequencePlaying, station.key, station.robotLaneZ, station.queuePitchFt]);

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

    if (sequencePhase === 'static' || !sequencePlaying) return;

    animClockRef.current += Math.min(delta, 0.05);
    applySequencePose(sequencePhase, animClockRef.current);
    state.invalidate();
  });

  const unitPlane = useMemo(() => getSharedUnitPlane(), []);
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const unitCyl = useMemo(() => getSharedUnitCylinder(), []);

  const turningRadiusFt = station.validation.loadedTurningEnvelopeFt / 2;
  const loadedTurnCirclePts = useMemo(
    () => buildCirclePoints(turningRadiusFt, 0.035),
    [turningRadiusFt],
  );
  const centerLaneLinePts = useMemo<[number, number, number][]>(
    () => [
      [-station.params.stationWidthFt / 2 + 0.8, 0.02, station.robotLaneZ],
      [station.params.stationWidthFt / 2 - 0.8, 0.02, station.robotLaneZ],
    ],
    [station.params.stationWidthFt, station.robotLaneZ],
  );
  const separationGapPts = useMemo(
    () =>
      buildRectPoints(
        -station.params.stationWidthFt / 2 + 1,
        station.params.stationWidthFt / 2 - 1,
        station.validation.robotSweepBounds.maxZ,
        station.validation.operatorZoneBounds.minZ,
        0.04,
      ),
    [station.params.stationWidthFt, station.validation.robotSweepBounds.maxZ, station.validation.operatorZoneBounds.minZ],
  );

  return (
    <group name="outbound-station-stage" rotation={[0, (rotationDeg * Math.PI) / 180, 0]}>
      {/* Concrete station apron slab */}
      <mesh
        geometry={unitPlane}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[station.params.stationWidthFt + 6, station.params.stationDepthFt + 6, 1]}
        position={[0, -0.004, station.params.operatorZoneDepthFt - station.params.stationDepthFt / 2]}
        receiveShadow={shadowsEnabled}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#e2e8f0" roughness={0.86} metalness={0.05} />
      </mesh>

      {/* Single-lane Robot Travel & Presentation Corridor */}
      <mesh
        geometry={unitBox}
        scale={[station.params.stationWidthFt, 0.008, station.params.robotAisleWidthFt]}
        position={[0, 0.002, station.robotLaneZ]}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} metalness={0.05} />
      </mesh>
      <Line points={centerLaneLinePts} color="#0284c7" lineWidth={1.6} dashed dashSize={0.8} gapSize={0.45} />

      {showCellGrid && (
        <gridHelper
          args={[Math.max(station.params.stationWidthFt, 48), 24, '#94a3b8', '#cbd5e1']}
          position={[0, 0.005, 0]}
        />
      )}

      {/* Safety Separation Gap Highlight */}
      {showSeparationZone && (
        <Line
          points={separationGapPts}
          color={station.validation.zonesSeparated ? '#16a34a' : '#dc2626'}
          lineWidth={2.5}
        />
      )}

      {/* Single-Lane Barcodes (Approach, Queue, Presentation, Departure) */}
      <instancedMesh
        ref={navBarcodesRef}
        args={[navBarcodesGeo, navBarcodesMat, station.navPositions.length]}
        raycast={NOOP_RAYCAST}
      />

      {/* Station Physical Components across selected LOD */}
      <InstancedByRole
        items={activeStationPrims}
        roleOrder={STATION_ROLE_ORDER}
        materials={stationMaterials}
        shadowsEnabled={shadowsEnabled}
      />

      {/* Dynamic 3-Tier Status Indicator Tower */}
      <group position={station.geometry.andonTopPos}>
        <mesh geometry={unitCyl} material={andonRedMat} position={[0, 0.7, 0]} scale={[0.36, 0.34, 0.36]} raycast={NOOP_RAYCAST} />
        <mesh geometry={unitCyl} material={andonAmberMat} position={[0, 0.34, 0]} scale={[0.36, 0.34, 0.36]} raycast={NOOP_RAYCAST} />
        <mesh geometry={unitCyl} material={andonGreenMat} position={[0, -0.02, 0]} scale={[0.36, 0.34, 0.36]} raycast={NOOP_RAYCAST} />
      </group>

      {/* Animated Paired Stage 04.2 AMR + Turning Clearance Circle */}
      <group ref={amrMoverRef} position={[0, 0, station.robotLaneZ]}>
        <InstancedByRole
          items={amrChassisPrims}
          roleOrder={AMR_ROLE_ORDER}
          materials={amrMaterials}
          shadowsEnabled={shadowsEnabled}
          disableFrustumCulling
        />
        <group ref={amrLiftRef}>
          <InstancedByRole
            items={amrLiftPrims}
            roleOrder={AMR_ROLE_ORDER}
            materials={amrMaterials}
            shadowsEnabled={shadowsEnabled}
            disableFrustumCulling
          />
        </group>
        <group
          ref={leftWheelRef}
          position={[-station.pairedAmr.geometry.driveAxleHalfTrackFt, station.pairedAmr.geometry.driveWheelRadiusFt, 0]}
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
          position={[station.pairedAmr.geometry.driveAxleHalfTrackFt, station.pairedAmr.geometry.driveWheelRadiusFt, 0]}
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
            points={loadedTurnCirclePts}
            color={station.validation.passed ? '#f59e0b' : '#ef4444'}
            lineWidth={2}
            dashed
            dashSize={0.55}
            gapSize={0.28}
          />
        )}
      </group>

      {/* Presented Active Storage Rack */}
      <group ref={activeRackGroupRef} position={[0, 0, station.robotLaneZ]}>
        <InstancedByRole
          items={activeRackLoaded ? loadedRackPrims : emptyRackPrims}
          roleOrder={RACK_ROLE_ORDER}
          materials={rackMaterials}
          shadowsEnabled={shadowsEnabled}
          disableFrustumCulling
        />
      </group>

      {/* Animated Outbound Cargo / Picked Order Unit */}
      {outboundCargoVisible && (
        <group ref={outboundCargoRef} position={station.geometry.pickTargetPos}>
          {station.key === 'pallet_outbound' ? (
            <>
              <mesh geometry={unitBox} material={stationMaterials.palletWood} position={[0, 0.14, 0]} scale={[2.9, 0.28, 2.8]} raycast={NOOP_RAYCAST} />
              <mesh geometry={unitBox} material={stationMaterials.corrugatedCase} position={[0, 0.96, 0]} scale={[2.5, 1.35, 2.4]} raycast={NOOP_RAYCAST} />
              <mesh geometry={unitBox} material={stationMaterials.stretchWrap} position={[0, 0.96, 0]} scale={[2.6, 1.28, 2.5]} raycast={NOOP_RAYCAST} />
            </>
          ) : station.key === 'case_picking' ? (
            <mesh geometry={unitBox} material={stationMaterials.corrugatedCase} position={[0, 0.45, 0]} scale={[1.45, 0.9, 1.35]} raycast={NOOP_RAYCAST} />
          ) : (
            <mesh geometry={unitBox} material={stationMaterials.toteBlue} position={[0, 0.36, 0]} scale={[1.35, 0.72, 1.15]} raycast={NOOP_RAYCAST} />
          )}
        </group>
      )}

      {/* Close-LOD Station ID, Exception Plate & Single-Lane Barcode Tags */}
      {effectiveTier === 'close' && (
        <InstancedStationLabels labels={station.geometry.labelsClose} />
      )}

      {/* 3D Dimensional Callouts */}
      {showDimensions && (
        <group>
          <DimensionSprite
            text={`Station W: ${station.params.stationWidthFt.toFixed(0)} ft × D: ${station.params.stationDepthFt.toFixed(1)} ft`}
            position={[0, 0.9, station.params.operatorZoneDepthFt + 1.4]}
            scaleX={5.2}
          />
          <DimensionSprite
            text={`Single-Lane Aisle: ${station.params.robotAisleWidthFt.toFixed(2)} ft (Turn Ø ${station.validation.loadedTurningEnvelopeFt.toFixed(2)} ft)`}
            position={[-station.params.stationWidthFt / 2 - 2.6, 1.2, station.robotLaneZ]}
            scaleX={5.8}
          />
          <DimensionSprite
            text={`Op Circulation Depth: ${station.params.operatorZoneDepthFt.toFixed(1)} ft`}
            position={[-12, 1.1, station.params.operatorZoneDepthFt / 2]}
            scaleX={4.4}
          />
        </group>
      )}
    </group>
  );
});
