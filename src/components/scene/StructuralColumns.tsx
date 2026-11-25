import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Line } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import {
  formatFeetInches,
  type ColumnInstanceData,
  type StructuralModelData,
} from '../../model/structuralModel';
import {
  getSharedContactShadowTexture,
  getSharedUnitBox,
  getSharedUnitPlane,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId } from '../../types/viewport';
import { createColumnBadgeTexture } from './textureUtils';

interface StructuralColumnsProps {
  model: StructuralModelData;
  framework: StructuralFrameworkData;
  activeColumnIds: ReadonlySet<string>;
  activeFloorIds: readonly FloorLevelId[];
  floorOffsets: Record<FloorLevelId, number>;
  visible: boolean;
  selectedColumnId: string | null;
  onSelectColumn: (columnId: string | null) => void;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
}

interface ColumnSliceInstance {
  column: ColumnInstanceData;
  centerY: number;
  heightFt: number;
}

export const StructuralColumns = memo(function StructuralColumns({
  model,
  framework,
  activeColumnIds,
  activeFloorIds,
  floorOffsets,
  visible,
  selectedColumnId,
  onSelectColumn,
  clippingPlanes,
  shadowsEnabled,
}: StructuralColumnsProps) {
  const { column } = model.config;
  const { datumFt, bottomOfFoundationFt, topOfColumnsFt } = model.elevations;

  const colMeshRef = useRef<THREE.InstancedMesh>(null);
  const plateMeshRef = useRef<THREE.InstancedMesh>(null);
  const shadowMeshRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredColumnId, setHoveredColumnId] = useState<string | null>(null);

  const visibleColumns = useMemo(
    () => model.columns.filter((c) => activeColumnIds.has(c.id)),
    [model.columns, activeColumnIds],
  );

  const isContinuousFullColumns =
    activeFloorIds.length === 3 && floorOffsets.L01 === 0 && floorOffsets.L02 === 0;

  const columnSlices = useMemo<ColumnSliceInstance[]>(() => {
    const slices: ColumnSliceInstance[] = [];
    if (isContinuousFullColumns) {
      for (const col of visibleColumns) {
        slices.push({
          column: col,
          centerY: col.centerYFt,
          heightFt: col.heightFt,
        });
      }
      return slices;
    }

    const l01Slab = framework.floorSlabs.find((s) => s.floorId === 'L01');
    const l02Slab = framework.floorSlabs.find((s) => s.floorId === 'L02');
    const l01Soffit = l01Slab?.lowestFramingSoffitFt ?? framework.firstFloorElevationFt - 6;
    const l02Soffit = l02Slab?.lowestFramingSoffitFt ?? framework.secondFloorElevationFt - 6;

    const pushFloorSlice = (baseY: number, topY: number) => {
      const h = Math.max(2, topY - baseY);
      const cy = baseY + h / 2;
      for (const col of visibleColumns) {
        slices.push({ column: col, centerY: cy, heightFt: h });
      }
    };

    if (activeFloorIds.includes('L00')) {
      pushFloorSlice(datumFt, framework.firstFloorElevationFt);
    }
    if (activeFloorIds.includes('L01')) {
      pushFloorSlice(
        l01Soffit + floorOffsets.L01,
        framework.secondFloorElevationFt + floorOffsets.L01,
      );
    }
    if (activeFloorIds.includes('L02')) {
      pushFloorSlice(l02Soffit + floorOffsets.L02, topOfColumnsFt + floorOffsets.L02);
    }
    return slices;
  }, [
    isContinuousFullColumns,
    visibleColumns,
    framework,
    activeFloorIds,
    floorOffsets,
    datumFt,
    topOfColumnsFt,
  ]);

  const showGroundPlates = activeFloorIds.includes('L00');

  const unitBoxGeometry = useMemo(() => getSharedUnitBox(), []);
  const unitPlaneGeometry = useMemo(() => getSharedUnitPlane(), []);
  const contactShadowTexture = useMemo(() => getSharedContactShadowTexture(), []);

  const columnMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3f454d',
        roughness: 0.84,
        metalness: 0.05,
        clippingPlanes,
        clipShadows: true,
        side: THREE.DoubleSide,
      }),
    [clippingPlanes],
  );

  const basePlateMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2b313a',
        roughness: 0.72,
        metalness: 0.16,
        clippingPlanes,
        clipShadows: true,
        side: THREE.DoubleSide,
      }),
    [clippingPlanes],
  );

  const contactShadowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: contactShadowTexture,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      }),
    [contactShadowTexture],
  );

  useLayoutEffect(() => {
    const mesh = colMeshRef.current;
    if (!mesh || !visible || columnSlices.length === 0) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < columnSlices.length; i++) {
      const sl = columnSlices[i];
      dummy.position.set(sl.column.worldX, sl.centerY, sl.column.worldZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sl.column.widthXFt, sl.heightFt, sl.column.depthYFt);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [columnSlices, visible]);

  useLayoutEffect(() => {
    const plateMesh = plateMeshRef.current;
    const shadowMesh = shadowMeshRef.current;
    if (!plateMesh || !shadowMesh || !visible || !showGroundPlates || visibleColumns.length === 0) {
      return;
    }

    const dummy = new THREE.Object3D();
    const plateWidthX = column.widthXFt + column.basePlateMarginFt * 2;
    const plateDepthZ = column.depthYFt + column.basePlateMarginFt * 2;
    const plateY = datumFt + column.basePlateThicknessFt / 2;
    const shadowY = datumFt + 0.018;

    for (let i = 0; i < visibleColumns.length; i++) {
      const col = visibleColumns[i];

      dummy.position.set(col.worldX, plateY, col.worldZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(plateWidthX, column.basePlateThicknessFt, plateDepthZ);
      dummy.updateMatrix();
      plateMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(col.worldX, shadowY, col.worldZ);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(col.widthXFt * 3.1, col.depthYFt * 3.1, 1);
      dummy.updateMatrix();
      shadowMesh.setMatrixAt(i, dummy.matrix);
    }

    plateMesh.instanceMatrix.needsUpdate = true;
    shadowMesh.instanceMatrix.needsUpdate = true;
    plateMesh.computeBoundingSphere();
    shadowMesh.computeBoundingSphere();
  }, [visibleColumns, visible, showGroundPlates, column, datumFt]);

  useEffect(() => {
    return () => {
      columnMaterial.dispose();
      basePlateMaterial.dispose();
      contactShadowMaterial.dispose();
    };
  }, [columnMaterial, basePlateMaterial, contactShadowMaterial]);

  useEffect(() => {
    if (!visible) {
      setHoveredColumnId(null);
      document.body.style.cursor = 'auto';
    }
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [visible]);

  const selectedColumn: ColumnInstanceData | null =
    selectedColumnId && activeColumnIds.has(selectedColumnId)
      ? model.columnById.get(selectedColumnId) ?? null
      : null;

  const hoveredColumn: ColumnInstanceData | null =
    hoveredColumnId && activeColumnIds.has(hoveredColumnId)
      ? model.columnById.get(hoveredColumnId) ?? null
      : null;

  const badgeAsset = useMemo(() => {
    if (!selectedColumn) return null;
    const dimsLabel = `${formatFeetInches(selectedColumn.widthXFt)} × ${formatFeetInches(selectedColumn.depthYFt)} × ${formatFeetInches(selectedColumn.heightFt)}`;
    return createColumnBadgeTexture(selectedColumn.id, dimsLabel);
  }, [selectedColumn]);

  useEffect(() => {
    return () => {
      badgeAsset?.texture.dispose();
    };
  }, [badgeAsset]);

  const explodedGuideLines = useMemo(() => {
    if (floorOffsets.L02 <= 0 || activeFloorIds.length < 2) return null;
    const halfL = model.config.building.lengthFt / 2;
    const halfW = model.config.building.widthFt / 2;
    const topY = topOfColumnsFt + floorOffsets.L02 + 8;
    const pts: Array<[number, number, number]> = [];
    for (const cx of [-halfL, halfL]) {
      for (const cz of [-halfW, halfW]) {
        pts.push([cx, datumFt, cz], [cx, topY, cz]);
      }
    }
    return pts;
  }, [
    floorOffsets.L02,
    activeFloorIds.length,
    model.config.building.lengthFt,
    model.config.building.widthFt,
    topOfColumnsFt,
    datumFt,
  ]);

  if (!visible || columnSlices.length === 0) {
    return null;
  }

  const maxOffset = Math.max(floorOffsets.L00, floorOffsets.L01, floorOffsets.L02);

  return (
    <group name="structural-columns">
      <instancedMesh
        key={`cols-slices-${columnSlices.length}`}
        ref={colMeshRef}
        args={[unitBoxGeometry, columnMaterial, columnSlices.length]}
        frustumCulled
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (typeof e.instanceId === 'number' && columnSlices[e.instanceId]) {
            setHoveredColumnId(columnSlices[e.instanceId].column.id);
            document.body.style.cursor = 'pointer';
          }
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHoveredColumnId(null);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          if (typeof e.instanceId === 'number' && columnSlices[e.instanceId]) {
            onSelectColumn(columnSlices[e.instanceId].column.id);
          }
        }}
      />

      {showGroundPlates && visibleColumns.length > 0 && (
        <>
          <instancedMesh
            key={`plates-${visibleColumns.length}`}
            ref={plateMeshRef}
            args={[unitBoxGeometry, basePlateMaterial, visibleColumns.length]}
            frustumCulled
            receiveShadow={shadowsEnabled}
            raycast={NOOP_RAYCAST}
          />
          <instancedMesh
            key={`shadows-${visibleColumns.length}`}
            ref={shadowMeshRef}
            args={[unitPlaneGeometry, contactShadowMaterial, visibleColumns.length]}
            frustumCulled
            raycast={NOOP_RAYCAST}
            renderOrder={1}
          />
        </>
      )}

      {explodedGuideLines && (
        <Line
          points={explodedGuideLines}
          segments
          color="#64748b"
          lineWidth={1.2}
          dashed
          dashSize={8}
          gapSize={6}
        />
      )}

      {hoveredColumn && hoveredColumn.id !== selectedColumn?.id && (
        <mesh
          position={[hoveredColumn.worldX, hoveredColumn.centerYFt, hoveredColumn.worldZ]}
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry
            args={[
              hoveredColumn.widthXFt + 0.5,
              hoveredColumn.heightFt + maxOffset,
              hoveredColumn.depthYFt + 0.5,
            ]}
          />
          <meshBasicMaterial color="#60a5fa" transparent opacity={0.32} depthWrite={false} />
        </mesh>
      )}

      {selectedColumn && (
        <group name="selected-column-highlight">
          <mesh
            position={[
              selectedColumn.worldX,
              selectedColumn.centerYFt + maxOffset / 2,
              selectedColumn.worldZ,
            ]}
            raycast={NOOP_RAYCAST}
          >
            <boxGeometry
              args={[
                selectedColumn.widthXFt + 0.9,
                selectedColumn.heightFt + maxOffset + 0.5,
                selectedColumn.depthYFt + 0.9,
              ]}
            />
            <meshBasicMaterial color="#0369a1" wireframe />
          </mesh>

          <Line
            points={[
              [selectedColumn.worldX, bottomOfFoundationFt - 4, selectedColumn.worldZ],
              [selectedColumn.worldX, topOfColumnsFt + maxOffset + 14, selectedColumn.worldZ],
            ]}
            color="#0284c7"
            lineWidth={1.6}
          />

          {badgeAsset && (
            <sprite
              position={[
                selectedColumn.worldX,
                topOfColumnsFt + maxOffset + 18,
                selectedColumn.worldZ,
              ]}
              scale={[16 * badgeAsset.aspect, 16, 1]}
              raycast={NOOP_RAYCAST}
            >
              <spriteMaterial map={badgeAsset.texture} transparent depthTest={false} />
            </sprite>
          )}
        </group>
      )}
    </group>
  );
});
