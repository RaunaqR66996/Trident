import { memo, useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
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
import type {
  EquipmentLodPreviewMode,
  EquipmentPrimitiveRole,
  EquipmentPrimitiveShape,
  EquipmentPrimitiveSpec,
  EquipmentPrototypeDefinition,
  RobotRackCompatibilityReport,
} from '../../equipment/equipmentTypes';
import { createRackLocationLabelAtlas } from '../../equipment/storageRackAtlas';
import type {
  RackGridCompatibilityReport,
  RackLabelInstanceSpec,
  RackMaterialRole,
  RackPrimitiveSpec,
  StorageRackModel,
} from '../../equipment/storageRackTypes';
import type { LodTier } from '../../types/rendering';
import { createDimensionLabelTexture } from './textureUtils';

interface EquipmentLibraryStageProps {
  equipment: EquipmentPrototypeDefinition;
  rackModel: StorageRackModel;
  isRackInspectionMode: boolean;
  showLoadedInventory: boolean;
  showDimensions: boolean;
  showBarcodeCellPad: boolean;
  gridValidation: RackGridCompatibilityReport;
  lodPreview: EquipmentLodPreviewMode;
  rotationDeg: number;
  showFootprint: boolean;
  showTurningEnvelope: boolean;
  showDockingInterfaces: boolean;
  showCellGrid: boolean;
  pairTestActive: boolean;
  pairRobot?: EquipmentPrototypeDefinition;
  pairRack?: EquipmentPrototypeDefinition;
  pairDocked?: boolean;
  compatibilityReport?: RobotRackCompatibilityReport | null;
  shadowsEnabled: boolean;
  lodTierRef?: MutableRefObject<LodTier>;
}

const ROLE_ORDER: readonly EquipmentPrimitiveRole[] = [
  'primaryMetal',
  'accentTrim',
  'safetyYellow',
  'darkChassis',
  'deckSurface',
  'sensorGlass',
  'copperContact',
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

function InstancedPrimitiveBatch<TRole extends string>({
  items,
  geometry,
  material,
  shadowsEnabled,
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
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || items.length === 0) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      dummy.position.set(p.pos[0], p.pos[1], p.pos[2]);
      if (p.rot) {
        dummy.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      } else {
        dummy.rotation.set(0, 0, 0);
      }
      dummy.scale.set(p.scale[0], p.scale[1], p.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <instancedMesh
      key={`eq-batch-${items.length}`}
      ref={meshRef}
      args={[geometry, material, items.length]}
      frustumCulled
      castShadow={shadowsEnabled}
      receiveShadow={shadowsEnabled}
      raycast={NOOP_RAYCAST}
    />
  );
}

function InstancedEquipmentGroup({
  primitives,
  position = [0, 0, 0],
  unitBoxGeometry,
  unitCylinderGeometry,
  materials,
  shadowsEnabled,
}: {
  primitives: readonly EquipmentPrimitiveSpec[];
  position?: readonly [number, number, number];
  unitBoxGeometry: THREE.BoxGeometry;
  unitCylinderGeometry: THREE.CylinderGeometry;
  materials: Record<EquipmentPrimitiveRole, THREE.MeshStandardMaterial>;
  shadowsEnabled: boolean;
}) {
  const grouped = useMemo(() => {
    const buckets = new Map<
      string,
      { shape: EquipmentPrimitiveShape; role: EquipmentPrimitiveRole; list: EquipmentPrimitiveSpec[] }
    >();
    for (const shape of ['box', 'cylinder'] as const) {
      for (const role of ROLE_ORDER) {
        buckets.set(`${shape}:${role}`, { shape, role, list: [] });
      }
    }
    for (const prim of primitives) {
      buckets.get(`${prim.shape}:${prim.role}`)?.list.push(prim);
    }
    return Array.from(buckets.values()).filter((b) => b.list.length > 0);
  }, [primitives]);

  return (
    <group position={[position[0], position[1], position[2]]}>
      {grouped.map((g) => (
        <InstancedPrimitiveBatch
          key={`${g.shape}-${g.role}-${g.list.length}`}
          items={g.list}
          geometry={g.shape === 'cylinder' ? unitCylinderGeometry : unitBoxGeometry}
          material={materials[g.role]}
          shadowsEnabled={shadowsEnabled}
        />
      ))}
    </group>
  );
}

function InstancedRackGroup({
  framePrimitives,
  inventoryPrimitives,
  showLoadedInventory,
  unitBoxGeometry,
  unitCylinderGeometry,
  materials,
  shadowsEnabled,
}: {
  framePrimitives: readonly RackPrimitiveSpec[];
  inventoryPrimitives: readonly RackPrimitiveSpec[];
  showLoadedInventory: boolean;
  unitBoxGeometry: THREE.BoxGeometry;
  unitCylinderGeometry: THREE.CylinderGeometry;
  materials: Record<RackMaterialRole, THREE.MeshStandardMaterial>;
  shadowsEnabled: boolean;
}) {
  const grouped = useMemo(() => {
    const buckets = new Map<
      string,
      { shape: 'box' | 'cylinder'; role: RackMaterialRole; list: RackPrimitiveSpec[] }
    >();
    for (const shape of ['box', 'cylinder'] as const) {
      for (const role of RACK_ROLE_ORDER) {
        buckets.set(`${shape}:${role}`, { shape, role, list: [] });
      }
    }
    for (const prim of framePrimitives) {
      buckets.get(`${prim.shape}:${prim.role}`)?.list.push(prim);
    }
    if (showLoadedInventory) {
      for (const prim of inventoryPrimitives) {
        buckets.get(`${prim.shape}:${prim.role}`)?.list.push(prim);
      }
    }
    return Array.from(buckets.values()).filter((b) => b.list.length > 0);
  }, [framePrimitives, inventoryPrimitives, showLoadedInventory]);

  return (
    <group>
      {grouped.map((g) => (
        <InstancedPrimitiveBatch
          key={`${g.shape}-${g.role}-${g.list.length}`}
          items={g.list}
          geometry={g.shape === 'cylinder' ? unitCylinderGeometry : unitBoxGeometry}
          material={materials[g.role]}
          shadowsEnabled={shadowsEnabled}
        />
      ))}
    </group>
  );
}

function InstancedRackLabels({ labels }: { labels: readonly RackLabelInstanceSpec[] }) {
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
    for (let i = 0; i < labels.length; i++) {
      writeTileRect(arr, i, atlas.tileRects.get(labels[i].code) ?? [0, 0, 1, 1]);
    }
    return arr;
  }, [labels, atlas]);

  const geometry = useMemo(() => createAtlasPlaneGeometry(tileRects), [tileRects]);
  const material = useMemo(
    () => createAtlasInstancedMaterial(atlas.texture, [], { opacity: 0.98, alphaTest: 0.05 }),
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
    const dummy = new THREE.Object3D();
    for (let i = 0; i < labels.length; i++) {
      const l = labels[i];
      dummy.position.set(l.pos[0], l.pos[1], l.pos[2]);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(l.scale[0], l.scale[1], 1);
      dummy.updateMatrix();
      SCRATCH_MAT4.copy(dummy.matrix);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [labels]);

  if (labels.length === 0) return null;

  return (
    <instancedMesh
      key={`rack-labels-${labels.length}`}
      ref={meshRef}
      args={[geometry, material, labels.length]}
      frustumCulled
      raycast={NOOP_RAYCAST}
      renderOrder={4}
    />
  );
}

export const EquipmentLibraryStage = memo(function EquipmentLibraryStage({
  equipment,
  rackModel,
  isRackInspectionMode,
  showLoadedInventory,
  showDimensions,
  showBarcodeCellPad,
  gridValidation,
  lodPreview,
  rotationDeg,
  showFootprint,
  showTurningEnvelope,
  showDockingInterfaces,
  showCellGrid,
  pairTestActive,
  pairRobot,
  pairRack,
  pairDocked = true,
  compatibilityReport,
  shadowsEnabled,
  lodTierRef,
}: EquipmentLibraryStageProps) {
  const unitBoxGeometry = useMemo(() => getSharedUnitBox(), []);
  const unitCylinderGeometry = useMemo(() => getSharedUnitCylinder(), []);
  const unitPlaneGeometry = useMemo(() => getSharedUnitPlane(), []);
  const barcodeAtlasTexture = useMemo(() => getSharedBarcodeAtlasTexture(), []);

  const materials = useMemo<Record<EquipmentPrimitiveRole, THREE.MeshStandardMaterial>>(
    () => ({
      primaryMetal: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.42,
        metalness: 0.56,
      }),
      accentTrim: new THREE.MeshStandardMaterial({
        color: '#ea580c',
        roughness: 0.44,
        metalness: 0.3,
      }),
      safetyYellow: new THREE.MeshStandardMaterial({
        color: '#eab308',
        roughness: 0.4,
        metalness: 0.18,
      }),
      darkChassis: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.58,
        metalness: 0.42,
      }),
      deckSurface: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.72,
        metalness: 0.12,
      }),
      sensorGlass: new THREE.MeshStandardMaterial({
        color: '#0ea5e9',
        roughness: 0.18,
        metalness: 0.25,
        emissive: '#0369a1',
        emissiveIntensity: 0.35,
      }),
      copperContact: new THREE.MeshStandardMaterial({
        color: '#d97706',
        roughness: 0.28,
        metalness: 0.85,
      }),
    }),
    [],
  );

  const rackMaterials = useMemo<Record<RackMaterialRole, THREE.MeshStandardMaterial>>(
    () => ({
      structuralSteel: new THREE.MeshStandardMaterial({
        color: '#475569',
        roughness: 0.45,
        metalness: 0.6,
      }),
      safetyOrange: new THREE.MeshStandardMaterial({
        color: '#ea580c',
        roughness: 0.38,
        metalness: 0.25,
      }),
      uprightBlue: new THREE.MeshStandardMaterial({
        color: '#1e3a8a',
        roughness: 0.4,
        metalness: 0.48,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.55,
        metalness: 0.5,
      }),
      galvanizedDeck: new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.36,
        metalness: 0.72,
      }),
      liftPlateSteel: new THREE.MeshStandardMaterial({
        color: '#0284c7',
        roughness: 0.32,
        metalness: 0.65,
      }),
      palletWood: new THREE.MeshStandardMaterial({
        color: '#c29258',
        roughness: 0.86,
        metalness: 0.04,
      }),
      stretchWrap: new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.28,
        metalness: 0.08,
      }),
      corrugatedCase: new THREE.MeshStandardMaterial({
        color: '#b5895a',
        roughness: 0.85,
        metalness: 0.02,
      }),
      binBlue: new THREE.MeshStandardMaterial({
        color: '#2563eb',
        roughness: 0.46,
        metalness: 0.06,
      }),
      binTeal: new THREE.MeshStandardMaterial({
        color: '#0d9488',
        roughness: 0.46,
        metalness: 0.06,
      }),
      binAmber: new THREE.MeshStandardMaterial({
        color: '#d97706',
        roughness: 0.46,
        metalness: 0.06,
      }),
    }),
    [],
  );

  // Real storage barcode pad on the floor rendered via shared Stage 02.5 atlas
  const barcodePadTile = useMemo(() => new Float32Array(BARCODE_ATLAS_RECTS.storage), []);
  const barcodePadGeom = useMemo(() => createAtlasPlaneGeometry(barcodePadTile), [barcodePadTile]);
  const barcodePadMat = useMemo(
    () =>
      createAtlasInstancedMaterial(barcodeAtlasTexture, [], {
        opacity: 0.92,
        alphaTest: 0.02,
      }),
    [barcodeAtlasTexture],
  );
  const barcodePadRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(rackMaterials).forEach((m) => m.dispose());
      barcodePadGeom.dispose();
      barcodePadMat.dispose();
    };
  }, [materials, rackMaterials, barcodePadGeom, barcodePadMat]);

  useLayoutEffect(() => {
    const mesh = barcodePadRef.current;
    if (!mesh || !showBarcodeCellPad) return;
    const dummy = new THREE.Object3D();
    dummy.position.set(0, 0.012, 0);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(gridValidation.cellPitchXFt, gridValidation.cellPitchZFt, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(0, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [showBarcodeCellPad, gridValidation.cellPitchXFt, gridValidation.cellPitchZFt]);

  const farGroupRef = useRef<THREE.Group>(null);
  const medGroupRef = useRef<THREE.Group>(null);
  const closeGroupRef = useRef<THREE.Group>(null);

  useFrame(({ camera }) => {
    let resolved: LodTier;
    if (lodPreview !== 'auto') {
      resolved = lodPreview;
    } else if (camera instanceof THREE.OrthographicCamera) {
      resolved = camera.zoom >= 12 ? 'close' : camera.zoom >= 5 ? 'medium' : 'far';
    } else {
      const dist = camera.position.length();
      resolved = dist <= 28 ? 'close' : dist <= 62 ? 'medium' : 'far';
    }

    if (lodTierRef) {
      lodTierRef.current = resolved;
    }
    if (farGroupRef.current) farGroupRef.current.visible = resolved === 'far';
    if (medGroupRef.current) medGroupRef.current.visible = resolved === 'medium';
    if (closeGroupRef.current) closeGroupRef.current.visible = resolved === 'close';
  });

  const activeWidth = isRackInspectionMode && !pairTestActive
    ? rackModel.params.widthFt
    : (pairTestActive && pairRack ? pairRack.dimensions.widthFt : equipment.dimensions.widthFt);
  const activeDepth = isRackInspectionMode && !pairTestActive
    ? rackModel.params.depthFt
    : (pairTestActive && pairRack ? pairRack.dimensions.depthFt : equipment.dimensions.depthFt);
  const activeHeight = isRackInspectionMode && !pairTestActive
    ? rackModel.params.heightFt
    : (pairTestActive && pairRack ? pairRack.dimensions.heightFt : equipment.dimensions.heightFt);

  const activeFootprint = isRackInspectionMode && !pairTestActive
    ? rackModel.operatingFootprintFt
    : (pairTestActive && pairRack ? pairRack.operatingFootprintFt : equipment.operatingFootprintFt);

  const activeTurningDia = isRackInspectionMode && !pairTestActive
    ? showLoadedInventory
      ? rackModel.loadedTurningEnvelopeFt
      : rackModel.emptyTurningEnvelopeFt
    : pairTestActive && compatibilityReport
      ? compatibilityReport.loadedTurningDiameterFt
      : equipment.turningClearanceDiameterFt;

  const turningRadius = activeTurningDia / 2;

  const envelopeColor =
    pairTestActive && compatibilityReport
      ? compatibilityReport.compatible
        ? '#16a34a'
        : '#dc2626'
      : isRackInspectionMode && !gridValidation.compatible
        ? '#dc2626'
        : '#0284c7';

  const secondaryRobot = pairTestActive && pairRobot ? pairRobot : null;
  const robotZOffset = secondaryRobot
    ? pairDocked
      ? 0
      : -(activeDepth / 2 + secondaryRobot.dimensions.depthFt / 2 + 1.4)
    : 0;

  const rotRad = (rotationDeg * Math.PI) / 180;

  const footprintBorderPoints = useMemo<Array<[number, number, number]>>(() => {
    const hx = activeFootprint.widthFt / 2;
    const hz = activeFootprint.depthFt / 2;
    const y = 0.025;
    return [
      [-hx, y, -hz],
      [hx, y, -hz],
      [hx, y, hz],
      [-hx, y, hz],
      [-hx, y, -hz],
    ];
  }, [activeFootprint.widthFt, activeFootprint.depthFt]);

  const cellRefPoints = useMemo<Array<[number, number, number]>>(() => {
    const hx = gridValidation.cellPitchXFt / 2;
    const hz = gridValidation.cellPitchZFt / 2;
    const y = 0.016;
    return [
      [-hx, y, -hz],
      [hx, y, -hz],
      [hx, y, hz],
      [-hx, y, hz],
      [-hx, y, -hz],
    ];
  }, [gridValidation.cellPitchXFt, gridValidation.cellPitchZFt]);

  const turningCirclePoints = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [];
    const segs = 48;
    const y = 0.032;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([Math.cos(a) * turningRadius, y, Math.sin(a) * turningRadius]);
    }
    return pts;
  }, [turningRadius]);

  // 3D Dimension callout textures
  const dimAssets = useMemo(() => {
    if (!showDimensions) return null;
    const wTag = createDimensionLabelTexture(`W ${activeWidth.toFixed(2)} ft`, 'RACK WIDTH');
    const dTag = createDimensionLabelTexture(`D ${activeDepth.toFixed(2)} ft`, 'RACK DEPTH');
    const hTag = createDimensionLabelTexture(`H ${activeHeight.toFixed(2)} ft`, 'TOTAL HEIGHT');
    const gcTag = isRackInspectionMode
      ? createDimensionLabelTexture(
          `CLR ${rackModel.params.groundClearanceFt.toFixed(2)} ft`,
          'TUNNEL CLEARANCE',
        )
      : null;
    return { wTag, dTag, hTag, gcTag };
  }, [
    showDimensions,
    activeWidth,
    activeDepth,
    activeHeight,
    isRackInspectionMode,
    rackModel.params.groundClearanceFt,
  ]);

  useEffect(() => {
    return () => {
      if (!dimAssets) return;
      dimAssets.wTag.texture.dispose();
      dimAssets.dTag.texture.dispose();
      dimAssets.hTag.texture.dispose();
      dimAssets.gcTag?.texture.dispose();
    };
  }, [dimAssets]);

  const activeDockingSpecs = useMemo(() => {
    if (isRackInspectionMode && !pairTestActive) {
      return [
        {
          id: `${rackModel.params.rackId}-TUNNEL`,
          localOffsetFt: [0, rackModel.underRideTunnelFt.clearHeightFt / 2, 0] as const,
          clearanceBoxFt: [
            rackModel.underRideTunnelFt.clearWidthFt,
            rackModel.underRideTunnelFt.clearHeightFt,
            rackModel.underRideTunnelFt.clearDepthFt,
          ] as const,
          zShift: 0,
        },
      ];
    }
    const baseSpec = pairTestActive && pairRack ? pairRack : equipment;
    const list = baseSpec.dockingInterfaces.map((d) => ({ ...d, zShift: 0 }));
    if (secondaryRobot) {
      secondaryRobot.dockingInterfaces.forEach((d) =>
        list.push({ ...d, zShift: robotZOffset }),
      );
    }
    return list;
  }, [
    isRackInspectionMode,
    pairTestActive,
    rackModel,
    equipment,
    pairRack,
    secondaryRobot,
    robotZOffset,
  ]);

  return (
    <group name="equipment-library-studio">
      <mesh
        geometry={unitPlaneGeometry}
        position={[0, -0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[30, 30, 1]}
        receiveShadow={shadowsEnabled}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#e2e8f0" roughness={0.88} metalness={0.04} />
      </mesh>
      <gridHelper args={[28, 28, '#94a3b8', '#cbd5e1']} position={[0, 0.004, 0]} />

      {/* Real Storage Barcode Pad scaled to active Phase 01 navigation cell pitch */}
      {showBarcodeCellPad && (
        <instancedMesh
          ref={barcodePadRef}
          args={[barcodePadGeom, barcodePadMat, 1]}
          raycast={NOOP_RAYCAST}
          renderOrder={1}
        />
      )}

      {/* Storage cell grid boundary */}
      {(showCellGrid || showBarcodeCellPad) && (
        <Line
          points={cellRefPoints}
          color={gridValidation.compatible ? '#16a34a' : '#dc2626'}
          lineWidth={2}
          dashed
          dashSize={0.35}
          gapSize={0.2}
        />
      )}

      {/* Rotatable Turntable Assembly */}
      <group rotation={[0, rotRad, 0]}>
        {showFootprint && (
          <group name="operating-footprint-envelope">
            <mesh
              geometry={unitPlaneGeometry}
              position={[0, 0.02, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[activeFootprint.widthFt, activeFootprint.depthFt, 1]}
              raycast={NOOP_RAYCAST}
            >
              <meshBasicMaterial color="#16a34a" transparent opacity={0.14} depthWrite={false} />
            </mesh>
            <Line points={footprintBorderPoints} color="#15803d" lineWidth={2} />
          </group>
        )}

        {showTurningEnvelope && (
          <group name="turning-clearance-envelope">
            <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
              <ringGeometry args={[Math.max(0.2, turningRadius - 0.14), turningRadius, 64]} />
              <meshBasicMaterial
                color={envelopeColor}
                transparent
                opacity={0.7}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <Line points={turningCirclePoints} color={envelopeColor} lineWidth={1.6} />
          </group>
        )}

        {showDockingInterfaces &&
          activeDockingSpecs.map((spec, idx) => (
            <group
              key={`${spec.id}-${idx}`}
              position={[
                spec.localOffsetFt[0],
                spec.localOffsetFt[1],
                spec.localOffsetFt[2] + spec.zShift,
              ]}
            >
              <mesh
                geometry={unitBoxGeometry}
                scale={[spec.clearanceBoxFt[0], spec.clearanceBoxFt[1], spec.clearanceBoxFt[2]]}
                raycast={NOOP_RAYCAST}
              >
                <meshBasicMaterial color="#7c3aed" transparent opacity={0.14} depthWrite={false} />
              </mesh>
              <mesh
                geometry={unitBoxGeometry}
                scale={[spec.clearanceBoxFt[0], spec.clearanceBoxFt[1], spec.clearanceBoxFt[2]]}
                raycast={NOOP_RAYCAST}
              >
                <meshBasicMaterial color="#7c3aed" wireframe />
              </mesh>
            </group>
          ))}

        {/* 3D Dimension Annotations */}
        {showDimensions && dimAssets && (
          <group name="equipment-dimension-guides">
            {/* Width line (South +Z) */}
            <Line
              points={[
                [-activeWidth / 2, 0.05, activeDepth / 2 + 1.0],
                [activeWidth / 2, 0.05, activeDepth / 2 + 1.0],
              ]}
              color="#0f172a"
              lineWidth={2}
            />
            <sprite
              position={[0, 0.35, activeDepth / 2 + 1.45]}
              scale={[0.55 * dimAssets.wTag.aspect, 0.55, 1]}
              raycast={NOOP_RAYCAST}
            >
              <spriteMaterial map={dimAssets.wTag.texture} transparent depthTest={false} />
            </sprite>

            {/* Depth line (East +X) */}
            <Line
              points={[
                [activeWidth / 2 + 1.0, 0.05, -activeDepth / 2],
                [activeWidth / 2 + 1.0, 0.05, activeDepth / 2],
              ]}
              color="#0f172a"
              lineWidth={2}
            />
            <sprite
              position={[activeWidth / 2 + 1.65, 0.35, 0]}
              scale={[0.55 * dimAssets.dTag.aspect, 0.55, 1]}
              raycast={NOOP_RAYCAST}
            >
              <spriteMaterial map={dimAssets.dTag.texture} transparent depthTest={false} />
            </sprite>

            {/* Height line */}
            <Line
              points={[
                [-activeWidth / 2 - 0.9, 0, -activeDepth / 2],
                [-activeWidth / 2 - 0.9, activeHeight, -activeDepth / 2],
              ]}
              color="#0369a1"
              lineWidth={2}
            />
            <sprite
              position={[-activeWidth / 2 - 1.8, activeHeight / 2, -activeDepth / 2]}
              scale={[0.55 * dimAssets.hTag.aspect, 0.55, 1]}
              raycast={NOOP_RAYCAST}
            >
              <spriteMaterial map={dimAssets.hTag.texture} transparent depthTest={false} />
            </sprite>

            {/* Ground Clearance callout */}
            {dimAssets.gcTag && (
              <>
                <Line
                  points={[
                    [activeWidth / 2 + 0.45, 0, activeDepth / 2],
                    [activeWidth / 2 + 0.45, rackModel.params.groundClearanceFt, activeDepth / 2],
                  ]}
                  color="#7c3aed"
                  lineWidth={2}
                />
                <sprite
                  position={[
                    activeWidth / 2 + 1.35,
                    rackModel.params.groundClearanceFt * 0.65,
                    activeDepth / 2 + 0.3,
                  ]}
                  scale={[0.48 * dimAssets.gcTag.aspect, 0.48, 1]}
                  raycast={NOOP_RAYCAST}
                >
                  <spriteMaterial map={dimAssets.gcTag.texture} transparent depthTest={false} />
                </sprite>
              </>
            )}
          </group>
        )}

        {/* FAR LOD */}
        <group ref={farGroupRef} visible={lodPreview === 'far'}>
          {isRackInspectionMode && !pairTestActive ? (
            <InstancedRackGroup
              framePrimitives={rackModel.geometry.far}
              inventoryPrimitives={rackModel.geometry.inventoryFar}
              showLoadedInventory={showLoadedInventory}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={rackMaterials}
              shadowsEnabled={shadowsEnabled}
            />
          ) : (
            <InstancedEquipmentGroup
              primitives={pairTestActive && pairRack ? pairRack.lodProfile.far : equipment.lodProfile.far}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={materials}
              shadowsEnabled={shadowsEnabled}
            />
          )}
          {secondaryRobot && (
            <InstancedEquipmentGroup
              primitives={secondaryRobot.lodProfile.far}
              position={[0, 0, robotZOffset]}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={materials}
              shadowsEnabled={shadowsEnabled}
            />
          )}
        </group>

        {/* MEDIUM LOD */}
        <group ref={medGroupRef} visible={lodPreview === 'medium'}>
          {isRackInspectionMode && !pairTestActive ? (
            <InstancedRackGroup
              framePrimitives={rackModel.geometry.medium}
              inventoryPrimitives={rackModel.geometry.inventoryMedium}
              showLoadedInventory={showLoadedInventory}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={rackMaterials}
              shadowsEnabled={shadowsEnabled}
            />
          ) : (
            <InstancedEquipmentGroup
              primitives={pairTestActive && pairRack ? pairRack.lodProfile.medium : equipment.lodProfile.medium}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={materials}
              shadowsEnabled={shadowsEnabled}
            />
          )}
          {secondaryRobot && (
            <InstancedEquipmentGroup
              primitives={secondaryRobot.lodProfile.medium}
              position={[0, 0, robotZOffset]}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={materials}
              shadowsEnabled={shadowsEnabled}
            />
          )}
        </group>

        {/* CLOSE LOD */}
        <group ref={closeGroupRef} visible={lodPreview === 'close' || lodPreview === 'auto'}>
          {isRackInspectionMode && !pairTestActive ? (
            <>
              <InstancedRackGroup
                framePrimitives={rackModel.geometry.close}
                inventoryPrimitives={rackModel.geometry.inventoryClose}
                showLoadedInventory={showLoadedInventory}
                unitBoxGeometry={unitBoxGeometry}
                unitCylinderGeometry={unitCylinderGeometry}
                materials={rackMaterials}
                shadowsEnabled={shadowsEnabled}
              />
              <InstancedRackLabels labels={rackModel.geometry.labelsClose} />
            </>
          ) : (
            <InstancedEquipmentGroup
              primitives={pairTestActive && pairRack ? pairRack.lodProfile.close : equipment.lodProfile.close}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={materials}
              shadowsEnabled={shadowsEnabled}
            />
          )}
          {secondaryRobot && (
            <InstancedEquipmentGroup
              primitives={secondaryRobot.lodProfile.close}
              position={[0, 0, robotZOffset]}
              unitBoxGeometry={unitBoxGeometry}
              unitCylinderGeometry={unitCylinderGeometry}
              materials={materials}
              shadowsEnabled={shadowsEnabled}
            />
          )}
        </group>
      </group>
    </group>
  );
});
