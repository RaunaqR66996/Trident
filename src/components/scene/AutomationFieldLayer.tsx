import { memo, useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { MODULE_OPERATION_META } from '../../config/buildingConfig';
import type { AutomationFieldData, NavigationNode } from '../../model/automationField';
import type { StructuralModelData } from '../../model/structuralModel';
import {
  createAtlasInstancedMaterial,
  createModuleLabelAtlas,
} from '../../rendering/barcodeAtlas';
import {
  createAtlasPlaneGeometry,
  getSharedBarcodeAtlasTexture,
  getSharedUnitPlane,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import { writeHorizontalPlaneMatrix, writeTileRect } from '../../rendering/instancedPool';
import {
  buildFloorSpatialChunks,
  computeLodTier,
  pickNavigationNodeAtWorldXZ,
  type InstancedAtlasBatchBuffers,
  type SpatialChunkBatchData,
} from '../../rendering/spatialIndex';
import type { LodBias, LodTier } from '../../types/rendering';
import type { VisibilityState } from '../../types/viewport';
import { createColumnBadgeTexture } from './textureUtils';

interface AutomationFieldLayerProps {
  structuralModel: StructuralModelData;
  field: AutomationFieldData;
  activeModuleIds: ReadonlySet<string>;
  yOffset: number;
  visibility: VisibilityState;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  clippingPlanes: THREE.Plane[];
  isMultiFloorOverview: boolean;
  lodBias: LodBias;
  lodTierRef?: MutableRefObject<LodTier>;
}

interface AtlasInstancedBatchProps {
  name: string;
  buffers: InstancedAtlasBatchBuffers;
  boundingSphere: THREE.Sphere;
  material: THREE.Material;
  visible?: boolean;
  renderOrder?: number;
}

const SCRATCH_MAT4 = new THREE.Matrix4();
const SCRATCH_COL = new THREE.Color();

function AtlasInstancedBatch({
  name,
  buffers,
  boundingSphere,
  material,
  visible = true,
  renderOrder = 2,
}: AtlasInstancedBatchProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(
    () => createAtlasPlaneGeometry(buffers.tileRects),
    [buffers.tileRects],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || buffers.count === 0) return;

    for (let i = 0; i < buffers.count; i++) {
      SCRATCH_MAT4.fromArray(buffers.matrices, i * 16);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
      if (buffers.colors) {
        SCRATCH_COL.setRGB(
          buffers.colors[i * 3],
          buffers.colors[i * 3 + 1],
          buffers.colors[i * 3 + 2],
        );
        mesh.setColorAt(i, SCRATCH_COL);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor && buffers.colors) {
      mesh.instanceColor.needsUpdate = true;
    } else if (!buffers.colors) {
      mesh.instanceColor = null;
    }
    mesh.boundingSphere = boundingSphere.clone();
  }, [buffers, boundingSphere]);

  if (!visible || buffers.count === 0) {
    return null;
  }

  return (
    <instancedMesh
      key={`${name}-${buffers.count}`}
      name={name}
      ref={meshRef}
      args={[geometry, material, buffers.count]}
      frustumCulled
      raycast={NOOP_RAYCAST}
      renderOrder={renderOrder}
    />
  );
}

interface SpatialChunkGroupProps {
  chunk: SpatialChunkBatchData;
  floorId: string;
  zoneOverlayMaterial: THREE.Material;
  solidAtlasMaterial: THREE.Material;
}

function SpatialChunkFar({
  chunk,
  floorId,
  zoneOverlayMaterial,
}: Omit<SpatialChunkGroupProps, 'solidAtlasMaterial'>) {
  return (
    <group name={`chunk-far-${floorId}-${chunk.sectionId}`}>
      <AtlasInstancedBatch
        name={`far-zones-${floorId}-${chunk.sectionId}`}
        buffers={chunk.farZones}
        boundingSphere={chunk.boundingSphere}
        material={zoneOverlayMaterial}
        renderOrder={1}
      />
      <AtlasInstancedBatch
        name={`far-hw-${floorId}-${chunk.sectionId}`}
        buffers={chunk.farHighways}
        boundingSphere={chunk.boundingSphere}
        material={zoneOverlayMaterial}
        renderOrder={2}
      />
    </group>
  );
}

function SpatialChunkMedium({
  chunk,
  floorId,
  zoneOverlayMaterial,
  solidAtlasMaterial,
}: SpatialChunkGroupProps) {
  return (
    <group name={`chunk-med-${floorId}-${chunk.sectionId}`}>
      <AtlasInstancedBatch
        name={`med-corridors-${floorId}-${chunk.sectionId}`}
        buffers={chunk.mediumCorridors}
        boundingSphere={chunk.boundingSphere}
        material={zoneOverlayMaterial}
        renderOrder={2}
      />
      <AtlasInstancedBatch
        name={`med-storage-${floorId}-${chunk.sectionId}`}
        buffers={chunk.mediumStorage}
        boundingSphere={chunk.boundingSphere}
        material={solidAtlasMaterial}
        renderOrder={5}
      />
    </group>
  );
}

function SpatialChunkClose({
  chunk,
  floorId,
  zoneOverlayMaterial,
  solidAtlasMaterial,
}: SpatialChunkGroupProps) {
  return (
    <group name={`chunk-close-${floorId}-${chunk.sectionId}`}>
      <AtlasInstancedBatch
        name={`close-corridors-${floorId}-${chunk.sectionId}`}
        buffers={chunk.mediumCorridors}
        boundingSphere={chunk.boundingSphere}
        material={zoneOverlayMaterial}
        renderOrder={2}
      />
      <AtlasInstancedBatch
        name={`close-atlas-${floorId}-${chunk.sectionId}`}
        buffers={chunk.closeAtlas}
        boundingSphere={chunk.boundingSphere}
        material={solidAtlasMaterial}
        renderOrder={6}
      />
    </group>
  );
}

export const AutomationFieldLayer = memo(function AutomationFieldLayer({
  structuralModel,
  field,
  activeModuleIds,
  yOffset,
  visibility,
  selectedNodeId,
  onSelectNode,
  clippingPlanes,
  isMultiFloorOverview,
  lodBias,
  lodTierRef,
}: AutomationFieldLayerProps) {
  const datumFt = field.surfaceElevationFt + yOffset;
  const { rackLengthXFt, rackDepthZFt, corridorLaneWidthFt, layoutMode } =
    structuralModel.config.navigation;

  const farGroupRef = useRef<THREE.Group>(null);
  const mediumGroupRef = useRef<THREE.Group>(null);
  const closeGroupRef = useRef<THREE.Group>(null);
  const moduleLabelsRef = useRef<THREE.InstancedMesh>(null);
  const currentTierRef = useRef<LodTier>('medium');

  const activeModules = useMemo(
    () => field.modules.filter((m) => activeModuleIds.has(m.moduleId)),
    [field.modules, activeModuleIds],
  );

  // Pack spatial chunks into 5 frustum-culled section groups (Far / Medium / Close)
  const chunkData = useMemo(
    () =>
      buildFloorSpatialChunks(
        field,
        structuralModel,
        activeModuleIds,
        datumFt,
        visibility,
        corridorLaneWidthFt,
        layoutMode,
        rackLengthXFt,
        rackDepthZFt,
      ),
    [
      field,
      structuralModel,
      activeModuleIds,
      datumFt,
      visibility,
      corridorLaneWidthFt,
      layoutMode,
      rackLengthXFt,
      rackDepthZFt,
    ],
  );

  // Switch Far / Medium / Close LOD without causing React re-renders
  useFrame(({ camera }) => {
    const tier = computeLodTier(camera, datumFt, lodBias, isMultiFloorOverview);
    currentTierRef.current = tier;
    if (lodTierRef) {
      lodTierRef.current = tier;
    }

    if (farGroupRef.current) farGroupRef.current.visible = tier === 'far';
    if (mediumGroupRef.current) mediumGroupRef.current.visible = tier === 'medium';
    if (closeGroupRef.current) closeGroupRef.current.visible = tier === 'close';
    if (moduleLabelsRef.current) {
      moduleLabelsRef.current.visible =
        visibility.moduleBoundaries && tier !== 'far';
    }
  });

  const atlasTexture = useMemo(() => getSharedBarcodeAtlasTexture(), []);
  const unitPlaneGeometry = useMemo(() => getSharedUnitPlane(), []);

  const materials = useMemo(() => {
    const zoneOverlay = createAtlasInstancedMaterial(atlasTexture, clippingPlanes, {
      opacity: 0.32,
      alphaTest: 0.01,
    });
    const solidAtlas = createAtlasInstancedMaterial(atlasTexture, clippingPlanes, {
      opacity: 0.96,
      alphaTest: 0.02,
    });
    return { zoneOverlay, solidAtlas };
  }, [atlasTexture, clippingPlanes]);

  useEffect(() => {
    return () => {
      materials.zoneOverlay.dispose();
      materials.solidAtlas.dispose();
    };
  }, [materials]);

  // Pack all 50 module badges into 1 shared atlas + 1 InstancedMesh (eliminates 50 draw calls & 50 textures)
  const labelSignature = field.modules.map((m) => `${m.moduleId}:${m.operationType}`).join(',');
  const moduleLabelAtlas = useMemo(
    () => createModuleLabelAtlas(field.modules),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [labelSignature],
  );

  useEffect(() => {
    return () => {
      moduleLabelAtlas.texture.dispose();
    };
  }, [moduleLabelAtlas]);

  const moduleLabelBatch = useMemo(() => {
    const count = activeModules.length;
    const matrices = new Float32Array(count * 16);
    const tileRects = new Float32Array(count * 4);
    const bbox = new THREE.Box3();
    const badgeH = 5.6;
    const badgeW = badgeH * moduleLabelAtlas.aspect;

    for (let i = 0; i < count; i++) {
      const m = activeModules[i];
      const bx = m.minWorldX + 15;
      const bz = m.minWorldZ + 9.5;
      writeHorizontalPlaneMatrix(matrices, i, bx, datumFt + 0.095, bz, badgeW, badgeH);
      const rect = moduleLabelAtlas.tileRects.get(m.moduleId) ?? [0, 0, 1, 1];
      writeTileRect(tileRects, i, rect);
      bbox.expandByPoint(new THREE.Vector3(m.minWorldX, datumFt, m.minWorldZ));
      bbox.expandByPoint(new THREE.Vector3(m.maxWorldX, datumFt + 1, m.maxWorldZ));
    }
    const sphere = new THREE.Sphere();
    bbox.getBoundingSphere(sphere);
    return { count, matrices, tileRects, sphere };
  }, [activeModules, datumFt, moduleLabelAtlas]);

  const moduleLabelGeometry = useMemo(
    () => createAtlasPlaneGeometry(moduleLabelBatch.tileRects),
    [moduleLabelBatch.tileRects],
  );

  const moduleLabelMaterial = useMemo(
    () =>
      createAtlasInstancedMaterial(moduleLabelAtlas.texture, clippingPlanes, {
        opacity: 0.96,
        alphaTest: 0.05,
      }),
    [moduleLabelAtlas.texture, clippingPlanes],
  );

  useEffect(() => {
    return () => {
      moduleLabelGeometry.dispose();
    };
  }, [moduleLabelGeometry]);

  useEffect(() => {
    return () => {
      moduleLabelMaterial.dispose();
    };
  }, [moduleLabelMaterial]);

  useLayoutEffect(() => {
    const mesh = moduleLabelsRef.current;
    if (!mesh || moduleLabelBatch.count === 0) return;
    for (let i = 0; i < moduleLabelBatch.count; i++) {
      SCRATCH_MAT4.fromArray(moduleLabelBatch.matrices, i * 16);
      mesh.setMatrixAt(i, SCRATCH_MAT4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingSphere = moduleLabelBatch.sphere.clone();
  }, [moduleLabelBatch]);

  // Specialized operation floor tints in Medium/Close LOD (batched into 1 InstancedMesh)
  const specializedTintRef = useRef<THREE.InstancedMesh>(null);
  const specializedMods = useMemo(
    () => activeModules.filter((m) => m.operationType !== 'storage'),
    [activeModules],
  );

  const specializedTintMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        clippingPlanes,
      }),
    [clippingPlanes],
  );

  useEffect(() => {
    return () => {
      specializedTintMaterial.dispose();
    };
  }, [specializedTintMaterial]);

  useLayoutEffect(() => {
    const mesh = specializedTintRef.current;
    if (!mesh || specializedMods.length === 0) return;
    const bbox = new THREE.Box3();
    const dummy = new THREE.Object3D();
    for (let i = 0; i < specializedMods.length; i++) {
      const m = specializedMods[i];
      dummy.position.set(m.centerX, datumFt + 0.024, m.centerZ);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(m.spanXFt - 1, m.spanZFt - 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      SCRATCH_COL.set(MODULE_OPERATION_META[m.operationType].tintColor);
      mesh.setColorAt(i, SCRATCH_COL);
      bbox.expandByPoint(new THREE.Vector3(m.minWorldX, datumFt, m.minWorldZ));
      bbox.expandByPoint(new THREE.Vector3(m.maxWorldX, datumFt + 1, m.maxWorldZ));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    const sp = new THREE.Sphere();
    bbox.getBoundingSphere(sp);
    mesh.boundingSphere = sp;
  }, [specializedMods, datumFt]);

  // Module boundary lineSegments
  const moduleBoundaryGeometry = useMemo(() => {
    const y = datumFt + 0.05;
    const pts: number[] = [];
    for (const mod of activeModules) {
      pts.push(mod.minWorldX, y, mod.minWorldZ, mod.maxWorldX, y, mod.minWorldZ);
      pts.push(mod.maxWorldX, y, mod.minWorldZ, mod.maxWorldX, y, mod.maxWorldZ);
      pts.push(mod.maxWorldX, y, mod.maxWorldZ, mod.minWorldX, y, mod.maxWorldZ);
      pts.push(mod.minWorldX, y, mod.maxWorldZ, mod.minWorldX, y, mod.minWorldZ);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geom;
  }, [activeModules, datumFt]);

  useEffect(() => {
    return () => {
      moduleBoundaryGeometry.dispose();
    };
  }, [moduleBoundaryGeometry]);

  // Pillar exclusion outline segments
  const pillarExclusionGeometry = useMemo(() => {
    const y = datumFt + 0.072;
    const hx = field.metrics.pillarExclusionHalfXFt;
    const hz = field.metrics.pillarExclusionHalfZFt;
    const pts: number[] = [];
    const relevantColumns = structuralModel.columns.filter((col) =>
      activeModules.some(
        (m) =>
          col.worldX >= m.minWorldX - 1 &&
          col.worldX <= m.maxWorldX + 1 &&
          col.worldZ >= m.minWorldZ - 1 &&
          col.worldZ <= m.maxWorldZ + 1,
      ),
    );
    for (const col of relevantColumns) {
      const x1 = col.worldX - hx;
      const x2 = col.worldX + hx;
      const z1 = col.worldZ - hz;
      const z2 = col.worldZ + hz;
      pts.push(x1, y, z1, x2, y, z1, x2, y, z1, x2, y, z2, x2, y, z2, x1, y, z2, x1, y, z2, x1, y, z1);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geom;
  }, [
    datumFt,
    field.metrics.pillarExclusionHalfXFt,
    field.metrics.pillarExclusionHalfZFt,
    activeModules,
    structuralModel.columns,
  ]);

  useEffect(() => {
    return () => {
      pillarExclusionGeometry.dispose();
    };
  }, [pillarExclusionGeometry]);

  // Selected node highlight & graph edge segments
  const selectedNode: NavigationNode | null = selectedNodeId
    ? field.nodeById.get(selectedNodeId) ?? null
    : null;
  const selectedInActive =
    selectedNode && activeModuleIds.has(selectedNode.moduleId) ? selectedNode : null;

  const selectedEdgeGeometry = useMemo(() => {
    if (!selectedInActive) return null;
    const y = datumFt + 0.13;
    const pts: number[] = [];
    for (const nbId of selectedInActive.neighbors) {
      const nb = field.nodeById.get(nbId);
      if (!nb) continue;
      pts.push(selectedInActive.worldX, y, selectedInActive.worldZ, nb.worldX, y, nb.worldZ);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geom;
  }, [selectedInActive, field.nodeById, datumFt]);

  useEffect(() => {
    return () => {
      selectedEdgeGeometry?.dispose();
    };
  }, [selectedEdgeGeometry]);

  const selectedNodeBadge = useMemo(() => {
    if (!selectedInActive) return null;
    const subtitle = `${selectedInActive.classification} · ${
      selectedInActive.allowedDirections.length > 0
        ? selectedInActive.allowedDirections.join('/')
        : 'BLOCKED'
    } · ${selectedInActive.neighbors.length} links`;
    return createColumnBadgeTexture(selectedInActive.id, subtitle);
  }, [selectedInActive]);

  useEffect(() => {
    return () => {
      selectedNodeBadge?.texture.dispose();
    };
  }, [selectedNodeBadge]);

  if (activeModules.length === 0) {
    return null;
  }

  const buildingLength = structuralModel.config.building.lengthFt;
  const buildingWidth = structuralModel.config.building.widthFt;

  return (
    <group name={`automation-field-${field.floorId}`}>
      {/* O(1) constant-time floor picking surface replacing 93k instanced raycasts */}
      <mesh
        name={`pick-plane-${field.floorId}`}
        position={[0, datumFt + 0.09, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 5) return;
          const hit = pickNavigationNodeAtWorldXZ(
            field,
            structuralModel,
            activeModuleIds,
            e.point.x,
            e.point.z,
          );
          if (hit) {
            e.stopPropagation();
            onSelectNode(hit.id);
          }
        }}
      >
        <planeGeometry args={[buildingLength, buildingWidth]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* FAR LOD: operational bay zone colors + primary highway skeleton */}
      <group ref={farGroupRef} name={`lod-far-${field.floorId}`} visible={false}>
        {chunkData.chunks.map((chunk) => (
          <SpatialChunkFar
            key={`far-${chunk.chunkId}`}
            chunk={chunk}
            floorId={field.floorId}
            zoneOverlayMaterial={materials.zoneOverlay}
          />
        ))}
      </group>

      {/* MEDIUM LOD: corridor lanes + simplified storage/buffer footprint pads */}
      <group ref={mediumGroupRef} name={`lod-medium-${field.floorId}`}>
        {chunkData.chunks.map((chunk) => (
          <SpatialChunkMedium
            key={`med-${chunk.chunkId}`}
            chunk={chunk}
            floorId={field.floorId}
            zoneOverlayMaterial={materials.zoneOverlay}
            solidAtlasMaterial={materials.solidAtlas}
          />
        ))}
      </group>

      {/* CLOSE LOD: full DataMatrix storage barcodes, travel fiducials, intersections & hazard hatches */}
      <group ref={closeGroupRef} name={`lod-close-${field.floorId}`} visible={false}>
        {chunkData.chunks.map((chunk) => (
          <SpatialChunkClose
            key={`close-${chunk.chunkId}`}
            chunk={chunk}
            floorId={field.floorId}
            zoneOverlayMaterial={materials.zoneOverlay}
            solidAtlasMaterial={materials.solidAtlas}
          />
        ))}
      </group>

      {specializedMods.length > 0 && (
        <instancedMesh
          key={`spec-tint-${field.floorId}-${specializedMods.length}`}
          name={`specialized-tints-${field.floorId}`}
          ref={specializedTintRef}
          args={[unitPlaneGeometry, specializedTintMaterial, specializedMods.length]}
          frustumCulled
          raycast={NOOP_RAYCAST}
          renderOrder={1}
        />
      )}

      {visibility.moduleBoundaries && (
        <group name={`module-boundaries-${field.floorId}`}>
          <lineSegments geometry={moduleBoundaryGeometry} raycast={NOOP_RAYCAST}>
            <lineBasicMaterial color="#0f766e" transparent opacity={0.85} />
          </lineSegments>
          {moduleLabelBatch.count > 0 && (
            <instancedMesh
              key={`mod-labels-${field.floorId}-${moduleLabelBatch.count}`}
              name={`module-labels-${field.floorId}`}
              ref={moduleLabelsRef}
              args={[moduleLabelGeometry, moduleLabelMaterial, moduleLabelBatch.count]}
              frustumCulled
              raycast={NOOP_RAYCAST}
              renderOrder={8}
            />
          )}
        </group>
      )}

      {visibility.restrictedLocations && (
        <lineSegments geometry={pillarExclusionGeometry} raycast={NOOP_RAYCAST}>
          <lineBasicMaterial color="#dc2626" />
        </lineSegments>
      )}

      {selectedInActive && (
        <group name={`selected-node-${field.floorId}`}>
          <mesh
            position={[selectedInActive.worldX, datumFt + 0.115, selectedInActive.worldZ]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={9}
            raycast={NOOP_RAYCAST}
          >
            <planeGeometry
              args={[selectedInActive.cellWidthFt * 1.06, selectedInActive.cellDepthFt * 1.06]}
            />
            <meshBasicMaterial color="#06b6d4" transparent opacity={0.58} depthWrite={false} />
          </mesh>

          {selectedEdgeGeometry && (
            <lineSegments geometry={selectedEdgeGeometry} renderOrder={10} raycast={NOOP_RAYCAST}>
              <lineBasicMaterial color="#0891b2" />
            </lineSegments>
          )}

          {selectedNodeBadge && (
            <sprite
              position={[selectedInActive.worldX, datumFt + 11, selectedInActive.worldZ]}
              scale={[11 * selectedNodeBadge.aspect, 11, 1]}
              renderOrder={11}
              raycast={NOOP_RAYCAST}
            >
              <spriteMaterial map={selectedNodeBadge.texture} transparent depthTest={false} />
            </sprite>
          )}
        </group>
      )}
    </group>
  );
});
