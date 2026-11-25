import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { AutomationModuleData } from '../../model/automationField';
import type {
  LoadPathSegment,
  LoadPathTier,
  StructuralFrameworkData,
} from '../../model/structuralFramework';
import { NOOP_RAYCAST } from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId } from '../../types/viewport';

interface LoadPathLayerProps {
  framework: StructuralFrameworkData;
  activeFloorIds: readonly FloorLevelId[];
  activeModules: readonly AutomationModuleData[];
  isEntireFloor: boolean;
  floorOffsets: Record<FloorLevelId, number>;
  visible: boolean;
}

interface TierBatchProps {
  name: string;
  segments: readonly LoadPathSegment[];
  visible: boolean;
  shaftRadius: number;
  headRadius: number;
  headLength: number;
  shaftGeometry: THREE.CylinderGeometry;
  headGeometry: THREE.ConeGeometry;
  material: THREE.Material;
}

const UP = new THREE.Vector3(0, 1, 0);

function TierArrowBatch({
  name,
  segments,
  visible,
  shaftRadius,
  headRadius,
  headLength,
  shaftGeometry,
  headGeometry,
  material,
}: TierBatchProps) {
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const shaftMesh = shaftRef.current;
    const headMesh = headRef.current;
    if (!shaftMesh || !headMesh || !visible || segments.length === 0) return;

    const dummy = new THREE.Object3D();
    const startVec = new THREE.Vector3();
    const endVec = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const mid = new THREE.Vector3();

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      startVec.set(seg.start.x, seg.start.y, seg.start.z);
      endVec.set(seg.end.x, seg.end.y, seg.end.z);
      dir.subVectors(endVec, startVec);
      const totalLen = Math.max(0.5, dir.length());
      dir.normalize();

      quat.setFromUnitVectors(UP, dir);
      const actualHeadLen = Math.min(headLength, totalLen * 0.4);
      const shaftLen = Math.max(0.2, totalLen - actualHeadLen);

      mid.copy(startVec).addScaledVector(dir, shaftLen / 2);
      dummy.position.copy(mid);
      dummy.quaternion.copy(quat);
      dummy.scale.set(shaftRadius, shaftLen, shaftRadius);
      dummy.updateMatrix();
      shaftMesh.setMatrixAt(i, dummy.matrix);

      mid.copy(startVec).addScaledVector(dir, shaftLen + actualHeadLen / 2);
      dummy.position.copy(mid);
      dummy.quaternion.copy(quat);
      dummy.scale.set(headRadius, actualHeadLen, headRadius);
      dummy.updateMatrix();
      headMesh.setMatrixAt(i, dummy.matrix);
    }

    shaftMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    shaftMesh.computeBoundingSphere();
    headMesh.computeBoundingSphere();
  }, [segments, visible, shaftRadius, headRadius, headLength]);

  if (!visible || segments.length === 0) {
    return null;
  }

  return (
    <group name={name}>
      <instancedMesh
        key={`${name}-shafts-${segments.length}`}
        ref={shaftRef}
        args={[shaftGeometry, material, segments.length]}
        frustumCulled
        raycast={NOOP_RAYCAST}
        renderOrder={11}
      />
      <instancedMesh
        key={`${name}-heads-${segments.length}`}
        ref={headRef}
        args={[headGeometry, material, segments.length]}
        frustumCulled
        raycast={NOOP_RAYCAST}
        renderOrder={11}
      />
    </group>
  );
}

export const LoadPathLayer = memo(function LoadPathLayer({
  framework,
  activeFloorIds,
  activeModules,
  isEntireFloor,
  floorOffsets,
  visible,
}: LoadPathLayerProps) {
  const scopedByTier = useMemo(() => {
    const groups: Record<LoadPathTier, LoadPathSegment[]> = {
      secondary: [],
      primary: [],
      column: [],
      foundation: [],
    };

    const inModules = (x: number, z: number) => {
      if (isEntireFloor) return true;
      return activeModules.some(
        (m) =>
          x >= m.minWorldX - 2 &&
          x <= m.maxWorldX + 2 &&
          z >= m.minWorldZ - 2 &&
          z <= m.maxWorldZ + 2,
      );
    };

    for (const seg of framework.loadPaths) {
      const mx = (seg.start.x + seg.end.x) / 2;
      const mz = (seg.start.z + seg.end.z) / 2;
      if (!inModules(mx, mz)) continue;

      if (seg.tier === 'foundation') {
        if (!activeFloorIds.includes('L00')) continue;
        groups.foundation.push(seg);
        continue;
      }

      const isL02 = seg.id.includes('-L02-');
      const isL01 = seg.id.includes('-L01-');

      if (isL02) {
        if (!activeFloorIds.includes('L02')) continue;
        const off = floorOffsets.L02;
        groups[seg.tier].push({
          ...seg,
          start: { ...seg.start, y: seg.start.y + off },
          end: { ...seg.end, y: seg.end.y + off },
        });
      } else if (isL01) {
        if (!activeFloorIds.includes('L01')) continue;
        const off = floorOffsets.L01;
        groups[seg.tier].push({
          ...seg,
          start: { ...seg.start, y: seg.start.y + off },
          end: { ...seg.end, y: seg.end.y + off },
        });
      } else {
        groups[seg.tier].push(seg);
      }
    }

    return groups;
  }, [framework.loadPaths, activeFloorIds, activeModules, isEntireFloor, floorOffsets]);

  const shaftGeometry = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 8), []);
  const headGeometry = useMemo(() => new THREE.ConeGeometry(1, 1, 10), []);

  const materials = useMemo(() => {
    return {
      secondary: new THREE.MeshBasicMaterial({ color: '#f59e0b' }),
      primary: new THREE.MeshBasicMaterial({ color: '#ea580c' }),
      column: new THREE.MeshBasicMaterial({ color: '#dc2626' }),
      foundation: new THREE.MeshBasicMaterial({ color: '#991b1b' }),
    };
  }, []);

  useEffect(() => {
    return () => {
      shaftGeometry.dispose();
      headGeometry.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [shaftGeometry, headGeometry, materials]);

  if (!visible) {
    return null;
  }

  return (
    <group name="conceptual-load-paths">
      <TierArrowBatch
        name="load-path-secondary"
        segments={scopedByTier.secondary}
        visible={visible}
        shaftRadius={0.28}
        headRadius={0.85}
        headLength={3.2}
        shaftGeometry={shaftGeometry}
        headGeometry={headGeometry}
        material={materials.secondary}
      />
      <TierArrowBatch
        name="load-path-primary"
        segments={scopedByTier.primary}
        visible={visible}
        shaftRadius={0.42}
        headRadius={1.2}
        headLength={4.4}
        shaftGeometry={shaftGeometry}
        headGeometry={headGeometry}
        material={materials.primary}
      />
      <TierArrowBatch
        name="load-path-column"
        segments={scopedByTier.column}
        visible={visible}
        shaftRadius={0.5}
        headRadius={1.4}
        headLength={4.8}
        shaftGeometry={shaftGeometry}
        headGeometry={headGeometry}
        material={materials.column}
      />
      <TierArrowBatch
        name="load-path-foundation"
        segments={scopedByTier.foundation}
        visible={visible}
        shaftRadius={0.42}
        headRadius={1.2}
        headLength={3.0}
        shaftGeometry={shaftGeometry}
        headGeometry={headGeometry}
        material={materials.foundation}
      />
    </group>
  );
});
