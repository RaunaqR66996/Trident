import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { FRAMING_SYSTEM_META } from '../../config/buildingConfig';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';
import {
  BARCODE_ATLAS_RECTS,
  createAtlasInstancedMaterial,
} from '../../rendering/barcodeAtlas';
import {
  createAtlasPlaneGeometry,
  getSharedBarcodeAtlasTexture,
  getSharedConcreteTexture,
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import { writeHorizontalPlaneMatrix, writeTileRect } from '../../rendering/instancedPool';
import { createElevationTagTexture } from './textureUtils';

interface ExplodedFloorDetailProps {
  structuralModel: StructuralModelData;
  framework: StructuralFrameworkData;
  explodeFactor: number;
  slabOpacity: number;
  shadowsEnabled: boolean;
}

const SCRATCH_MAT4 = new THREE.Matrix4();

export const ExplodedFloorDetail = memo(function ExplodedFloorDetail({
  structuralModel,
  framework,
  explodeFactor,
  slabOpacity,
  shadowsEnabled,
}: ExplodedFloorDetailProps) {
  const { framework: fw, column, foundation } = structuralModel.config;
  const span = 44;
  const half = span / 2;

  const l01Slab = framework.floorSlabs[1];
  const concreteT = Math.max(0.5, l01Slab?.concreteThicknessFt ?? fw.firstFloorSlabThicknessFt);
  const deckT = Math.max(0.25, fw.steelDeckThicknessFt);
  const secD = fw.secondaryBeamDepthFt;
  const secW = fw.secondaryBeamWidthFt;

  const activeSys =
    framework.framingMode === 'compare' ? 'deep_steel_girder' : framework.framingMode;
  const primD =
    activeSys === 'long_span_truss'
      ? fw.trussDepthFt
      : activeSys === 'hybrid_steel_concrete'
        ? fw.hybridGirderDepthFt
        : fw.deepGirderDepthFt;
  const primW =
    activeSys === 'long_span_truss'
      ? fw.trussWidthFt
      : activeSys === 'hybrid_steel_concrete'
        ? fw.hybridGirderWidthFt
        : fw.deepGirderWidthFt;

  const sep = explodeFactor;
  const baseSlabY = 0;
  const colBottomY = 0;
  const colHeight = 20;
  const primaryTopY = colHeight + 4 * sep;
  const secondaryTopY = primaryTopY + 1.0 + 7.5 * sep;
  const deckBaseY = secondaryTopY + 1.2 + 7.5 * sep;
  const rebarBaseY = deckBaseY + deckT + 0.6 + 6.5 * sep;
  const concreteBaseY = rebarBaseY + 0.8 + 6.5 * sep;
  const barcodeY = concreteBaseY + concreteT + 0.08 + 2.5 * sep;

  const unitBoxGeometry = useMemo(() => getSharedUnitBox(), []);
  const concreteTexture = useMemo(() => getSharedConcreteTexture(), []);
  const atlasTexture = useMemo(() => getSharedBarcodeAtlasTexture(), []);

  const callouts = useMemo(() => {
    return {
      barcodes: createElevationTagTexture(
        'SURFACE BARCODES',
        'STORAGE & TRAVEL FIDUCIALS ON CONCRETE',
        '#15803d',
      ),
      concrete: createElevationTagTexture(
        `CONCRETE SLAB (${concreteT.toFixed(2)} ft)`,
        'SMOOTH INDUSTRIAL COMPOSITE FINISH',
        '#475569',
      ),
      rebar: createElevationTagTexture(
        'REINFORCEMENT MESH',
        'ORTHOGONAL STEEL REBAR MAT (CONCEPTUAL)',
        '#b45309',
      ),
      deck: createElevationTagTexture(
        `STEEL DECKING (${deckT.toFixed(2)} ft)`,
        'CORRUGATED COMPOSITE PROFILE',
        '#0369a1',
      ),
      secondary: createElevationTagTexture(
        `SECONDARY BEAMS (${secD.toFixed(1)} ft D)`,
        `SPACING ${fw.secondaryBeamSpacingFt.toFixed(0)} ft O.C.`,
        '#334155',
      ),
      primary: createElevationTagTexture(
        `PRIMARY ${FRAMING_SYSTEM_META[activeSys].shortCode} (${primD.toFixed(1)} ft D)`,
        FRAMING_SYSTEM_META[activeSys].label.toUpperCase(),
        '#1d4ed8',
      ),
      columns: createElevationTagTexture(
        `COLUMNS (${column.widthXFt}×${column.depthYFt} ft)`,
        `L00 SLAB-ON-GRADE (${foundation.slabThicknessFt.toFixed(2)} ft) + FOUNDATION`,
        '#0f172a',
      ),
    };
  }, [
    concreteT,
    deckT,
    secD,
    fw.secondaryBeamSpacingFt,
    activeSys,
    primD,
    column.widthXFt,
    column.depthYFt,
    foundation.slabThicknessFt,
  ]);

  useEffect(() => {
    return () => {
      Object.values(callouts).forEach((c) => c.texture.dispose());
    };
  }, [callouts]);

  // Instanced corrugated deck flutes (16 flutes -> 1 draw call)
  const fluteCount = 16;
  const fluteStep = span / fluteCount;
  const fluteRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = fluteRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < fluteCount; i++) {
      const fx = -half + (i + 0.5) * fluteStep;
      dummy.position.set(fx, deckBaseY + deckT * 0.68, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(fluteStep * 0.46, deckT * 0.64, span);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [fluteCount, fluteStep, half, deckBaseY, deckT, span]);

  // Instanced orthogonal rebar bars (18 bars -> 2 draw calls)
  const rebarCount = 9;
  const rebarXRef = useRef<THREE.InstancedMesh>(null);
  const rebarZRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    if (rebarXRef.current) {
      for (let i = 0; i < rebarCount; i++) {
        const offset = -half + 4 + i * 4.5;
        dummy.position.set(0, rebarBaseY, offset);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(span - 2, 0.16, 0.16);
        dummy.updateMatrix();
        rebarXRef.current.setMatrixAt(i, dummy.matrix);
      }
      rebarXRef.current.instanceMatrix.needsUpdate = true;
      rebarXRef.current.computeBoundingSphere();
    }
    if (rebarZRef.current) {
      for (let i = 0; i < rebarCount; i++) {
        const offset = -half + 4 + i * 4.5;
        dummy.position.set(offset, rebarBaseY + 0.16, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.16, 0.16, span - 2);
        dummy.updateMatrix();
        rebarZRef.current.setMatrixAt(i, dummy.matrix);
      }
      rebarZRef.current.instanceMatrix.needsUpdate = true;
      rebarZRef.current.computeBoundingSphere();
    }
  }, [rebarCount, half, rebarBaseY, span]);

  // Instanced sample surface barcodes via shared atlas (13 pads -> 1 draw call)
  const barcodeBatch = useMemo(() => {
    const storageCoords: Array<[number, number]> = [
      [-12, -12],
      [-6, -12],
      [6, -12],
      [12, -12],
      [-12, 12],
      [-6, 12],
      [6, 12],
      [12, 12],
    ];
    const travelCoords: Array<[number, number]> = [
      [-14, 0],
      [-7, 0],
      [0, 0],
      [7, 0],
      [14, 0],
    ];
    const count = storageCoords.length + travelCoords.length;
    const matrices = new Float32Array(count * 16);
    const tileRects = new Float32Array(count * 4);
    let idx = 0;
    for (const [bx, bz] of storageCoords) {
      writeHorizontalPlaneMatrix(matrices, idx, bx, barcodeY, bz, 4.2, 4.2);
      writeTileRect(tileRects, idx, BARCODE_ATLAS_RECTS.storage);
      idx += 1;
    }
    for (const [bx, bz] of travelCoords) {
      writeHorizontalPlaneMatrix(matrices, idx, bx, barcodeY, bz, 2.3, 2.3);
      writeTileRect(tileRects, idx, BARCODE_ATLAS_RECTS.travel);
      idx += 1;
    }
    return { count, matrices, tileRects };
  }, [barcodeY]);

  const barcodeGeometry = useMemo(
    () => createAtlasPlaneGeometry(barcodeBatch.tileRects),
    [barcodeBatch.tileRects],
  );
  const barcodeMaterial = useMemo(
    () => createAtlasInstancedMaterial(atlasTexture, [], { opacity: 0.96, alphaTest: 0.02 }),
    [atlasTexture],
  );

  useEffect(() => {
    return () => {
      barcodeGeometry.dispose();
      barcodeMaterial.dispose();
    };
  }, [barcodeGeometry, barcodeMaterial]);

  const barcodeRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = barcodeRef.current;
    if (!mesh) return;
    for (let i = 0; i < barcodeBatch.count; i++) {
      SCRATCH_MAT4.fromArray(barcodeBatch.matrices, i * 16);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [barcodeBatch]);

  const guideLines: Array<[number, number, number]> = [];
  for (const cx of [-half, half]) {
    for (const cz of [-half, half]) {
      guideLines.push([cx, 0, cz], [cx, barcodeY + 2, cz]);
    }
  }

  return (
    <group name="exploded-cross-section">
      <Line points={guideLines} segments color="#64748b" lineWidth={1.2} dashed dashSize={1.2} gapSize={0.8} />

      <mesh
        geometry={unitBoxGeometry}
        position={[0, -foundation.slabThicknessFt - 1.5, 0]}
        scale={[span + 8, 3, span + 8]}
        receiveShadow={shadowsEnabled}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial color="#b3bcc7" roughness={0.9} />
      </mesh>
      <mesh
        geometry={unitBoxGeometry}
        position={[0, baseSlabY - foundation.slabThicknessFt / 2, 0]}
        scale={[span + 4, foundation.slabThicknessFt, span + 4]}
        receiveShadow={shadowsEnabled}
        raycast={NOOP_RAYCAST}
      >
        <meshStandardMaterial map={concreteTexture} color="#d4dbe3" roughness={0.75} />
      </mesh>
      {[-half + 3, half - 3].map((cx) =>
        [-half + 3, half - 3].map((cz) => (
          <group key={`exp-col-${cx}-${cz}`}>
            <mesh
              geometry={unitBoxGeometry}
              position={[cx, colBottomY + colHeight / 2, cz]}
              scale={[column.widthXFt, colHeight, column.depthYFt]}
              castShadow={shadowsEnabled}
              receiveShadow={shadowsEnabled}
              raycast={NOOP_RAYCAST}
            >
              <meshStandardMaterial color="#3f454d" roughness={0.82} />
            </mesh>
            <mesh
              geometry={unitBoxGeometry}
              position={[cx, primaryTopY - primD / 2, cz]}
              scale={[column.widthXFt + 1.2, primD + 0.8, column.depthYFt + 1.2]}
              castShadow={shadowsEnabled}
              raycast={NOOP_RAYCAST}
            >
              <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.5} />
            </mesh>
          </group>
        )),
      )}

      {[-half + 3, half - 3].map((gz) => (
        <group key={`exp-prim-${gz}`} position={[0, 0, gz]}>
          {activeSys === 'long_span_truss' ? (
            <>
              <mesh geometry={unitBoxGeometry} position={[0, primaryTopY - 0.35, 0]} scale={[span - 3, 0.7, primW]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
                <meshStandardMaterial color="#3f5166" roughness={0.46} metalness={0.5} />
              </mesh>
              <mesh geometry={unitBoxGeometry} position={[0, primaryTopY - primD + 0.35, 0]} scale={[span - 3, 0.7, primW]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
                <meshStandardMaterial color="#3f5166" roughness={0.46} metalness={0.5} />
              </mesh>
              {[-15, -7.5, 0, 7.5, 15].map((px) => (
                <mesh key={px} geometry={unitBoxGeometry} position={[px, primaryTopY - primD / 2, 0]} scale={[0.45, primD - 1.2, 0.45]} raycast={NOOP_RAYCAST}>
                  <meshStandardMaterial color="#3f5166" roughness={0.46} metalness={0.5} />
                </mesh>
              ))}
              {[-11.25, -3.75, 3.75, 11.25].map((dx, idx) => (
                <mesh
                  key={dx}
                  geometry={unitBoxGeometry}
                  position={[dx, primaryTopY - primD / 2, 0]}
                  rotation={[0, 0, idx % 2 === 0 ? 0.68 : -0.68]}
                  scale={[9.4, 0.42, 0.42]}
                  raycast={NOOP_RAYCAST}
                >
                  <meshStandardMaterial color="#3f5166" roughness={0.46} metalness={0.5} />
                </mesh>
              ))}
            </>
          ) : activeSys === 'hybrid_steel_concrete' ? (
            <>
              <mesh geometry={unitBoxGeometry} position={[0, primaryTopY - 0.3, 0]} scale={[span - 3, 0.6, primW + 0.4]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
                <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.45} />
              </mesh>
              <mesh geometry={unitBoxGeometry} position={[0, primaryTopY - 0.6 - (primD - 0.6) / 2, 0]} scale={[span - 3, primD - 0.6, primW]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
                <meshStandardMaterial color="#88929e" roughness={0.85} />
              </mesh>
            </>
          ) : (
            <>
              <mesh geometry={unitBoxGeometry} position={[0, primaryTopY - 0.2, 0]} scale={[span - 3, 0.4, primW]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
                <meshStandardMaterial color="#2d3b4e" roughness={0.48} metalness={0.48} />
              </mesh>
              <mesh geometry={unitBoxGeometry} position={[0, primaryTopY - primD + 0.2, 0]} scale={[span - 3, 0.4, primW]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
                <meshStandardMaterial color="#2d3b4e" roughness={0.48} metalness={0.48} />
              </mesh>
              <mesh geometry={unitBoxGeometry} position={[0, primaryTopY - primD / 2, 0]} scale={[span - 3, primD - 0.8, 0.4]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
                <meshStandardMaterial color="#2d3b4e" roughness={0.48} metalness={0.48} />
              </mesh>
            </>
          )}
        </group>
      ))}

      {[-12, 0, 12].map((bx) => (
        <group key={`exp-sec-${bx}`} position={[bx, 0, 0]}>
          <mesh geometry={unitBoxGeometry} position={[0, secondaryTopY - 0.14, 0]} scale={[secW, 0.28, span - 6]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
            <meshStandardMaterial color="#526071" roughness={0.54} metalness={0.38} />
          </mesh>
          <mesh geometry={unitBoxGeometry} position={[0, secondaryTopY - secD + 0.14, 0]} scale={[secW, 0.28, span - 6]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
            <meshStandardMaterial color="#526071" roughness={0.54} metalness={0.38} />
          </mesh>
          <mesh geometry={unitBoxGeometry} position={[0, secondaryTopY - secD / 2, 0]} scale={[0.25, secD - 0.56, span - 6]} castShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
            <meshStandardMaterial color="#526071" roughness={0.54} metalness={0.38} />
          </mesh>
        </group>
      ))}

      <mesh geometry={unitBoxGeometry} position={[0, deckBaseY + deckT * 0.18, 0]} scale={[span, deckT * 0.36, span]} receiveShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
        <meshStandardMaterial color="#7d899b" roughness={0.42} metalness={0.58} />
      </mesh>
      <instancedMesh ref={fluteRef} args={[unitBoxGeometry, undefined, fluteCount]} castShadow={shadowsEnabled} receiveShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
        <meshStandardMaterial color="#9aa5b5" roughness={0.4} metalness={0.6} />
      </instancedMesh>

      <instancedMesh ref={rebarXRef} args={[unitBoxGeometry, undefined, rebarCount]} raycast={NOOP_RAYCAST}>
        <meshStandardMaterial color="#b45309" roughness={0.45} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={rebarZRef} args={[unitBoxGeometry, undefined, rebarCount]} raycast={NOOP_RAYCAST}>
        <meshStandardMaterial color="#92400e" roughness={0.45} metalness={0.6} />
      </instancedMesh>

      <mesh geometry={unitBoxGeometry} position={[0, concreteBaseY + concreteT / 2, 0]} scale={[span, concreteT, span]} castShadow={shadowsEnabled} receiveShadow={shadowsEnabled} raycast={NOOP_RAYCAST}>
        <meshStandardMaterial
          map={concreteTexture}
          color="#dde3ea"
          roughness={0.72}
          metalness={0.04}
          transparent={slabOpacity < 0.99}
          opacity={slabOpacity}
        />
      </mesh>

      <instancedMesh
        ref={barcodeRef}
        args={[barcodeGeometry, barcodeMaterial, barcodeBatch.count]}
        raycast={NOOP_RAYCAST}
      />

      {[
        { y: barcodeY + 1.5, tag: callouts.barcodes },
        { y: concreteBaseY + concreteT / 2, tag: callouts.concrete },
        { y: rebarBaseY + 0.1, tag: callouts.rebar },
        { y: deckBaseY + deckT / 2, tag: callouts.deck },
        { y: secondaryTopY - secD / 2, tag: callouts.secondary },
        { y: primaryTopY - primD / 2, tag: callouts.primary },
        { y: colHeight * 0.4, tag: callouts.columns },
      ].map((item, idx) => (
        <group key={`exp-tag-${idx}`}>
          <Line
            points={[
              [half + 1, item.y, 0],
              [half + 7, item.y, 0],
            ]}
            color="#0f172a"
            lineWidth={1.5}
          />
          <sprite
            position={[half + 20, item.y, 0]}
            scale={[4.8 * item.tag.aspect, 4.8, 1]}
            raycast={NOOP_RAYCAST}
          >
            <spriteMaterial map={item.tag.texture} transparent depthTest={false} />
          </sprite>
        </group>
      ))}
    </group>
  );
});
