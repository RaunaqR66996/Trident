import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { AutomationModuleData } from '../../model/automationField';
import type {
  FloorSlabLevelData,
  ShaftReservation,
  StructuralFrameworkData,
} from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';
import {
  getSharedConcreteTexture,
  getSharedSteelDeckTexture,
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId, SlabControlState, VisibilityState } from '../../types/viewport';

interface ConcreteFloorsLayerProps {
  structuralModel: StructuralModelData;
  framework: StructuralFrameworkData;
  activeFloorIds: readonly FloorLevelId[];
  activeModules: readonly AutomationModuleData[];
  isEntireFloor: boolean;
  floorOffsets: Record<FloorLevelId, number>;
  visibility: VisibilityState;
  slabControls: SlabControlState;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
  floorOpacityOverrides?: Readonly<Partial<Record<'L01' | 'L02', number>>>;
}

function createSlabExtrudeGeometry(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  thickness: number,
  shafts: readonly ShaftReservation[],
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(minX, -maxZ);
  shape.lineTo(maxX, -maxZ);
  shape.lineTo(maxX, -minZ);
  shape.lineTo(minX, -minZ);
  shape.closePath();

  for (const s of shafts) {
    if (
      s.maxWorldX <= minX ||
      s.minWorldX >= maxX ||
      s.maxWorldZ <= minZ ||
      s.minWorldZ >= maxZ
    ) {
      continue;
    }
    const hx1 = Math.max(minX + 0.5, s.minWorldX);
    const hx2 = Math.min(maxX - 0.5, s.maxWorldX);
    const hz1 = Math.max(minZ + 0.5, s.minWorldZ);
    const hz2 = Math.min(maxZ - 0.5, s.maxWorldZ);
    if (hx2 <= hx1 || hz2 <= hz1) continue;

    const hole = new THREE.Path();
    hole.moveTo(hx1, -hz2);
    hole.lineTo(hx1, -hz1);
    hole.lineTo(hx2, -hz1);
    hole.lineTo(hx2, -hz2);
    hole.closePath();
    shape.holes.push(hole);
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    steps: 1,
  });
}

function patchIntersectsShafts(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  shafts: readonly ShaftReservation[],
): boolean {
  return shafts.some(
    (s) =>
      s.maxWorldX > minX &&
      s.minWorldX < maxX &&
      s.maxWorldZ > minZ &&
      s.minWorldZ < maxZ,
  );
}

interface ExtrudedFloorMeshProps {
  slab: FloorSlabLevelData;
  yOffset: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  shafts: readonly ShaftReservation[];
  showSlab: boolean;
  showDeck: boolean;
  concreteMaterial: THREE.MeshStandardMaterial;
  deckMaterial: THREE.MeshStandardMaterial;
  shadowsEnabled: boolean;
}

function ExtrudedFloorMesh({
  slab,
  yOffset,
  minX,
  maxX,
  minZ,
  maxZ,
  shafts,
  showSlab,
  showDeck,
  concreteMaterial,
  deckMaterial,
  shadowsEnabled,
}: ExtrudedFloorMeshProps) {
  const concreteGeom = useMemo(
    () =>
      createSlabExtrudeGeometry(minX, maxX, minZ, maxZ, slab.concreteThicknessFt, shafts),
    [minX, maxX, minZ, maxZ, slab.concreteThicknessFt, shafts],
  );
  const concreteEdges = useMemo(() => new THREE.EdgesGeometry(concreteGeom, 25), [concreteGeom]);
  const deckGeom = useMemo(
    () => createSlabExtrudeGeometry(minX, maxX, minZ, maxZ, slab.deckThicknessFt, shafts),
    [minX, maxX, minZ, maxZ, slab.deckThicknessFt, shafts],
  );

  useEffect(() => {
    return () => {
      concreteGeom.dispose();
      concreteEdges.dispose();
      deckGeom.dispose();
    };
  }, [concreteGeom, concreteEdges, deckGeom]);

  return (
    <group name={`floor-assembly-${slab.floorId}`}>
      {showDeck && slab.deckThicknessFt > 0 && (
        <mesh
          geometry={deckGeom}
          material={deckMaterial}
          position={[0, slab.deckBottomFt + yOffset, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
        />
      )}

      {showSlab && (
        <group>
          <mesh
            geometry={concreteGeom}
            material={concreteMaterial}
            position={[0, slab.concreteBottomFt + yOffset, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            castShadow={shadowsEnabled}
            receiveShadow={shadowsEnabled}
            raycast={NOOP_RAYCAST}
          />
          <lineSegments
            geometry={concreteEdges}
            position={[0, slab.concreteBottomFt + yOffset, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={NOOP_RAYCAST}
          >
            <lineBasicMaterial color="#475569" transparent opacity={0.68} />
          </lineSegments>
        </group>
      )}
    </group>
  );
}

interface InstancedSolidFloorPatchesProps {
  slab: FloorSlabLevelData;
  modules: readonly AutomationModuleData[];
  yOffset: number;
  showSlab: boolean;
  showDeck: boolean;
  unitBoxGeometry: THREE.BoxGeometry;
  concreteMaterial: THREE.MeshStandardMaterial;
  deckMaterial: THREE.MeshStandardMaterial;
  shadowsEnabled: boolean;
}

function InstancedSolidFloorPatches({
  slab,
  modules,
  yOffset,
  showSlab,
  showDeck,
  unitBoxGeometry,
  concreteMaterial,
  deckMaterial,
  shadowsEnabled,
}: InstancedSolidFloorPatchesProps) {
  const slabRef = useRef<THREE.InstancedMesh>(null);
  const deckRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (modules.length === 0) return;
    const dummy = new THREE.Object3D();

    if (slabRef.current && showSlab) {
      const ySlab = slab.concreteBottomFt + yOffset + slab.concreteThicknessFt / 2;
      for (let i = 0; i < modules.length; i++) {
        const m = modules[i];
        dummy.position.set(m.centerX, ySlab, m.centerZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(m.spanXFt, slab.concreteThicknessFt, m.spanZFt);
        dummy.updateMatrix();
        slabRef.current.setMatrixAt(i, dummy.matrix);
      }
      slabRef.current.instanceMatrix.needsUpdate = true;
      slabRef.current.computeBoundingSphere();
    }

    if (deckRef.current && showDeck && slab.deckThicknessFt > 0) {
      const yDeck = slab.deckBottomFt + yOffset + slab.deckThicknessFt / 2;
      for (let i = 0; i < modules.length; i++) {
        const m = modules[i];
        dummy.position.set(m.centerX, yDeck, m.centerZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(m.spanXFt, slab.deckThicknessFt, m.spanZFt);
        dummy.updateMatrix();
        deckRef.current.setMatrixAt(i, dummy.matrix);
      }
      deckRef.current.instanceMatrix.needsUpdate = true;
      deckRef.current.computeBoundingSphere();
    }
  }, [slab, modules, yOffset, showSlab, showDeck]);

  if (modules.length === 0) return null;

  return (
    <group name={`solid-patches-${slab.floorId}`}>
      {showDeck && slab.deckThicknessFt > 0 && (
        <instancedMesh
          key={`deck-inst-${slab.floorId}-${modules.length}`}
          ref={deckRef}
          args={[unitBoxGeometry, deckMaterial, modules.length]}
          frustumCulled
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
        />
      )}
      {showSlab && (
        <instancedMesh
          key={`slab-inst-${slab.floorId}-${modules.length}`}
          ref={slabRef}
          args={[unitBoxGeometry, concreteMaterial, modules.length]}
          frustumCulled
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
        />
      )}
    </group>
  );
}

export const ConcreteFloorsLayer = memo(function ConcreteFloorsLayer({
  structuralModel,
  framework,
  activeFloorIds,
  activeModules,
  isEntireFloor,
  floorOffsets,
  visibility,
  slabControls,
  clippingPlanes,
  shadowsEnabled,
  floorOpacityOverrides,
}: ConcreteFloorsLayerProps) {
  const { building } = structuralModel.config;

  const unitBoxGeometry = useMemo(() => getSharedUnitBox(), []);
  const concreteTexture = useMemo(() => getSharedConcreteTexture(), []);
  const deckTexture = useMemo(() => getSharedSteelDeckTexture(), []);

  const l01Opacity = floorOpacityOverrides?.L01 ?? slabControls.slabOpacity;
  const l02Opacity = floorOpacityOverrides?.L02 ?? slabControls.slabOpacity;

  const makeConcreteMat = (opacity: number) => {
    const isTrans = opacity < 0.99;
    return new THREE.MeshStandardMaterial({
      map: concreteTexture,
      color: '#dde3ea',
      roughness: 0.72,
      metalness: 0.04,
      transparent: isTrans,
      opacity,
      depthWrite: !isTrans,
      clippingPlanes,
      clipShadows: true,
      side: THREE.DoubleSide,
    });
  };

  const makeDeckMat = (opacity: number) => {
    const isTrans = opacity < 0.99;
    return new THREE.MeshStandardMaterial({
      map: deckTexture,
      color: '#8894a6',
      roughness: 0.45,
      metalness: 0.52,
      transparent: isTrans,
      opacity,
      depthWrite: !isTrans,
      clippingPlanes,
      clipShadows: true,
      side: THREE.DoubleSide,
    });
  };

  const l01ConcreteMat = useMemo(
    () => makeConcreteMat(l01Opacity),
    [concreteTexture, l01Opacity, clippingPlanes],
  );
  const l02ConcreteMat = useMemo(
    () => makeConcreteMat(l02Opacity),
    [concreteTexture, l02Opacity, clippingPlanes],
  );
  const l01DeckMat = useMemo(
    () => makeDeckMat(l01Opacity),
    [deckTexture, l01Opacity, clippingPlanes],
  );
  const l02DeckMat = useMemo(
    () => makeDeckMat(l02Opacity),
    [deckTexture, l02Opacity, clippingPlanes],
  );

  useEffect(() => {
    return () => {
      l01ConcreteMat.dispose();
      l02ConcreteMat.dispose();
      l01DeckMat.dispose();
      l02DeckMat.dispose();
    };
  }, [l01ConcreteMat, l02ConcreteMat, l01DeckMat, l02DeckMat]);

  const l01Slab = framework.floorSlabs.find((s) => s.floorId === 'L01');
  const l02Slab = framework.floorSlabs.find((s) => s.floorId === 'L02');
  const l01Shafts = useMemo(
    () => framework.shafts.filter((s) => s.floorId === 'L01'),
    [framework.shafts],
  );
  const l02Shafts = useMemo(
    () => framework.shafts.filter((s) => s.floorId === 'L02'),
    [framework.shafts],
  );

  const l01Partition = useMemo(() => {
    const extruded: AutomationModuleData[] = [];
    const solid: AutomationModuleData[] = [];
    for (const m of activeModules) {
      if (patchIntersectsShafts(m.minWorldX, m.maxWorldX, m.minWorldZ, m.maxWorldZ, l01Shafts)) {
        extruded.push(m);
      } else {
        solid.push(m);
      }
    }
    return { extruded, solid };
  }, [activeModules, l01Shafts]);

  const l02Partition = useMemo(() => {
    const extruded: AutomationModuleData[] = [];
    const solid: AutomationModuleData[] = [];
    for (const m of activeModules) {
      if (patchIntersectsShafts(m.minWorldX, m.maxWorldX, m.minWorldZ, m.maxWorldZ, l02Shafts)) {
        extruded.push(m);
      } else {
        solid.push(m);
      }
    }
    return { extruded, solid };
  }, [activeModules, l02Shafts]);

  const showDeckGlobal = visibility.steelDecking && slabControls.showSteelDecking;

  return (
    <group name="elevated-concrete-floors">
      {l01Slab && activeFloorIds.includes('L01') && (
        isEntireFloor ? (
          <ExtrudedFloorMesh
            slab={l01Slab}
            yOffset={floorOffsets.L01}
            minX={-building.lengthFt / 2}
            maxX={building.lengthFt / 2}
            minZ={-building.widthFt / 2}
            maxZ={building.widthFt / 2}
            shafts={l01Shafts}
            showSlab={visibility.concreteSlabs && slabControls.showFirstFloorSlab}
            showDeck={showDeckGlobal}
            concreteMaterial={l01ConcreteMat}
            deckMaterial={l01DeckMat}
            shadowsEnabled={shadowsEnabled}
          />
        ) : (
          <>
            <InstancedSolidFloorPatches
              slab={l01Slab}
              modules={l01Partition.solid}
              yOffset={floorOffsets.L01}
              showSlab={visibility.concreteSlabs && slabControls.showFirstFloorSlab}
              showDeck={showDeckGlobal}
              unitBoxGeometry={unitBoxGeometry}
              concreteMaterial={l01ConcreteMat}
              deckMaterial={l01DeckMat}
              shadowsEnabled={shadowsEnabled}
            />
            {l01Partition.extruded.map((m) => (
              <ExtrudedFloorMesh
                key={`L01-${m.moduleId}`}
                slab={l01Slab}
                yOffset={floorOffsets.L01}
                minX={m.minWorldX}
                maxX={m.maxWorldX}
                minZ={m.minWorldZ}
                maxZ={m.maxWorldZ}
                shafts={l01Shafts}
                showSlab={visibility.concreteSlabs && slabControls.showFirstFloorSlab}
                showDeck={showDeckGlobal}
                concreteMaterial={l01ConcreteMat}
                deckMaterial={l01DeckMat}
                shadowsEnabled={shadowsEnabled}
              />
            ))}
          </>
        )
      )}

      {l02Slab && activeFloorIds.includes('L02') && (
        isEntireFloor ? (
          <ExtrudedFloorMesh
            slab={l02Slab}
            yOffset={floorOffsets.L02}
            minX={-building.lengthFt / 2}
            maxX={building.lengthFt / 2}
            minZ={-building.widthFt / 2}
            maxZ={building.widthFt / 2}
            shafts={l02Shafts}
            showSlab={visibility.concreteSlabs && slabControls.showSecondFloorSlab}
            showDeck={showDeckGlobal}
            concreteMaterial={l02ConcreteMat}
            deckMaterial={l02DeckMat}
            shadowsEnabled={shadowsEnabled}
          />
        ) : (
          <>
            <InstancedSolidFloorPatches
              slab={l02Slab}
              modules={l02Partition.solid}
              yOffset={floorOffsets.L02}
              showSlab={visibility.concreteSlabs && slabControls.showSecondFloorSlab}
              showDeck={showDeckGlobal}
              unitBoxGeometry={unitBoxGeometry}
              concreteMaterial={l02ConcreteMat}
              deckMaterial={l02DeckMat}
              shadowsEnabled={shadowsEnabled}
            />
            {l02Partition.extruded.map((m) => (
              <ExtrudedFloorMesh
                key={`L02-${m.moduleId}`}
                slab={l02Slab}
                yOffset={floorOffsets.L02}
                minX={m.minWorldX}
                maxX={m.maxWorldX}
                minZ={m.minWorldZ}
                maxZ={m.maxWorldZ}
                shafts={l02Shafts}
                showSlab={visibility.concreteSlabs && slabControls.showSecondFloorSlab}
                showDeck={showDeckGlobal}
                concreteMaterial={l02ConcreteMat}
                deckMaterial={l02DeckMat}
                shadowsEnabled={shadowsEnabled}
              />
            ))}
          </>
        )
      )}
    </group>
  );
});
