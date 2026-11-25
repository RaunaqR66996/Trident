import { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { formatFeetInches, type StructuralModelData } from '../../model/structuralModel';
import { createDimensionLabelTexture, createElevationTagTexture } from './textureUtils';

interface BuildingDimensionsProps {
  model: StructuralModelData;
  visible: boolean;
  elevationOffsetFt?: number;
}

export function BuildingDimensions({
  model,
  visible,
  elevationOffsetFt = 0,
}: BuildingDimensionsProps) {
  const { building, grid } = model.config;
  const { datumFt: rawDatumFt, bottomOfSlabFt, bottomOfFoundationFt, topOfColumnsFt } =
    model.elevations;
  const datumFt = rawDatumFt + elevationOffsetFt;

  const halfLength = building.lengthFt / 2;
  const halfWidth = building.widthFt / 2;
  const ext = grid.gridExtensionFt;

  const minSpacing = Math.min(grid.spacingXFt, grid.spacingYFt);
  const bubbleDiameter = Math.min(18, Math.max(9, minSpacing * 0.36));

  // Plan dimension offset outside grid bubbles
  const planDimOffset = ext + bubbleDiameter + 20;
  const southDimZ = halfWidth + planDimOffset;
  const eastDimX = halfLength + planDimOffset;
  const northBayDimZ = -halfWidth - ext - bubbleDiameter - 12;
  const westBayDimX = -halfLength - ext - bubbleDiameter - 12;

  // Elevation datum stack corner offset (South-West corner, compact so framed in all views)
  const elevX = -halfLength - ext - bubbleDiameter - 18;
  const elevZ = halfWidth + ext + bubbleDiameter + 18;

  // Plan dimension line segments (rendered via drei Line for dark crisp 2px lines)
  const planSegmentPoints = useMemo(() => {
    const y = datumFt + 0.1;
    const tick = 6;
    const pts: Array<[number, number, number]> = [];

    const addSeg = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
      pts.push([x1, y1, z1], [x2, y2, z2]);
    };

    // Overall Length (South)
    addSeg(-halfLength, y, southDimZ, halfLength, y, southDimZ);
    addSeg(-halfLength, y, halfWidth + 4, -halfLength, y, southDimZ + 8);
    addSeg(halfLength, y, halfWidth + 4, halfLength, y, southDimZ + 8);
    addSeg(-halfLength - tick, y, southDimZ + tick, -halfLength + tick, y, southDimZ - tick);
    addSeg(halfLength - tick, y, southDimZ + tick, halfLength + tick, y, southDimZ - tick);

    // Overall Width (East)
    addSeg(eastDimX, y, -halfWidth, eastDimX, y, halfWidth);
    addSeg(halfLength + 4, y, -halfWidth, eastDimX + 8, y, -halfWidth);
    addSeg(halfLength + 4, y, halfWidth, eastDimX + 8, y, halfWidth);
    addSeg(eastDimX - tick, y, -halfWidth - tick, eastDimX + tick, y, -halfWidth + tick);
    addSeg(eastDimX - tick, y, halfWidth - tick, eastDimX + tick, y, halfWidth + tick);

    // Typical X Bay (North: between Grid 1 and Grid 2)
    if (model.xLines.length >= 2) {
      const x1 = model.xLines[0].worldPositionFt;
      const x2 = model.xLines[1].worldPositionFt;
      addSeg(x1, y, northBayDimZ, x2, y, northBayDimZ);
      addSeg(x1, y, -halfWidth - ext - 2, x1, y, northBayDimZ - 6);
      addSeg(x2, y, -halfWidth - ext - 2, x2, y, northBayDimZ - 6);
      addSeg(x1 - tick * 0.7, y, northBayDimZ + tick * 0.7, x1 + tick * 0.7, y, northBayDimZ - tick * 0.7);
      addSeg(x2 - tick * 0.7, y, northBayDimZ + tick * 0.7, x2 + tick * 0.7, y, northBayDimZ - tick * 0.7);
    }

    // Typical Y Bay (West: between Grid A and Grid B)
    if (model.yLines.length >= 2) {
      const z1 = model.yLines[0].worldPositionFt;
      const z2 = model.yLines[1].worldPositionFt;
      addSeg(westBayDimX, y, z1, westBayDimX, y, z2);
      addSeg(-halfLength - ext - 2, y, z1, westBayDimX - 6, y, z1);
      addSeg(-halfLength - ext - 2, y, z2, westBayDimX - 6, y, z2);
      addSeg(westBayDimX - tick * 0.7, y, z1 - tick * 0.7, westBayDimX + tick * 0.7, y, z1 + tick * 0.7);
      addSeg(westBayDimX - tick * 0.7, y, z2 - tick * 0.7, westBayDimX + tick * 0.7, y, z2 + tick * 0.7);
    }

    return pts;
  }, [
    datumFt,
    halfLength,
    halfWidth,
    southDimZ,
    eastDimX,
    northBayDimZ,
    westBayDimX,
    ext,
    model.xLines,
    model.yLines,
  ]);

  // Vertical elevation datum gauge & horizontal leader lines at SW corner
  const elevationLinesGeometry = useMemo(() => {
    const pts: number[] = [];
    const addSeg = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
      pts.push(x1, y1, z1, x2, y2, z2);
    };

    // Main vertical gauge shaft
    addSeg(elevX, bottomOfFoundationFt - 2, elevZ, elevX, topOfColumnsFt + 2, elevZ);

    // Elevation ticks & stepped leaders so tags never overlap vertically
    const levels = [
      { y: topOfColumnsFt, tagY: topOfColumnsFt },
      { y: datumFt, tagY: datumFt + 11 },
      { y: bottomOfSlabFt, tagY: bottomOfSlabFt - 11 },
      { y: bottomOfFoundationFt, tagY: bottomOfFoundationFt - 28 },
    ];

    for (const lvl of levels) {
      addSeg(elevX - 5, lvl.y, elevZ, elevX + 5, lvl.y, elevZ);
      addSeg(elevX, lvl.y, elevZ, elevX - 9, lvl.tagY, elevZ);
      addSeg(elevX - 9, lvl.tagY, elevZ, elevX - 16, lvl.tagY, elevZ);
    }

    // Reference extension from SW corner of slab/foundation to vertical gauge
    addSeg(-halfLength, datumFt, halfWidth, elevX, datumFt, elevZ);

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geom;
  }, [
    elevX,
    elevZ,
    bottomOfFoundationFt,
    bottomOfSlabFt,
    datumFt,
    topOfColumnsFt,
    halfLength,
    halfWidth,
  ]);

  useEffect(() => {
    return () => {
      elevationLinesGeometry.dispose();
    };
  }, [elevationLinesGeometry]);

  const firstBayXFt =
    model.xLines.length >= 2
      ? model.xLines[1].planPositionFt - model.xLines[0].planPositionFt
      : grid.spacingXFt;
  const firstBayYFt =
    model.yLines.length >= 2
      ? model.yLines[1].planPositionFt - model.yLines[0].planPositionFt
      : grid.spacingYFt;

  const labels = useMemo(() => {
    return {
      length: createDimensionLabelTexture(
        formatFeetInches(building.lengthFt),
        `OVERALL LENGTH (${building.lengthFt.toLocaleString()} ft)`,
      ),
      width: createDimensionLabelTexture(
        formatFeetInches(building.widthFt),
        `OVERALL WIDTH (${building.widthFt.toLocaleString()} ft)`,
      ),
      bayX: createDimensionLabelTexture(
        `${formatFeetInches(firstBayXFt)} TYP.`,
        `${model.baysX} BAYS X`,
      ),
      bayY: createDimensionLabelTexture(
        `${formatFeetInches(firstBayYFt)} TYP.`,
        `${model.baysY} BAYS Y`,
      ),
      elevTopCol: createElevationTagTexture(
        `EL. ${formatFeetInches(topOfColumnsFt, true)}`,
        'TOP OF COLUMNS (PLACEHOLDER)',
        '#0f172a',
      ),
      elevDatum: createElevationTagTexture(
        `EL. ${formatFeetInches(datumFt, true)}`,
        'GROUND DATUM / TOP OF SLAB',
        '#0369a1',
      ),
      elevBottomSlab: createElevationTagTexture(
        `EL. ${formatFeetInches(bottomOfSlabFt, true)}`,
        'BOTTOM OF BASE SLAB',
        '#334155',
      ),
      elevBottomFound: createElevationTagTexture(
        `EL. ${formatFeetInches(bottomOfFoundationFt, true)}`,
        'BOTTOM OF FOUNDATION',
        '#334155',
      ),
    };
  }, [
    building.lengthFt,
    building.widthFt,
    firstBayXFt,
    firstBayYFt,
    model.baysX,
    model.baysY,
    topOfColumnsFt,
    datumFt,
    bottomOfSlabFt,
    bottomOfFoundationFt,
  ]);

  useEffect(() => {
    return () => {
      Object.values(labels).forEach((item) => item.texture.dispose());
    };
  }, [labels]);

  if (!visible) {
    return null;
  }

  const labelHeight = 28;
  const bayLabelHeight = 20;
  const elevSpriteHeight = 14;
  const labelY = datumFt + 0.14;

  return (
    <group name="building-dimensions">
      <Line points={planSegmentPoints} segments color="#0f172a" lineWidth={2} />

      <lineSegments geometry={elevationLinesGeometry}>
        <lineBasicMaterial color="#0f172a" />
      </lineSegments>

      {/* Overall Length label (South) */}
      <mesh position={[0, labelY, southDimZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[labelHeight * labels.length.aspect, labelHeight]} />
        <meshBasicMaterial map={labels.length.texture} transparent depthWrite={false} />
      </mesh>

      {/* Overall Width label (East) */}
      <mesh position={[eastDimX, labelY, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[labelHeight * labels.width.aspect, labelHeight]} />
        <meshBasicMaterial map={labels.width.texture} transparent depthWrite={false} />
      </mesh>

      {/* Typical X bay label (North) */}
      {model.xLines.length >= 2 && (
        <mesh
          position={[
            (model.xLines[0].worldPositionFt + model.xLines[1].worldPositionFt) / 2,
            labelY,
            northBayDimZ - 14,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[bayLabelHeight * labels.bayX.aspect, bayLabelHeight]} />
          <meshBasicMaterial map={labels.bayX.texture} transparent depthWrite={false} />
        </mesh>
      )}

      {/* Typical Y bay label (West) */}
      {model.yLines.length >= 2 && (
        <mesh
          position={[
            westBayDimX - 14,
            labelY,
            (model.yLines[0].worldPositionFt + model.yLines[1].worldPositionFt) / 2,
          ]}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        >
          <planeGeometry args={[bayLabelHeight * labels.bayY.aspect, bayLabelHeight]} />
          <meshBasicMaterial map={labels.bayY.texture} transparent depthWrite={false} />
        </mesh>
      )}

      {/* Vertical elevation datum callout sprites */}
      <sprite
        position={[elevX - 54, topOfColumnsFt, elevZ]}
        scale={[elevSpriteHeight * labels.elevTopCol.aspect, elevSpriteHeight, 1]}
      >
        <spriteMaterial map={labels.elevTopCol.texture} transparent depthWrite={false} />
      </sprite>

      <sprite
        position={[elevX - 54, datumFt + 11, elevZ]}
        scale={[elevSpriteHeight * labels.elevDatum.aspect, elevSpriteHeight, 1]}
      >
        <spriteMaterial map={labels.elevDatum.texture} transparent depthWrite={false} />
      </sprite>

      <sprite
        position={[elevX - 54, bottomOfSlabFt - 11, elevZ]}
        scale={[elevSpriteHeight * labels.elevBottomSlab.aspect, elevSpriteHeight, 1]}
      >
        <spriteMaterial map={labels.elevBottomSlab.texture} transparent depthWrite={false} />
      </sprite>

      <sprite
        position={[elevX - 54, bottomOfFoundationFt - 28, elevZ]}
        scale={[elevSpriteHeight * labels.elevBottomFound.aspect, elevSpriteHeight, 1]}
      >
        <spriteMaterial map={labels.elevBottomFound.texture} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}
