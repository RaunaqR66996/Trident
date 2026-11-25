import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { StructuralModelData } from '../../model/structuralModel';
import {
  createAtlasInstancedMaterial,
  createGridBubbleAtlas,
} from '../../rendering/barcodeAtlas';
import {
  createAtlasPlaneGeometry,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import { writeHorizontalPlaneMatrix, writeTileRect } from '../../rendering/instancedPool';

interface StructuralGridProps {
  model: StructuralModelData;
  visible: boolean;
  elevationOffsetFt?: number;
}

const SCRATCH_MAT4 = new THREE.Matrix4();

export const StructuralGrid = memo(function StructuralGrid({
  model,
  visible,
  elevationOffsetFt = 0,
}: StructuralGridProps) {
  const { building, grid } = model.config;
  const datumFt = model.elevations.datumFt + elevationOffsetFt;
  const { xLines, yLines } = model;

  const halfLength = building.lengthFt / 2;
  const halfWidth = building.widthFt / 2;
  const ext = grid.gridExtensionFt;

  const minSpacing = Math.min(grid.spacingXFt, grid.spacingYFt);
  const bubbleDiameter = Math.min(18, Math.max(9, minSpacing * 0.36));
  const bubbleRadius = bubbleDiameter / 2;

  const gridLinesGeometry = useMemo(() => {
    const y = datumFt + 0.06;
    const points: number[] = [];

    for (const xLine of xLines) {
      points.push(xLine.worldPositionFt, y, -halfWidth - ext);
      points.push(xLine.worldPositionFt, y, halfWidth + ext);
    }

    for (const yLine of yLines) {
      points.push(-halfLength - ext, y, yLine.worldPositionFt);
      points.push(halfLength + ext, y, yLine.worldPositionFt);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geom;
  }, [xLines, yLines, datumFt, halfLength, halfWidth, ext]);

  useEffect(() => {
    return () => {
      gridLinesGeometry.dispose();
    };
  }, [gridLinesGeometry]);

  const bubbleLabels = useMemo(
    () => [...xLines.map((l) => l.label), ...yLines.map((l) => l.label)],
    [xLines, yLines],
  );
  const labelKey = bubbleLabels.join(',');

  // Pack all structural axis bubbles into ONE single GPU texture atlas
  const bubbleAtlas = useMemo(
    () => createGridBubbleAtlas(bubbleLabels),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [labelKey],
  );

  useEffect(() => {
    return () => {
      bubbleAtlas.texture.dispose();
    };
  }, [bubbleAtlas]);

  const bubbleY = datumFt + 0.08;
  const northBubbleZ = -halfWidth - ext - bubbleRadius;
  const southBubbleZ = halfWidth + ext + bubbleRadius;
  const westBubbleX = -halfLength - ext - bubbleRadius;
  const eastBubbleX = halfLength + ext + bubbleRadius;

  const bubbleBatch = useMemo(() => {
    const count = (xLines.length + yLines.length) * 2;
    const matrices = new Float32Array(count * 16);
    const tileRects = new Float32Array(count * 4);
    const bbox = new THREE.Box3();
    let idx = 0;

    const pushBubble = (x: number, z: number, label: string) => {
      writeHorizontalPlaneMatrix(matrices, idx, x, bubbleY, z, bubbleDiameter, bubbleDiameter);
      writeTileRect(tileRects, idx, bubbleAtlas.tileRects.get(label) ?? [0, 0, 1, 1]);
      bbox.expandByPoint(new THREE.Vector3(x - bubbleRadius, bubbleY - 1, z - bubbleRadius));
      bbox.expandByPoint(new THREE.Vector3(x + bubbleRadius, bubbleY + 1, z + bubbleRadius));
      idx += 1;
    };

    for (const line of xLines) {
      pushBubble(line.worldPositionFt, northBubbleZ, line.label);
      pushBubble(line.worldPositionFt, southBubbleZ, line.label);
    }
    for (const line of yLines) {
      pushBubble(westBubbleX, line.worldPositionFt, line.label);
      pushBubble(eastBubbleX, line.worldPositionFt, line.label);
    }

    const sphere = new THREE.Sphere();
    bbox.getBoundingSphere(sphere);
    return { count, matrices, tileRects, sphere };
  }, [
    xLines,
    yLines,
    bubbleY,
    bubbleDiameter,
    bubbleRadius,
    northBubbleZ,
    southBubbleZ,
    westBubbleX,
    eastBubbleX,
    bubbleAtlas,
  ]);

  const bubbleGeometry = useMemo(
    () => createAtlasPlaneGeometry(bubbleBatch.tileRects),
    [bubbleBatch.tileRects],
  );
  const bubbleMaterial = useMemo(
    () =>
      createAtlasInstancedMaterial(bubbleAtlas.texture, [], {
        opacity: 0.98,
        alphaTest: 0.05,
      }),
    [bubbleAtlas.texture],
  );

  useEffect(() => {
    return () => {
      bubbleGeometry.dispose();
      bubbleMaterial.dispose();
    };
  }, [bubbleGeometry, bubbleMaterial]);

  const bubbleMeshRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = bubbleMeshRef.current;
    if (!mesh || !visible || bubbleBatch.count === 0) return;
    for (let i = 0; i < bubbleBatch.count; i++) {
      SCRATCH_MAT4.fromArray(bubbleBatch.matrices, i * 16);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingSphere = bubbleBatch.sphere.clone();
  }, [bubbleBatch, visible]);

  if (!visible) {
    return null;
  }

  return (
    <group name="structural-grid">
      <lineSegments geometry={gridLinesGeometry} raycast={NOOP_RAYCAST}>
        <lineBasicMaterial color="#475569" transparent opacity={0.78} />
      </lineSegments>

      {bubbleBatch.count > 0 && (
        <instancedMesh
          key={`grid-bubbles-${bubbleBatch.count}`}
          name="structural-grid-bubbles"
          ref={bubbleMeshRef}
          args={[bubbleGeometry, bubbleMaterial, bubbleBatch.count]}
          frustumCulled
          raycast={NOOP_RAYCAST}
        />
      )}
    </group>
  );
});
