import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildAmrRobotModel } from '../../equipment/amrRobotLibrary';
import { buildChargingMaintenanceModel } from '../../equipment/chargingMaintenanceLibrary';
import type { ChargingMaintenanceKey } from '../../equipment/chargingMaintenanceTypes';
import type {
  DeployedRackInstance,
  DeployedRobotInstance,
  DeployedStationPlacement,
  FacilityDeploymentData,
  FloorDeploymentData,
} from '../../equipment/facilityDeploymentTypes';
import { buildInductionStationModel } from '../../equipment/inductionStationLibrary';
import type { InductionStationKey } from '../../equipment/inductionStationTypes';
import { buildOutboundStationModel } from '../../equipment/outboundStationLibrary';
import type { OutboundStationKey } from '../../equipment/outboundStationTypes';
import { buildStorageRackModel } from '../../equipment/storageRackLibrary';
import {
  getSharedUnitBox,
  getSharedUnitCylinder,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { LodBias } from '../../types/rendering';
import type { FloorLevelId, SectionId, VisibilityState } from '../../types/viewport';

interface FacilityEquipmentLayerProps {
  deployment: FacilityDeploymentData;
  activeFloorIds: readonly FloorLevelId[];
  activeModuleIds: ReadonlySet<string>;
  floorOffsets: Record<FloorLevelId, number>;
  visibility: VisibilityState;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
  isMultiFloorOverview: boolean;
  lodBias: LodBias;
}

type UnifiedStationRole =
  | 'steel'
  | 'slate'
  | 'safetyYellow'
  | 'operatorGreen'
  | 'conveyorBlue'
  | 'cabinetRed'
  | 'screenCyan'
  | 'copperGold'
  | 'cargoTan'
  | 'toteBlue';

const UNIFIED_ROLES: readonly UnifiedStationRole[] = [
  'steel',
  'slate',
  'safetyYellow',
  'operatorGreen',
  'conveyorBlue',
  'cabinetRed',
  'screenCyan',
  'copperGold',
  'cargoTan',
  'toteBlue',
];

const SECTION_IDS: readonly SectionId[] = ['A', 'B', 'C', 'D', 'E'];

const SCRATCH_MAT4 = new THREE.Matrix4();
const SCRATCH_POS = new THREE.Vector3();
const SCRATCH_QUAT = new THREE.Quaternion();
const SCRATCH_EULER = new THREE.Euler();
const SCRATCH_SCALE = new THREE.Vector3();
const SCRATCH_PARENT_MAT4 = new THREE.Matrix4();
const SCRATCH_LOCAL_MAT4 = new THREE.Matrix4();

function writeBoxToFloat32(
  out: Float32Array,
  idx: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rotY = 0,
): void {
  SCRATCH_POS.set(x, y, z);
  if (rotY !== 0) {
    SCRATCH_EULER.set(0, rotY, 0, 'XYZ');
    SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
  } else {
    SCRATCH_QUAT.identity();
  }
  SCRATCH_SCALE.set(sx, sy, sz);
  SCRATCH_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
  SCRATCH_MAT4.toArray(out, idx * 16);
}

function MatrixBatch({
  matrices,
  count,
  geometry,
  material,
  castShadow,
}: {
  matrices: Float32Array;
  count: number;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || count === 0) return;
    for (let i = 0; i < count; i += 1) {
      SCRATCH_MAT4.fromArray(matrices, i * 16);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices, count]);

  if (count === 0) return null;
  return (
    <instancedMesh
      key={`batch-${count}`}
      ref={meshRef}
      args={[geometry, material, count]}
      castShadow={castShadow}
      receiveShadow={castShadow}
      raycast={NOOP_RAYCAST}
    />
  );
}

function mapRole(rawRole: string): UnifiedStationRole {
  switch (rawRole) {
    case 'safetyYellow':
    case 'barrierMesh':
    case 'ptlLightbar':
      return 'safetyYellow';
    case 'operatorFloor':
    case 'accessPathGreen':
      return 'operatorGreen';
    case 'conveyorFrame':
    case 'chargerAccent':
    case 'worktopEsd':
    case 'calibrationTarget':
      return 'conveyorBlue';
    case 'toolCabinetRed':
    case 'estopRed':
    case 'scannerLaser':
      return 'cabinetRed';
    case 'touchscreenGlow':
    case 'monitorGlow':
    case 'stretchWrap':
    case 'wrapperFilm':
      return 'screenCyan';
    case 'copperContact':
    case 'recoveryAmber':
    case 'binAmber':
      return 'copperGold';
    case 'palletWood':
    case 'corrugatedCase':
      return 'cargoTan';
    case 'toteBlue':
    case 'toteTeal':
    case 'binBlue':
      return 'toteBlue';
    case 'worktopSlate':
    case 'conveyorRoller':
    case 'scaleSteel':
    case 'gantryAluminum':
      return 'slate';
    default:
      return 'steel';
  }
}

interface SectionChunkProps {
  floorData: FloorDeploymentData;
  sectionId: SectionId;
  racks: readonly DeployedRackInstance[];
  yBase: number;
  showLoaded: boolean;
  unitBox: THREE.BufferGeometry;
  rackFrameMat: THREE.MeshStandardMaterial;
  rackAccentMat: THREE.MeshStandardMaterial;
  rackCargoMat: THREE.MeshStandardMaterial;
  shadowsEnabled: boolean;
  isMultiFloorOverview: boolean;
  lodBias: LodBias;
}

const SectionRackChunk = memo(function SectionRackChunk({
  floorData,
  racks,
  yBase,
  showLoaded,
  unitBox,
  rackFrameMat,
  rackAccentMat,
  rackCargoMat,
  shadowsEnabled,
  isMultiFloorOverview,
  lodBias,
}: SectionChunkProps) {
  const farGroupRef = useRef<THREE.Group>(null);
  const medGroupRef = useRef<THREE.Group>(null);
  const closeGroupRef = useRef<THREE.Group>(null);

  const rackProto = useMemo(
    () => buildStorageRackModel(floorData.rackFamily),
    [floorData.rackFamily],
  );

  // Compute chunk bounding sphere center for zero-alloc distance LOD checks
  const chunkCenter = useMemo(() => {
    if (racks.length === 0) return new THREE.Vector3();
    let sx = 0;
    let sz = 0;
    for (const r of racks) {
      sx += r.worldX;
      sz += r.worldZ;
    }
    return new THREE.Vector3(sx / racks.length, yBase + 4, sz / racks.length);
  }, [racks, yBase]);

  // Pack Far (1 box/rack), Medium (2 boxes/rack), and Close (uprights + shelves + cargo)
  const packed = useMemo(() => {
    const n = racks.length;
    const shelfCount = rackProto.params.shelfCount;
    const clr = rackProto.params.groundClearanceFt;
    const farFrame = new Float32Array(n * 16);
    const medFrame = new Float32Array(n * 16);
    const medCargo = new Float32Array(showLoaded ? n * 16 : 0);

    // Close LOD: 4 corner uprights + shelf beams (2 per shelf) + cargo blocks (1 per shelf)
    const closeUprights = new Float32Array(n * 4 * 16);
    const closeBeams = new Float32Array(n * shelfCount * 2 * 16);
    const closeCargo = new Float32Array(showLoaded ? n * shelfCount * 16 : 0);

    for (let i = 0; i < n; i += 1) {
      const r = racks[i];
      const rx = r.worldX;
      const rz = r.worldZ;
      const w = r.widthFt;
      const d = r.depthFt;
      const h = r.heightFt;

      // Far envelope
      writeBoxToFloat32(farFrame, i, rx, yBase + h / 2, rz, w * 0.94, h, d * 0.94);

      // Medium: open under-ride robot tunnel cleanly visible
      const bodyH = Math.max(1.2, h - clr);
      writeBoxToFloat32(
        medFrame,
        i,
        rx,
        yBase + clr + bodyH / 2,
        rz,
        w * 0.96,
        bodyH,
        d * 0.96,
      );
      if (showLoaded) {
        writeBoxToFloat32(
          medCargo,
          i,
          rx,
          yBase + clr + bodyH * 0.52,
          rz,
          w * 0.78,
          bodyH * 0.84,
          d * 0.78,
        );
      }

      // Close: 4 upright columns
      const ux = w * 0.45;
      const uz = d * 0.45;
      const postW = 0.18;
      writeBoxToFloat32(closeUprights, i * 4 + 0, rx - ux, yBase + h / 2, rz - uz, postW, h, postW);
      writeBoxToFloat32(closeUprights, i * 4 + 1, rx + ux, yBase + h / 2, rz - uz, postW, h, postW);
      writeBoxToFloat32(closeUprights, i * 4 + 2, rx - ux, yBase + h / 2, rz + uz, postW, h, postW);
      writeBoxToFloat32(closeUprights, i * 4 + 3, rx + ux, yBase + h / 2, rz + uz, postW, h, postW);

      const usableH = h - clr;
      for (let s = 0; s < shelfCount; s += 1) {
        const sy = yBase + clr + ((s + 0.1) / shelfCount) * usableH;
        const beamBase = (i * shelfCount + s) * 2;
        writeBoxToFloat32(closeBeams, beamBase, rx, sy, rz - uz, w * 0.92, 0.16, 0.14);
        writeBoxToFloat32(closeBeams, beamBase + 1, rx, sy, rz + uz, w * 0.92, 0.16, 0.14);

        if (showLoaded) {
          const ch = (usableH / shelfCount) * 0.65;
          writeBoxToFloat32(
            closeCargo,
            i * shelfCount + s,
            rx,
            sy + ch * 0.55,
            rz,
            w * 0.74,
            ch,
            d * 0.74,
          );
        }
      }
    }

    return {
      n,
      shelfCount,
      farFrame,
      medFrame,
      medCargo,
      closeUprights,
      closeBeams,
      closeCargo,
    };
  }, [racks, rackProto.params.shelfCount, rackProto.params.groundClearanceFt, yBase, showLoaded]);

  useFrame((state) => {
    const farG = farGroupRef.current;
    const medG = medGroupRef.current;
    const closeG = closeGroupRef.current;
    if (!farG || !medG || !closeG) return;

    const cam = state.camera;
    const dist = cam.position.distanceTo(chunkCenter);
    const biasMult = lodBias === 'detail' ? 1.4 : lodBias === 'aggressive' ? 0.6 : 1.0;

    let tier: 'far' | 'medium' | 'close';
    if (isMultiFloorOverview) {
      tier = 'far';
    } else if (cam instanceof THREE.OrthographicCamera) {
      const effZoom = cam.zoom * biasMult;
      tier = effZoom > 2.2 ? 'close' : effZoom > 0.95 ? 'medium' : 'far';
    } else {
      tier = dist < 135 * biasMult ? 'close' : dist < 290 * biasMult ? 'medium' : 'far';
    }

    farG.visible = tier === 'far';
    medG.visible = tier === 'medium';
    closeG.visible = tier === 'close';
  });

  if (packed.n === 0) return null;

  return (
    <group>
      <group ref={farGroupRef}>
        <MatrixBatch
          matrices={packed.farFrame}
          count={packed.n}
          geometry={unitBox}
          material={showLoaded ? rackCargoMat : rackFrameMat}
          castShadow={false}
        />
      </group>
      <group ref={medGroupRef} visible={false}>
        <MatrixBatch
          matrices={packed.medFrame}
          count={packed.n}
          geometry={unitBox}
          material={rackFrameMat}
          castShadow={shadowsEnabled}
        />
        {showLoaded && (
          <MatrixBatch
            matrices={packed.medCargo}
            count={packed.n}
            geometry={unitBox}
            material={rackCargoMat}
            castShadow={false}
          />
        )}
      </group>
      <group ref={closeGroupRef} visible={false}>
        <MatrixBatch
          matrices={packed.closeUprights}
          count={packed.n * 4}
          geometry={unitBox}
          material={rackFrameMat}
          castShadow={shadowsEnabled}
        />
        <MatrixBatch
          matrices={packed.closeBeams}
          count={packed.n * packed.shelfCount * 2}
          geometry={unitBox}
          material={rackAccentMat}
          castShadow={false}
        />
        {showLoaded && (
          <MatrixBatch
            matrices={packed.closeCargo}
            count={packed.n * packed.shelfCount}
            geometry={unitBox}
            material={rackCargoMat}
            castShadow={shadowsEnabled}
          />
        )}
      </group>
    </group>
  );
});

const FloorDeployedEquipment = memo(function FloorDeployedEquipment({
  floorData,
  activeModuleIds,
  yBase,
  visibility,
  showLoaded,
  clippingPlanes,
  shadowsEnabled,
  isMultiFloorOverview,
  lodBias,
}: {
  floorData: FloorDeploymentData;
  activeModuleIds: ReadonlySet<string>;
  yBase: number;
  visibility: VisibilityState;
  showLoaded: boolean;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
  isMultiFloorOverview: boolean;
  lodBias: LodBias;
}) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const unitCyl = useMemo(() => getSharedUnitCylinder(), []);

  // Materials with section-cutting clipping planes enabled
  const mats = useMemo(() => {
    const isL00 = floorData.floorId === 'L00';
    const isL01 = floorData.floorId === 'L01';

    return {
      rackFrame: new THREE.MeshStandardMaterial({
        color: isL00 ? '#475569' : isL01 ? '#1e3a8a' : '#0f766e',
        metalness: 0.6,
        roughness: 0.4,
        clippingPlanes,
      }),
      rackAccent: new THREE.MeshStandardMaterial({
        color: isL00 ? '#ea580c' : isL01 ? '#2563eb' : '#14b8a6',
        metalness: 0.35,
        roughness: 0.42,
        clippingPlanes,
      }),
      rackCargo: new THREE.MeshStandardMaterial({
        color: isL00 ? '#b48a5a' : isL01 ? '#c29b6b' : '#0284c7',
        metalness: 0.1,
        roughness: 0.72,
        clippingPlanes,
      }),
      amrBody: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        metalness: 0.65,
        roughness: 0.35,
        clippingPlanes,
      }),
      amrAccent: new THREE.MeshStandardMaterial({
        color: isL00 ? '#f59e0b' : '#06b6d4',
        metalness: 0.38,
        roughness: 0.32,
        clippingPlanes,
      }),
      amrWheel: new THREE.MeshStandardMaterial({
        color: '#0f172a',
        metalness: 0.15,
        roughness: 0.85,
        clippingPlanes,
      }),
      stationRoles: {
        steel: new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4, clippingPlanes }),
        slate: new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.35, roughness: 0.55, clippingPlanes }),
        safetyYellow: new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.25, roughness: 0.42, clippingPlanes }),
        operatorGreen: new THREE.MeshStandardMaterial({ color: '#065f46', metalness: 0.08, roughness: 0.85, clippingPlanes }),
        conveyorBlue: new THREE.MeshStandardMaterial({ color: '#0369a1', metalness: 0.5, roughness: 0.36, clippingPlanes }),
        cabinetRed: new THREE.MeshStandardMaterial({ color: '#dc2626', metalness: 0.35, roughness: 0.38, clippingPlanes }),
        screenCyan: new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.55, clippingPlanes }),
        copperGold: new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.75, roughness: 0.28, clippingPlanes }),
        cargoTan: new THREE.MeshStandardMaterial({ color: '#c29b6b', metalness: 0.08, roughness: 0.8, clippingPlanes }),
        toteBlue: new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.2, roughness: 0.48, clippingPlanes }),
      } as Record<UnifiedStationRole, THREE.MeshStandardMaterial>,
    };
  }, [floorData.floorId, clippingPlanes]);

  useEffect(() => {
    return () => {
      mats.rackFrame.dispose();
      mats.rackAccent.dispose();
      mats.rackCargo.dispose();
      mats.amrBody.dispose();
      mats.amrAccent.dispose();
      mats.amrWheel.dispose();
      Object.values(mats.stationRoles).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Partition racks into active A..E section spatial chunks
  const racksBySection = useMemo(() => {
    const map: Record<SectionId, DeployedRackInstance[]> = {
      A: [],
      B: [],
      C: [],
      D: [],
      E: [],
    };
    if (!visibility.deployedRacks) return map;
    for (const r of floorData.racks) {
      if (activeModuleIds.has(r.moduleId)) {
        map[r.sectionId].push(r);
      }
    }
    return map;
  }, [floorData.racks, activeModuleIds, visibility.deployedRacks]);

  // Batch active AMRs into GPU InstancedMesh Float32Arrays
  const packedRobots = useMemo(() => {
    if (!visibility.deployedRobots) {
      return { n: 0, body: new Float32Array(0), accent: new Float32Array(0), wheels: new Float32Array(0) };
    }
    const visibleRobots: DeployedRobotInstance[] = floorData.robots.filter((rb) =>
      activeModuleIds.has(rb.moduleId),
    );
    const n = visibleRobots.length;
    if (n === 0) {
      return { n: 0, body: new Float32Array(0), accent: new Float32Array(0), wheels: new Float32Array(0) };
    }

    const amrProto = buildAmrRobotModel(floorData.amrKey);
    const w = amrProto.params.widthFt;
    const d = amrProto.params.depthFt;
    const h = amrProto.params.heightFt;
    const clr = amrProto.params.groundClearanceFt;
    const wheelR = amrProto.geometry.driveWheelRadiusFt;
    const halfTrack = amrProto.geometry.driveAxleHalfTrackFt;

    const body = new Float32Array(n * 16);
    const accent = new Float32Array(n * 16);
    const wheels = new Float32Array(n * 2 * 16);

    for (let i = 0; i < n; i += 1) {
      const rb = visibleRobots[i];
      writeBoxToFloat32(body, i, rb.worldX, yBase + clr + (h - clr) * 0.46, rb.worldZ, w * 0.94, h - clr - 0.1, d * 0.94, rb.rotY);
      writeBoxToFloat32(accent, i, rb.worldX, yBase + h - 0.08, rb.worldZ, w * 0.78, 0.16, d * 0.82, rb.rotY);

      const cosR = Math.cos(rb.rotY);
      const sinR = Math.sin(rb.rotY);
      const lxX = -halfTrack * cosR;
      const lxZ = halfTrack * sinR;
      writeBoxToFloat32(wheels, i * 2, rb.worldX + lxX, yBase + wheelR, rb.worldZ + lxZ, 0.22, wheelR * 2, wheelR * 2, rb.rotY);
      writeBoxToFloat32(wheels, i * 2 + 1, rb.worldX - lxX, yBase + wheelR, rb.worldZ - lxZ, 0.22, wheelR * 2, wheelR * 2, rb.rotY);
    }

    return { n, body, accent, wheels };
  }, [floorData.robots, floorData.amrKey, activeModuleIds, visibility.deployedRobots, yBase]);

  // Batch deployed Induction, Outbound, Charging & Maintenance Stations by material role
  const packedStations = useMemo(() => {
    const buckets: Record<
      UnifiedStationRole,
      { boxes: number[]; cyls: number[] }
    > = {
      steel: { boxes: [], cyls: [] },
      slate: { boxes: [], cyls: [] },
      safetyYellow: { boxes: [], cyls: [] },
      operatorGreen: { boxes: [], cyls: [] },
      conveyorBlue: { boxes: [], cyls: [] },
      cabinetRed: { boxes: [], cyls: [] },
      screenCyan: { boxes: [], cyls: [] },
      copperGold: { boxes: [], cyls: [] },
      cargoTan: { boxes: [], cyls: [] },
      toteBlue: { boxes: [], cyls: [] },
    };

    const visibleStations: DeployedStationPlacement[] = floorData.stations.filter((st) => {
      if (!activeModuleIds.has(st.moduleId)) return false;
      if (st.kind === 'induction' || st.kind === 'outbound') return visibility.deployedStations;
      return visibility.deployedCharging;
    });

    if (visibleStations.length === 0) return buckets;

    const primCache = new Map<
      string,
      ReadonlyArray<{
        shape: 'box' | 'cylinder';
        role: string;
        pos: readonly [number, number, number];
        scale: readonly [number, number, number];
        rot?: readonly [number, number, number];
      }>
    >();

    const getStationPrims = (st: DeployedStationPlacement) => {
      const cacheKey = `${st.kind}:${st.subKey}`;
      const existing = primCache.get(cacheKey);
      if (existing) return existing;

      let prims: ReadonlyArray<{
        shape: 'box' | 'cylinder';
        role: string;
        pos: readonly [number, number, number];
        scale: readonly [number, number, number];
        rot?: readonly [number, number, number];
      }> = [];
      if (st.kind === 'induction') {
        prims = buildInductionStationModel(st.subKey as InductionStationKey).geometry.medium;
      } else if (st.kind === 'outbound') {
        prims = buildOutboundStationModel(st.subKey as OutboundStationKey).geometry.medium;
      } else {
        prims = buildChargingMaintenanceModel(st.subKey as ChargingMaintenanceKey).geometry.medium;
      }
      primCache.set(cacheKey, prims);
      return prims;
    };

    for (const st of visibleStations) {
      const prims = getStationPrims(st);
      SCRATCH_POS.set(st.worldX, yBase, st.worldZ);
      SCRATCH_EULER.set(0, st.rotY, 0, 'XYZ');
      SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
      SCRATCH_SCALE.set(0.88, 1.0, 0.88);
      SCRATCH_PARENT_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);

      for (const p of prims) {
        SCRATCH_POS.set(p.pos[0], p.pos[1], p.pos[2]);
        if (p.rot) {
          SCRATCH_EULER.set(p.rot[0], p.rot[1], p.rot[2], 'XYZ');
          SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
        } else {
          SCRATCH_QUAT.identity();
        }
        SCRATCH_SCALE.set(p.scale[0], p.scale[1], p.scale[2]);
        SCRATCH_LOCAL_MAT4.compose(SCRATCH_POS, SCRATCH_QUAT, SCRATCH_SCALE);
        SCRATCH_MAT4.multiplyMatrices(SCRATCH_PARENT_MAT4, SCRATCH_LOCAL_MAT4);

        const role = mapRole(p.role);
        const arr = p.shape === 'cylinder' ? buckets[role].cyls : buckets[role].boxes;
        for (let k = 0; k < 16; k += 1) {
          arr.push(SCRATCH_MAT4.elements[k]);
        }
      }
    }

    return buckets;
  }, [floorData.stations, activeModuleIds, visibility.deployedStations, visibility.deployedCharging, yBase]);

  return (
    <group name={`deployed-equipment-${floorData.floorId}`}>
      {/* Spatially Chunked Racks per Section A..E */}
      {visibility.deployedRacks &&
        SECTION_IDS.map((secId) => (
          <SectionRackChunk
            key={`${floorData.floorId}-sec-${secId}`}
            floorData={floorData}
            sectionId={secId}
            racks={racksBySection[secId]}
            yBase={yBase}
            showLoaded={showLoaded}
            unitBox={unitBox}
            rackFrameMat={mats.rackFrame}
            rackAccentMat={mats.rackAccent}
            rackCargoMat={mats.rackCargo}
            shadowsEnabled={shadowsEnabled}
            isMultiFloorOverview={isMultiFloorOverview}
            lodBias={lodBias}
          />
        ))}

      {/* Autonomous Mobile Robots */}
      {visibility.deployedRobots && packedRobots.n > 0 && (
        <group>
          <MatrixBatch
            matrices={packedRobots.body}
            count={packedRobots.n}
            geometry={unitBox}
            material={mats.amrBody}
            castShadow={shadowsEnabled}
          />
          <MatrixBatch
            matrices={packedRobots.accent}
            count={packedRobots.n}
            geometry={unitBox}
            material={mats.amrAccent}
            castShadow={false}
          />
          <MatrixBatch
            matrices={packedRobots.wheels}
            count={packedRobots.n * 2}
            geometry={unitBox}
            material={mats.amrWheel}
            castShadow={false}
          />
        </group>
      )}

      {/* Induction, Outbound, Charging & Maintenance Stations */}
      {(visibility.deployedStations || visibility.deployedCharging) &&
        UNIFIED_ROLES.map((role) => {
          const b = packedStations[role];
          const mat = mats.stationRoles[role];
          const boxCount = b.boxes.length / 16;
          const cylCount = b.cyls.length / 16;
          return (
            <group key={role}>
              {boxCount > 0 && (
                <MatrixBatch
                  matrices={new Float32Array(b.boxes)}
                  count={boxCount}
                  geometry={unitBox}
                  material={mat}
                  castShadow={shadowsEnabled}
                />
              )}
              {cylCount > 0 && (
                <MatrixBatch
                  matrices={new Float32Array(b.cyls)}
                  count={cylCount}
                  geometry={unitCyl}
                  material={mat}
                  castShadow={shadowsEnabled}
                />
              )}
            </group>
          );
        })}
    </group>
  );
});

export const FacilityEquipmentLayer = memo(function FacilityEquipmentLayer({
  deployment,
  activeFloorIds,
  activeModuleIds,
  floorOffsets,
  visibility,
  clippingPlanes,
  shadowsEnabled,
  isMultiFloorOverview,
  lodBias,
}: FacilityEquipmentLayerProps) {
  if (
    !visibility.deployedRacks &&
    !visibility.deployedRobots &&
    !visibility.deployedStations &&
    !visibility.deployedCharging
  ) {
    return null;
  }

  return (
    <group name="trident-deployed-equipment-root">
      {activeFloorIds.map((floorId) => {
        const floorData = deployment.floors[floorId];
        const yBase = floorData.elevationFt + (floorOffsets[floorId] ?? 0);
        return (
          <FloorDeployedEquipment
            key={`eq-floor-${floorId}`}
            floorData={floorData}
            activeModuleIds={activeModuleIds}
            yBase={yBase}
            visibility={visibility}
            showLoaded={deployment.config.showLoadedRacks}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={shadowsEnabled}
            isMultiFloorOverview={isMultiFloorOverview}
            lodBias={lodBias}
          />
        );
      })}
    </group>
  );
});
