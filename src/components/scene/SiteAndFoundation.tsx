import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { AutomationModuleData } from '../../model/automationField';
import type { StructuralModelData } from '../../model/structuralModel';
import {
  getSharedConcreteTexture,
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId } from '../../types/viewport';

interface SiteAndFoundationProps {
  model: StructuralModelData;
  activeFloorIds: readonly FloorLevelId[];
  activeModules: readonly AutomationModuleData[];
  isEntireFloor: boolean;
  clippingPlanes: THREE.Plane[];
  showGroundSlab: boolean;
  slabOpacity: number;
  shadowsEnabled: boolean;
}

export const SiteAndFoundation = memo(function SiteAndFoundation({
  model,
  activeFloorIds,
  activeModules,
  isEntireFloor,
  clippingPlanes,
  showGroundSlab,
  slabOpacity,
  shadowsEnabled,
}: SiteAndFoundationProps) {
  const { building, foundation } = model.config;
  const { datumFt, bottomOfSlabFt } = model.elevations;

  const lengthFt = building.lengthFt;
  const widthFt = building.widthFt;
  const halfLength = lengthFt / 2;
  const halfWidth = widthFt / 2;

  const overhang = foundation.foundationOverhangFt;
  const foundationLength = lengthFt + overhang * 2;
  const foundationWidth = widthFt + overhang * 2;
  const halfFoundL = foundationLength / 2;
  const halfFoundW = foundationWidth / 2;

  const siteLength = lengthFt + foundation.sitePlanePaddingFt * 2;
  const siteWidth = widthFt + foundation.sitePlanePaddingFt * 2;
  const halfSiteL = siteLength / 2;
  const halfSiteW = siteWidth / 2;

  const unitBoxGeometry = useMemo(() => getSharedUnitBox(), []);
  const concreteTexture = useMemo(() => getSharedConcreteTexture(), []);

  const siteGeometry = useMemo(() => {
    const outer = new THREE.Shape();
    outer.moveTo(-halfSiteL, -halfSiteW);
    outer.lineTo(halfSiteL, -halfSiteW);
    outer.lineTo(halfSiteL, halfSiteW);
    outer.lineTo(-halfSiteL, halfSiteW);
    outer.closePath();

    const cutout = new THREE.Path();
    cutout.moveTo(-halfFoundL, -halfFoundW);
    cutout.lineTo(-halfFoundL, halfFoundW);
    cutout.lineTo(halfFoundL, halfFoundW);
    cutout.lineTo(halfFoundL, -halfFoundW);
    cutout.closePath();
    outer.holes.push(cutout);

    return new THREE.ShapeGeometry(outer);
  }, [halfSiteL, halfSiteW, halfFoundL, halfFoundW]);

  const slabEdgesGeometry = useMemo(() => {
    const box = new THREE.BoxGeometry(lengthFt, foundation.slabThicknessFt, widthFt);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [lengthFt, foundation.slabThicknessFt, widthFt]);

  const foundationEdgesGeometry = useMemo(() => {
    const box = new THREE.BoxGeometry(
      foundationLength,
      foundation.foundationDepthFt,
      foundationWidth,
    );
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [foundationLength, foundation.foundationDepthFt, foundationWidth]);

  const footprintLoopGeometry = useMemo(() => {
    const y = datumFt + 0.04;
    const pts = [
      new THREE.Vector3(-halfLength, y, -halfWidth),
      new THREE.Vector3(halfLength, y, -halfWidth),
      new THREE.Vector3(halfLength, y, halfWidth),
      new THREE.Vector3(-halfLength, y, halfWidth),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [datumFt, halfLength, halfWidth]);

  const datumLineObject = useMemo(() => {
    const pad = 16;
    const x = halfFoundL + pad;
    const z = halfFoundW + pad;
    const y = datumFt + 0.02;
    const pts = [
      new THREE.Vector3(-x, y, -z),
      new THREE.Vector3(x, y, -z),
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(-x, y, z),
      new THREE.Vector3(-x, y, -z),
    ];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({
      color: '#0284c7',
      dashSize: 12,
      gapSize: 6,
    });
    const line = new THREE.Line(geom, mat);
    line.computeLineDistances();
    line.raycast = NOOP_RAYCAST;
    return line;
  }, [datumFt, halfFoundL, halfFoundW]);

  const siteBorderGeometry = useMemo(() => {
    const y = bottomOfSlabFt + 0.02;
    const pts = [
      new THREE.Vector3(-halfSiteL, y, -halfSiteW),
      new THREE.Vector3(halfSiteL, y, -halfSiteW),
      new THREE.Vector3(halfSiteL, y, halfSiteW),
      new THREE.Vector3(-halfSiteL, y, halfSiteW),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [bottomOfSlabFt, halfSiteL, halfSiteW]);

  const isTransparent = slabOpacity < 0.99;

  const foundationMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#b3bcc7',
        roughness: 0.9,
        metalness: 0.02,
        clippingPlanes,
        clipShadows: true,
        side: THREE.DoubleSide,
      }),
    [clippingPlanes],
  );

  const groundSlabMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concreteTexture,
        color: '#d7dde5',
        roughness: 0.74,
        metalness: 0.03,
        transparent: isTransparent,
        opacity: slabOpacity,
        depthWrite: !isTransparent,
        clippingPlanes,
        clipShadows: true,
        side: THREE.DoubleSide,
      }),
    [concreteTexture, isTransparent, slabOpacity, clippingPlanes],
  );

  useEffect(() => {
    return () => {
      siteGeometry.dispose();
      slabEdgesGeometry.dispose();
      foundationEdgesGeometry.dispose();
      footprintLoopGeometry.dispose();
      siteBorderGeometry.dispose();
      datumLineObject.geometry.dispose();
      (datumLineObject.material as THREE.Material).dispose();
    };
  }, [
    siteGeometry,
    slabEdgesGeometry,
    foundationEdgesGeometry,
    footprintLoopGeometry,
    siteBorderGeometry,
    datumLineObject,
  ]);

  useEffect(() => {
    return () => {
      foundationMaterial.dispose();
      groundSlabMaterial.dispose();
    };
  }, [foundationMaterial, groundSlabMaterial]);

  const foundationPatchesRef = useRef<THREE.InstancedMesh>(null);
  const slabPatchesRef = useRef<THREE.InstancedMesh>(null);

  const slabCenterY = datumFt - foundation.slabThicknessFt / 2;
  const foundationCenterY = bottomOfSlabFt - foundation.foundationDepthFt / 2;
  const isL00Visible = activeFloorIds.includes('L00');

  useLayoutEffect(() => {
    if (!isL00Visible || isEntireFloor || activeModules.length === 0) return;

    const dummy = new THREE.Object3D();
    const foundMesh = foundationPatchesRef.current;
    if (foundMesh) {
      for (let i = 0; i < activeModules.length; i++) {
        const mod = activeModules[i];
        dummy.position.set(mod.centerX, foundationCenterY, mod.centerZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(mod.spanXFt, foundation.foundationDepthFt, mod.spanZFt);
        dummy.updateMatrix();
        foundMesh.setMatrixAt(i, dummy.matrix);
      }
      foundMesh.instanceMatrix.needsUpdate = true;
      foundMesh.computeBoundingSphere();
    }

    const slabMesh = slabPatchesRef.current;
    if (slabMesh && showGroundSlab) {
      for (let i = 0; i < activeModules.length; i++) {
        const mod = activeModules[i];
        dummy.position.set(mod.centerX, slabCenterY, mod.centerZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(mod.spanXFt, foundation.slabThicknessFt, mod.spanZFt);
        dummy.updateMatrix();
        slabMesh.setMatrixAt(i, dummy.matrix);
      }
      slabMesh.instanceMatrix.needsUpdate = true;
      slabMesh.computeBoundingSphere();
    }
  }, [
    isL00Visible,
    isEntireFloor,
    activeModules,
    foundationCenterY,
    slabCenterY,
    foundation.foundationDepthFt,
    foundation.slabThicknessFt,
    showGroundSlab,
  ]);

  if (!isL00Visible) {
    return null;
  }

  return (
    <group name="site-and-foundation">
      {isEntireFloor ? (
        <>
          <mesh
            geometry={siteGeometry}
            position={[0, bottomOfSlabFt, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow={shadowsEnabled}
            raycast={NOOP_RAYCAST}
          >
            <meshStandardMaterial color="#e4e8ee" roughness={0.95} metalness={0.0} />
          </mesh>

          <lineLoop geometry={siteBorderGeometry} raycast={NOOP_RAYCAST}>
            <lineBasicMaterial color="#cbd5e1" />
          </lineLoop>

          <mesh
            geometry={unitBoxGeometry}
            material={foundationMaterial}
            position={[0, foundationCenterY, 0]}
            scale={[foundationLength, foundation.foundationDepthFt, foundationWidth]}
            castShadow={shadowsEnabled}
            receiveShadow={shadowsEnabled}
            raycast={NOOP_RAYCAST}
          />
          <lineSegments
            geometry={foundationEdgesGeometry}
            position={[0, foundationCenterY, 0]}
            raycast={NOOP_RAYCAST}
          >
            <lineBasicMaterial color="#64748b" />
          </lineSegments>

          {showGroundSlab && (
            <group>
              <mesh
                geometry={unitBoxGeometry}
                material={groundSlabMaterial}
                position={[0, slabCenterY, 0]}
                scale={[lengthFt, foundation.slabThicknessFt, widthFt]}
                receiveShadow={shadowsEnabled}
                raycast={NOOP_RAYCAST}
              />
              <lineSegments
                geometry={slabEdgesGeometry}
                position={[0, slabCenterY, 0]}
                raycast={NOOP_RAYCAST}
              >
                <lineBasicMaterial color="#475569" />
              </lineSegments>
            </group>
          )}

          <lineLoop geometry={footprintLoopGeometry} raycast={NOOP_RAYCAST}>
            <lineBasicMaterial color="#1e293b" />
          </lineLoop>

          <primitive object={datumLineObject} />
        </>
      ) : (
        activeModules.length > 0 && (
          <group name="l00-instanced-patches">
            <instancedMesh
              key={`l00-found-${activeModules.length}`}
              ref={foundationPatchesRef}
              args={[unitBoxGeometry, foundationMaterial, activeModules.length]}
              frustumCulled
              castShadow={shadowsEnabled}
              receiveShadow={shadowsEnabled}
              raycast={NOOP_RAYCAST}
            />
            {showGroundSlab && (
              <instancedMesh
                key={`l00-slab-${activeModules.length}`}
                ref={slabPatchesRef}
                args={[unitBoxGeometry, groundSlabMaterial, activeModules.length]}
                frustumCulled
                receiveShadow={shadowsEnabled}
                raycast={NOOP_RAYCAST}
              />
            )}
          </group>
        )
      )}
    </group>
  );
});
