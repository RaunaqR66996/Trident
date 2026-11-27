import { useEffect, useRef, type MutableRefObject } from 'react';
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type {
  FitScopeMode,
  MacroZoneSelection,
  MasterFacilityData,
} from '../../facility/masterFacilityTypes';
import type { InboundOperationsData } from '../../inbound/inboundOperationsTypes';
import type { OutboundOperationsData } from '../../outbound/outboundOperationsTypes';
import type { ReserveStorageModel } from '../../reserve/reserveStorageTypes';
import type { VerticalTransportModel } from '../../vertical/verticalTransportTypes';
import type {
  WalkCameraPose,
  WalkNavigationMode,
  WalkSavedEngineeringSnapshot,
  WalkSettingsState,
  WalkSpatialCollisionGrid,
} from '../../walk/tridentWalkTypes';
import { resolveLocationContext } from '../../walk/walkNavigationGraph';
import { resolveWalkMovement } from '../../walk/walkCollisionGrid';
import type { AutomationFieldData } from '../../model/automationField';
import type { ExplorerSelectionResult } from '../../model/explorerModel';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';
import type { FloorLevelId, ProjectionMode, ViewPreset, ViewportMouseControls } from '../../types/viewport';
import { DEFAULT_VIEWPORT_MOUSE_CONTROLS } from '../../types/viewport';

export type FocusTargetRequest =
  | { kind: 'column'; id: string; nonce: number }
  | { kind: 'node'; id: string; nonce: number }
  | { kind: 'module'; id: string; nonce: number }
  | { kind: 'member'; id: string; nonce: number }
  | { kind: 'inbound_asset'; id: string; nonce: number }
  | { kind: 'reserve_block'; id: string; nonce: number }
  | { kind: 'outbound_asset'; id: string; nonce: number }
  | { kind: 'vertical_asset'; id: string; nonce: number };

export interface WalkTargetPoseRequest {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yawRad: number;
  readonly pitchRad: number;
  readonly floorId: FloorLevelId;
  readonly activeNodeId: string | null;
  readonly fovDeg?: number;
  readonly durationSec?: number;
  readonly nonce: number;
}

interface CameraRigProps {
  model: StructuralModelData;
  masterFacility?: MasterFacilityData;
  inboundOperations?: InboundOperationsData;
  reserveStorage?: ReserveStorageModel;
  outboundOperations?: OutboundOperationsData;
  verticalTransport?: VerticalTransportModel;
  selectedMacroZone?: MacroZoneSelection;
  fitScope?: FitScopeMode;
  floorFields: readonly AutomationFieldData[];
  framework: StructuralFrameworkData;
  explorerSelection: ExplorerSelectionResult;
  floorOffsets: Record<FloorLevelId, number>;
  viewPreset: ViewPreset;
  projectionMode: ProjectionMode;
  fitCounter: number;
  focusRequest: FocusTargetRequest | null;
  equipmentSubMode?: 'racks' | 'robots' | 'induction' | 'outbound' | 'charging_maint' | 'other';
  benchmarkSweepRef?: MutableRefObject<{ active: boolean; speedRadPerSec: number }>;
  walkMode?: WalkNavigationMode;
  walkCollisionGrid?: WalkSpatialCollisionGrid;
  walkSettings?: WalkSettingsState;
  walkActiveFloorId?: FloorLevelId;
  walkTargetPose?: WalkTargetPoseRequest | null;
  walkRestoreSnapshot?: WalkSavedEngineeringSnapshot | null;
  onSaveEngineeringSnapshot?: (snapshot: WalkSavedEngineeringSnapshot) => void;
  onWalkPoseChange?: (pose: WalkCameraPose) => void;
  mouseControls?: ViewportMouseControls;
  onWalkStepBack?: () => void;
}

const TARGET_VIEWPORT_FILL = 0.75;

function computeProjectedSpanForBox(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  target: THREE.Vector3,
  camPos: THREE.Vector3,
): { spanX: number; spanY: number } {
  const forward = new THREE.Vector3().subVectors(target, camPos).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(forward, worldUp);
  if (right.lengthSq() < 1e-6) {
    right.set(1, 0, 0);
  } else {
    right.normalize();
  }
  const camUp = new THREE.Vector3().crossVectors(right, forward).normalize();

  let projMinX = Infinity;
  let projMaxX = -Infinity;
  let projMinY = Infinity;
  let projMaxY = -Infinity;

  const corner = new THREE.Vector3();
  for (const x of [minX, maxX]) {
    for (const y of [minY, maxY]) {
      for (const z of [minZ, maxZ]) {
        corner.set(x, y, z);
        const px = corner.dot(right);
        const py = corner.dot(camUp);
        if (px < projMinX) projMinX = px;
        if (px > projMaxX) projMaxX = px;
        if (py < projMinY) projMinY = py;
        if (py > projMaxY) projMaxY = py;
      }
    }
  }

  return {
    spanX: Math.max(1, projMaxX - projMinX),
    spanY: Math.max(1, projMaxY - projMinY),
  };
}

export function CameraRig({
  model,
  masterFacility,
  inboundOperations,
  reserveStorage,
  outboundOperations,
  verticalTransport,
  selectedMacroZone = 'ALL_FACILITY',
  fitScope = 'section',
  floorFields,
  framework,
  explorerSelection,
  floorOffsets,
  viewPreset,
  projectionMode,
  fitCounter,
  focusRequest,
  equipmentSubMode,
  benchmarkSweepRef,
  walkMode = 'engineering',
  walkCollisionGrid,
  walkSettings,
  walkActiveFloorId = 'L00',
  walkTargetPose = null,
  walkRestoreSnapshot = null,
  onSaveEngineeringSnapshot,
  onWalkPoseChange,
  mouseControls = DEFAULT_VIEWPORT_MOUSE_CONTROLS,
  onWalkStepBack,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const orthoCamRef = useRef<THREE.OrthographicCamera>(null);
  const perspCamRef = useRef<THREE.PerspectiveCamera>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const walkLookRef = useRef<{
    yaw: number;
    pitch: number;
    fov: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
    velX: number;
    velY: number;
    velZ: number;
  }>({
    yaw: 0,
    pitch: -0.04,
    fov: walkSettings?.fovDeg ?? 65,
    dragging: false,
    lastX: 0,
    lastY: 0,
    velX: 0,
    velY: 0,
    velZ: 0,
  });

  const transitionRef = useRef<{
    active: boolean;
    elapsed: number;
    duration: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromYaw: number;
    toYaw: number;
    fromPitch: number;
    toPitch: number;
    activeNodeId: string | null;
  } | null>(null);

  const wasImmersiveRef = useRef(false);
  const activeNodeRef = useRef<string | null>(null);
  const lastEmitMsRef = useRef(0);
  const lastRestoreHandledRef = useRef<WalkSavedEngineeringSnapshot | null>(null);

  const { size, gl, invalidate } = useThree();
  const groundField = floorFields[0];
  const isImmersiveWalk = walkMode !== 'engineering';
  const activePersp =
    isImmersiveWalk ||
    projectionMode === 'perspective' ||
    viewPreset === 'perspective' ||
    viewPreset === 'walkthrough';

  // Snapshot engineering camera before entering TRIDENT Walk & restore on exit without re-fitting
  useEffect(() => {
    if (isImmersiveWalk && !wasImmersiveRef.current) {
      wasImmersiveRef.current = true;
      const controls = controlsRef.current;
      const prevCam = orthoCamRef.current && projectionMode === 'orthographic'
        ? orthoCamRef.current
        : perspCamRef.current;
      if (prevCam) {
        onSaveEngineeringSnapshot?.({
          viewPreset,
          projectionMode,
          camPos: [prevCam.position.x, prevCam.position.y, prevCam.position.z],
          camTarget: controls
            ? [controls.target.x, controls.target.y, controls.target.z]
            : [0, 0, 0],
          camZoom: prevCam instanceof THREE.OrthographicCamera ? prevCam.zoom : 1,
          camFov: prevCam instanceof THREE.PerspectiveCamera ? prevCam.fov : 36,
        });
      }
      return;
    }

    if (!isImmersiveWalk && wasImmersiveRef.current) {
      wasImmersiveRef.current = false;
      transitionRef.current = null;
      if (walkRestoreSnapshot && walkRestoreSnapshot !== lastRestoreHandledRef.current) {
        lastRestoreHandledRef.current = walkRestoreSnapshot;
        const controls = controlsRef.current;
        const targetCam =
          walkRestoreSnapshot.projectionMode === 'perspective'
            ? perspCamRef.current
            : orthoCamRef.current;
        if (targetCam) {
          targetCam.position.set(...walkRestoreSnapshot.camPos);
          targetCam.up.set(0, 1, 0);
          if (targetCam instanceof THREE.OrthographicCamera) {
            targetCam.zoom = walkRestoreSnapshot.camZoom;
          } else if (targetCam instanceof THREE.PerspectiveCamera) {
            targetCam.fov = walkRestoreSnapshot.camFov;
          }
          targetCam.updateProjectionMatrix();
          if (controls) {
            controls.target.set(...walkRestoreSnapshot.camTarget);
            controls.update();
          }
          invalidate();
        }
      }
    }
  }, [
    isImmersiveWalk,
    viewPreset,
    projectionMode,
    walkRestoreSnapshot,
    onSaveEngineeringSnapshot,
    invalidate,
  ]);

  // Smoothly animate or snap immersive TRIDENT Walk camera when walkTargetPose changes
  useEffect(() => {
    if (!isImmersiveWalk || !walkTargetPose) return;
    const cam = perspCamRef.current;
    if (!cam) return;

    const targetFov = walkTargetPose.fovDeg ?? walkSettings?.fovDeg ?? walkLookRef.current.fov;
    walkLookRef.current.fov = targetFov;
    cam.fov = targetFov;
    cam.updateProjectionMatrix();

    const dest = new THREE.Vector3(walkTargetPose.x, walkTargetPose.y, walkTargetPose.z);
    const dur = walkTargetPose.durationSec ?? 0.45;
    activeNodeRef.current = walkTargetPose.activeNodeId;

    if (dur <= 0 || cam.position.distanceTo(dest) > 900) {
      cam.position.copy(dest);
      walkLookRef.current.yaw = walkTargetPose.yawRad;
      walkLookRef.current.pitch = walkTargetPose.pitchRad;
      cam.rotation.order = 'YXZ';
      cam.rotation.set(walkTargetPose.pitchRad, walkTargetPose.yawRad, 0);
      transitionRef.current = null;
      invalidate();
      return;
    }

    transitionRef.current = {
      active: true,
      elapsed: 0,
      duration: dur,
      fromPos: cam.position.clone(),
      toPos: dest,
      fromYaw: walkLookRef.current.yaw,
      toYaw: walkTargetPose.yawRad,
      fromPitch: walkLookRef.current.pitch,
      toPitch: walkTargetPose.pitchRad,
      activeNodeId: walkTargetPose.activeNodeId,
    };
    invalidate();
  }, [isImmersiveWalk, walkTargetPose, walkSettings?.fovDeg, invalidate]);

  // Keep FOV responsive to live settings slider
  useEffect(() => {
    if (!isImmersiveWalk || !walkSettings) return;
    const cam = perspCamRef.current;
    if (!cam) return;
    walkLookRef.current.fov = walkSettings.fovDeg;
    cam.fov = walkSettings.fovDeg;
    cam.updateProjectionMatrix();
    invalidate();
  }, [isImmersiveWalk, walkSettings?.fovDeg, invalidate]);

  // Standard Orbit / Orthographic / Perspective framing around explorerSelection.bounds
  useEffect(() => {
    if (isImmersiveWalk) return;
    const controls = controlsRef.current;
    const cam = activePersp ? perspCamRef.current : orthoCamRef.current;
    if (!cam) return;

    if (viewPreset === 'equipment') {
      const isWideStation =
        equipmentSubMode === 'induction' ||
        equipmentSubMode === 'outbound' ||
        equipmentSubMode === 'charging_maint';
      const target = isWideStation
        ? new THREE.Vector3(0, 2.5, -1.5)
        : new THREE.Vector3(0, 3.4, 0);
      const isoDir = isWideStation
        ? new THREE.Vector3(0.68, 0.56, 0.9).normalize()
        : new THREE.Vector3(0.76, 0.42, 0.92).normalize();
      const pos = target.clone().addScaledVector(isoDir, isWideStation ? 56 : 22);

      const { spanX, spanY } = isWideStation
        ? computeProjectedSpanForBox(-24, 24, 0, 12, -14, 12, target, pos)
        : computeProjectedSpanForBox(-5.5, 5.5, 0, 10, -5.5, 5.5, target, pos);
      cam.position.copy(pos);
      cam.up.set(0, 1, 0);
      cam.lookAt(target);

      if (!activePersp && cam instanceof THREE.OrthographicCamera) {
        const zoomX = (size.width * 0.72) / spanX;
        const zoomY = (size.height * 0.72) / spanY;
        cam.zoom = Math.max(8, Math.min(48, Math.min(zoomX, zoomY)));
        cam.updateProjectionMatrix();
      } else if (cam instanceof THREE.PerspectiveCamera) {
        cam.fov = 38;
        const fovRad = THREE.MathUtils.degToRad(cam.fov);
        const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
        const distForHeight = spanY / (2 * 0.72 * Math.tan(fovRad / 2));
        const distForWidth = spanX / (2 * 0.72 * aspect * Math.tan(fovRad / 2));
        cam.position.copy(target).addScaledVector(isoDir, Math.max(distForHeight, distForWidth));
        cam.updateProjectionMatrix();
      }

      if (controls) {
        controls.target.copy(target);
        controls.update();
      }
      invalidate();
      return;
    }

    if (viewPreset === 'exploded') {
      const target = new THREE.Vector3(12, 26, 0);
      const isoDir = new THREE.Vector3(0.74, 0.36, 0.92).normalize();
      const pos = target.clone().addScaledVector(isoDir, 150);

      const { spanX, spanY } = computeProjectedSpanForBox(-26, 54, -4, 62, -24, 24, target, pos);
      cam.position.copy(pos);
      cam.up.set(0, 1, 0);
      cam.lookAt(target);

      if (!activePersp && cam instanceof THREE.OrthographicCamera) {
        const zoomX = (size.width * 0.78) / spanX;
        const zoomY = (size.height * 0.78) / spanY;
        cam.zoom = Math.max(0.4, Math.min(zoomX, zoomY));
        cam.updateProjectionMatrix();
      } else if (cam instanceof THREE.PerspectiveCamera) {
        cam.fov = 36;
        const fovRad = THREE.MathUtils.degToRad(cam.fov);
        const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
        const distForHeight = spanY / (2 * 0.78 * Math.tan(fovRad / 2));
        const distForWidth = spanX / (2 * 0.78 * aspect * Math.tan(fovRad / 2));
        cam.position.copy(target).addScaledVector(isoDir, Math.max(distForHeight, distForWidth));
        cam.updateProjectionMatrix();
      }

      if (controls) {
        controls.target.copy(target);
        controls.update();
      }
      invalidate();
      return;
    }

    const frameBounds =
      masterFacility && fitScope === 'facility'
        ? selectedMacroZone !== 'ALL_FACILITY'
          ? masterFacility.zoneById[selectedMacroZone].worldBounds
          : masterFacility.bounds
        : explorerSelection.bounds;

    const { minX, maxX, minY, maxY, minZ, maxZ } = frameBounds;
    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;
    const midY = (minY + maxY) / 2;

    if (viewPreset === 'walkthrough' && cam instanceof THREE.PerspectiveCamera) {
      const primaryFloor = explorerSelection.activeFloorIds[0] ?? 'L00';
      const baseFfl =
        primaryFloor === 'L01'
          ? framework.firstFloorFflFt + floorOffsets.L01
          : primaryFloor === 'L02'
            ? framework.secondFloorFflFt + floorOffsets.L02
            : model.elevations.datumFt;
      const startZ = Math.min(maxZ - 12, centerZ + (maxZ - minZ) * 0.35);
      cam.fov = 62;
      cam.position.set(centerX, baseFfl + 6.5, startZ);
      walkLookRef.current.yaw = 0;
      walkLookRef.current.pitch = -0.04;
      cam.rotation.order = 'YXZ';
      cam.rotation.set(-0.04, 0, 0);
      cam.updateProjectionMatrix();
      invalidate();
      return;
    }

    const spanXBox = Math.max(40, maxX - minX);
    const spanZBox = Math.max(40, maxZ - minZ);
    const maxSpan = Math.max(spanXBox, spanZBox, maxY - minY);
    const dist = Math.max(260, maxSpan * 1.45);

    let pos: THREE.Vector3;
    let target: THREE.Vector3;

    if (viewPreset === 'top') {
      pos = new THREE.Vector3(centerX, dist + maxY, centerZ + 0.01);
      target = new THREE.Vector3(centerX, midY, centerZ);
    } else if (viewPreset === 'front') {
      pos = new THREE.Vector3(centerX, midY, centerZ + dist);
      target = new THREE.Vector3(centerX, midY, centerZ);
    } else if (viewPreset === 'side') {
      pos = new THREE.Vector3(centerX - dist, midY, centerZ);
      target = new THREE.Vector3(centerX, midY, centerZ);
    } else {
      const isoDir = new THREE.Vector3(0.78, 0.46, 0.92).normalize();
      target = new THREE.Vector3(centerX, midY, centerZ);
      pos = target.clone().addScaledVector(isoDir, dist);
    }

    const { spanX, spanY } = computeProjectedSpanForBox(
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      target,
      pos,
    );

    cam.position.copy(pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(target);

    if (!activePersp && cam instanceof THREE.OrthographicCamera) {
      const zoomX = (size.width * TARGET_VIEWPORT_FILL) / spanX;
      const zoomY = (size.height * TARGET_VIEWPORT_FILL) / spanY;
      cam.zoom = Math.max(0.18, Math.min(zoomX, zoomY));
      cam.updateProjectionMatrix();
    } else if (cam instanceof THREE.PerspectiveCamera) {
      cam.fov = 36;
      const fovRad = THREE.MathUtils.degToRad(cam.fov);
      const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
      const distForHeight = spanY / (2 * TARGET_VIEWPORT_FILL * Math.tan(fovRad / 2));
      const distForWidth = spanX / (2 * TARGET_VIEWPORT_FILL * aspect * Math.tan(fovRad / 2));
      const neededDist = Math.max(distForHeight, distForWidth);
      const dir = new THREE.Vector3().subVectors(pos, target).normalize();
      cam.position.copy(target).addScaledVector(dir, neededDist);
      cam.updateProjectionMatrix();
    }

    if (controls) {
      controls.target.copy(target);
      controls.update();
    }
    invalidate();
  }, [
    viewPreset,
    equipmentSubMode,
    activePersp,
    fitCounter,
    explorerSelection,
    masterFacility,
    selectedMacroZone,
    fitScope,
    floorOffsets,
    framework.firstFloorFflFt,
    framework.secondFloorFflFt,
    model.elevations.datumFt,
    size.width,
    size.height,
    invalidate,
  ]);

  // First-person / Street View / Fly input listeners wired with demand invalidation
  useEffect(() => {
    if (viewPreset !== 'walkthrough' && !isImmersiveWalk) {
      keysRef.current.clear();
      return;
    }

    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      keysRef.current.add(e.key.toLowerCase());
      invalidate();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0) {
        if (!isImmersiveWalk || mouseControls.walkLeft === 'drag_look') {
          walkLookRef.current.dragging = true;
          walkLookRef.current.lastX = e.clientX;
          walkLookRef.current.lastY = e.clientY;
          invalidate();
        }
      } else if (e.button === 2) {
        if (!isImmersiveWalk || mouseControls.walkRight === 'drag_look') {
          walkLookRef.current.dragging = true;
          walkLookRef.current.lastX = e.clientX;
          walkLookRef.current.lastY = e.clientY;
          invalidate();
        } else if (isImmersiveWalk && mouseControls.walkRight === 'step_back') {
          walkLookRef.current.lastX = e.clientX;
          walkLookRef.current.lastY = e.clientY;
        }
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!walkLookRef.current.dragging) return;
      const dx = e.clientX - walkLookRef.current.lastX;
      const dy = e.clientY - walkLookRef.current.lastY;
      walkLookRef.current.lastX = e.clientX;
      walkLookRef.current.lastY = e.clientY;
      walkLookRef.current.yaw -= dx * 0.0038;
      walkLookRef.current.pitch = THREE.MathUtils.clamp(
        walkLookRef.current.pitch - dy * 0.0032,
        -1.42,
        1.42,
      );
      invalidate();
    };
    const onPointerUp = (e: PointerEvent) => {
      walkLookRef.current.dragging = false;
      if (
        isImmersiveWalk &&
        e.button === 2 &&
        mouseControls.walkRight === 'step_back' &&
        Math.hypot(e.clientX - walkLookRef.current.lastX, e.clientY - walkLookRef.current.lastY) <= 5
      ) {
        onWalkStepBack?.();
      }
    };
    const onWheel = (e: WheelEvent) => {
      const cam = perspCamRef.current;
      if (!cam) return;
      if (isImmersiveWalk) {
        walkLookRef.current.fov = THREE.MathUtils.clamp(
          walkLookRef.current.fov + Math.sign(e.deltaY) * 3.5,
          30,
          95,
        );
        cam.fov = walkLookRef.current.fov;
        cam.updateProjectionMatrix();
      } else {
        const fwd = new THREE.Vector3(0, 0, -1).applyEuler(cam.rotation);
        cam.position.addScaledVector(fwd, -Math.sign(e.deltaY) * 8);
      }
      invalidate();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [
    viewPreset,
    isImmersiveWalk,
    mouseControls.walkLeft,
    mouseControls.walkRight,
    onWalkStepBack,
    gl,
    invalidate,
  ]);

  useFrame((_, delta) => {
    if (benchmarkSweepRef?.current.active && !isImmersiveWalk) {
      const controls = controlsRef.current;
      const cam = activePersp ? perspCamRef.current : orthoCamRef.current;
      if (cam && controls) {
        const angle = benchmarkSweepRef.current.speedRadPerSec * Math.min(delta, 0.05);
        const offset = cam.position.clone().sub(controls.target);
        offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
        cam.position.copy(controls.target).add(offset);
        cam.lookAt(controls.target);
        controls.update();
        invalidate();
      }
    }

    if (viewPreset !== 'walkthrough' && !isImmersiveWalk) return;
    const cam = perspCamRef.current;
    if (!cam) return;

    const dt = Math.min(delta, 0.08);
    let movedOrRotated = false;

    // 1. Eased Street-View / Search / Guided-Tour node transition
    const tr = transitionRef.current;
    if (tr && tr.active) {
      tr.elapsed += dt;
      const tRaw = Math.min(1, tr.elapsed / Math.max(0.05, tr.duration));
      const tEase = tRaw * tRaw * (3 - 2 * tRaw);
      cam.position.lerpVectors(tr.fromPos, tr.toPos, tEase);
      const yawDiff = Math.atan2(
        Math.sin(tr.toYaw - tr.fromYaw),
        Math.cos(tr.toYaw - tr.fromYaw),
      );
      walkLookRef.current.yaw = tr.fromYaw + yawDiff * tEase;
      walkLookRef.current.pitch = THREE.MathUtils.lerp(tr.fromPitch, tr.toPitch, tEase);
      movedOrRotated = true;
      if (tRaw >= 1) {
        tr.active = false;
        activeNodeRef.current = tr.activeNodeId;
      }
      invalidate();
    }

    cam.rotation.order = 'YXZ';
    cam.rotation.set(walkLookRef.current.pitch, walkLookRef.current.yaw, 0);
    cam.up.set(0, 1, 0);

    // 2. Smooth acceleration/deceleration WASD movement + spatial collision detection
    const keys = keysRef.current;
    const fwdInput =
      (keys.has('w') || keys.has('arrowup') ? 1 : 0) -
      (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    const strafeInput =
      (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
      (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const vertInput =
      walkMode === 'fly'
        ? (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0)
        : 0;

    const targetSpeed =
      walkMode === 'robot_pov'
        ? keys.has('shift') ? 22 : 12
        : walkMode === 'fly'
          ? keys.has('shift') ? 120 : 52
          : keys.has('shift') ? 46 : 20;

    const forward = new THREE.Vector3(
      -Math.sin(walkLookRef.current.yaw),
      0,
      -Math.cos(walkLookRef.current.yaw),
    );
    const right = new THREE.Vector3(
      Math.cos(walkLookRef.current.yaw),
      0,
      -Math.sin(walkLookRef.current.yaw),
    );

    let wantX = forward.x * fwdInput + right.x * strafeInput;
    let wantZ = forward.z * fwdInput + right.z * strafeInput;
    const len2D = Math.hypot(wantX, wantZ);
    if (len2D > 1e-4) {
      wantX = (wantX / len2D) * targetSpeed;
      wantZ = (wantZ / len2D) * targetSpeed;
    }

    const wantY = vertInput * targetSpeed * 0.7;
    const accelAlpha = Math.min(1, dt * (len2D > 1e-4 ? 12 : 10));
    walkLookRef.current.velX = THREE.MathUtils.lerp(walkLookRef.current.velX, wantX, accelAlpha);
    walkLookRef.current.velZ = THREE.MathUtils.lerp(walkLookRef.current.velZ, wantZ, accelAlpha);
    walkLookRef.current.velY = THREE.MathUtils.lerp(walkLookRef.current.velY, wantY, accelAlpha);

    const hasVel =
      Math.abs(walkLookRef.current.velX) > 0.12 ||
      Math.abs(walkLookRef.current.velZ) > 0.12 ||
      Math.abs(walkLookRef.current.velY) > 0.12;

    if (hasVel) {
      const nextX = cam.position.x + walkLookRef.current.velX * dt;
      const nextY = cam.position.y + walkLookRef.current.velY * dt;
      const nextZ = cam.position.z + walkLookRef.current.velZ * dt;

      if (walkCollisionGrid && isImmersiveWalk) {
        const eyeHeight =
          walkMode === 'robot_pov' ? 1.65 : walkSettings?.eyeHeightFt ?? 5.5;
        const resolved = resolveWalkMovement(
          walkCollisionGrid,
          walkActiveFloorId,
          [cam.position.x, cam.position.y, cam.position.z],
          [nextX, nextY, nextZ],
          { mode: walkMode, eyeHeightFt: eyeHeight },
        );
        cam.position.set(resolved.position[0], resolved.position[1], resolved.position[2]);
      } else {
        cam.position.set(nextX, nextY, nextZ);
      }
      movedOrRotated = true;
      invalidate();
    }

    if (isImmersiveWalk && (movedOrRotated || walkLookRef.current.dragging) && onWalkPoseChange && masterFacility) {
      const now = performance.now();
      if (now - lastEmitMsRef.current >= 90) {
        lastEmitMsRef.current = now;
        const ctx = resolveLocationContext(
          cam.position.x,
          cam.position.z,
          walkActiveFloorId,
          masterFacility,
          floorFields,
        );
        onWalkPoseChange({
          x: Math.round(cam.position.x * 10) / 10,
          y: Math.round(cam.position.y * 10) / 10,
          z: Math.round(cam.position.z * 10) / 10,
          yawRad: walkLookRef.current.yaw,
          pitchRad: walkLookRef.current.pitch,
          fovDeg: walkLookRef.current.fov,
          floorId: walkActiveFloorId,
          activeNodeId: activeNodeRef.current,
          zoneId: ctx.zoneId,
          sectionId: ctx.sectionId,
          moduleId: ctx.moduleId,
          locationLabel: ctx.locationLabel,
        });
      }
    }
  });

  // Focus specific clicked/looked-up column, node, member, or module
  useEffect(() => {
    if (!focusRequest || viewPreset === 'exploded' || viewPreset === 'walkthrough') return;
    const controls = controlsRef.current;
    const cam = activePersp ? perspCamRef.current : orthoCamRef.current;
    if (!cam || !controls) return;

    let focusX = 0;
    let focusY = 0;
    let focusZ = 0;
    let targetWorldExtent = 180;

    if (focusRequest.kind === 'column') {
      const col = model.columnById.get(focusRequest.id);
      if (!col) return;
      focusX = col.worldX;
      focusY = col.centerYFt + Math.max(floorOffsets.L00, floorOffsets.L01, floorOffsets.L02) / 2;
      focusZ = col.worldZ;
      targetWorldExtent = 220;
    } else if (focusRequest.kind === 'node') {
      let node = undefined;
      let surfY = model.elevations.datumFt;
      for (const ff of floorFields) {
        const hit = ff.nodeById.get(focusRequest.id);
        if (hit) {
          node = hit;
          const off =
            ff.floorId === 'L01'
              ? floorOffsets.L01
              : ff.floorId === 'L02'
                ? floorOffsets.L02
                : 0;
          surfY = ff.surfaceElevationFt + off;
          break;
        }
      }
      if (!node) return;
      focusX = node.worldX;
      focusY = surfY + 1;
      focusZ = node.worldZ;
      targetWorldExtent = 48;
    } else if (focusRequest.kind === 'member') {
      const m = framework.memberById.get(focusRequest.id);
      if (!m) return;
      const off = m.floorId === 'L01' ? floorOffsets.L01 : m.floorId === 'L02' ? floorOffsets.L02 : 0;
      focusX = m.centerPos.x;
      focusY = m.centerPos.y + off;
      focusZ = m.centerPos.z;
      targetWorldExtent = Math.max(110, m.clearSpanFt * 1.4);
    } else if (focusRequest.kind === 'inbound_asset') {
      const asset = inboundOperations?.assetById.get(focusRequest.id);
      if (!asset) return;
      focusX = asset.centerWorld[0];
      focusY = asset.centerWorld[1];
      focusZ = asset.centerWorld[2];
      targetWorldExtent = Math.max(asset.envelopeFt.lengthX, asset.envelopeFt.depthZ, 45) * 1.8;
    } else if (focusRequest.kind === 'reserve_block') {
      const block = reserveStorage?.blockById[focusRequest.id];
      if (!block) return;
      focusX = block.centerWorld[0];
      focusY = block.centerWorld[1];
      focusZ = block.centerWorld[2];
      targetWorldExtent = Math.max(block.widthFt, block.lengthFt, 55) * 1.65;
    } else if (focusRequest.kind === 'outbound_asset') {
      const asset = outboundOperations?.assetById.get(focusRequest.id);
      if (!asset) return;
      focusX = asset.centerWorld[0];
      focusY = asset.centerWorld[1];
      focusZ = asset.centerWorld[2];
      targetWorldExtent = Math.max(asset.envelopeFt.lengthX, asset.envelopeFt.depthZ, 45) * 1.8;
    } else if (focusRequest.kind === 'vertical_asset') {
      const asset = verticalTransport?.assetById.get(focusRequest.id);
      if (!asset) return;
      focusX = asset.centerWorld[0];
      focusY = asset.centerWorld[1];
      focusZ = asset.centerWorld[2];
      const b = asset.shaftBounds;
      targetWorldExtent = Math.max(b.maxX - b.minX, b.maxZ - b.minZ, b.maxY - b.minY, 55) * 1.65;
    } else {
      const mod = groundField?.moduleById.get(focusRequest.id);
      if (!mod) return;
      focusX = mod.centerX;
      focusY = model.elevations.datumFt + 10;
      focusZ = mod.centerZ;
      targetWorldExtent = Math.max(mod.spanXFt, mod.spanZFt) * 1.35;
    }

    controls.target.set(focusX, focusY, focusZ);

    if (viewPreset === 'top') {
      cam.position.set(focusX, 900, focusZ + 0.01);
    } else if (viewPreset === 'front') {
      cam.position.set(focusX, focusY, focusZ + 450);
    } else if (viewPreset === 'side') {
      cam.position.set(focusX - 450, focusY, focusZ);
    } else {
      const offset = Math.max(65, targetWorldExtent * 1.05);
      cam.position.set(focusX + offset, focusY + offset * 0.72, focusZ + offset);
    }

    if (!activePersp && cam instanceof THREE.OrthographicCamera) {
      cam.zoom = Math.max(cam.zoom, Math.min(size.width, size.height) / targetWorldExtent);
      cam.updateProjectionMatrix();
    } else if (cam instanceof THREE.PerspectiveCamera) {
      cam.updateProjectionMatrix();
    }

    controls.update();
    invalidate();
  }, [
    focusRequest,
    model,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
    floorFields,
    groundField,
    framework,
    floorOffsets,
    activePersp,
    viewPreset,
    size.width,
    size.height,
    invalidate,
  ]);

  return (
    <>
      <OrthographicCamera
        ref={orthoCamRef}
        makeDefault={!activePersp}
        position={[980, 580, 1150]}
        near={-5000}
        far={8000}
        zoom={1.0}
      />

      <PerspectiveCamera
        ref={perspCamRef}
        makeDefault={activePersp}
        position={[980, 580, 1150]}
        fov={isImmersiveWalk ? walkSettings?.fovDeg ?? 68 : 36}
        near={isImmersiveWalk ? 0.35 : 1}
        far={isImmersiveWalk ? 6500 : 12000}
      />

      <OrbitControls
        ref={controlsRef}
        key={activePersp ? 'persp' : 'ortho'}
        makeDefault
        enabled={viewPreset !== 'walkthrough' && !isImmersiveWalk}
        mouseButtons={{
          LEFT:
            mouseControls.engineeringLeft === 'pan'
              ? THREE.MOUSE.PAN
              : THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT:
            mouseControls.engineeringRight === 'orbit_and_menu'
              ? THREE.MOUSE.ROTATE
              : mouseControls.engineeringRight === 'pan_and_menu'
                ? THREE.MOUSE.PAN
                : (null as unknown as THREE.MOUSE),
        }}
        enableDamping
        dampingFactor={0.08}
        screenSpacePanning
        minZoom={0.08}
        maxZoom={55}
        minDistance={viewPreset === 'equipment' ? 4 : 20}
        maxDistance={6500}
        maxPolarAngle={Math.PI * 0.92}
        onChange={() => invalidate()}
      />
    </>
  );
}
