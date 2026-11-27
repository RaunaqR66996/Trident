import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  ReserveSkuClass,
  ReserveStorageModel,
} from '../../reserve/reserveStorageTypes';
import { RESERVE_SKU_META } from '../../reserve/reserveStorageModel';
import {
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';

interface ReserveStorageLayerProps {
  reserveStorage: ReserveStorageModel;
  visible: boolean;
  z04Visible: boolean;
  showTrafficLanes: boolean;
  showReplenishmentFlows: boolean;
  selectedBlockId: string | null;
  onSelectBlock: (blockId: string) => void;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
}

const EMPTY_PALLET_COLOR = '#94a3b8';

/**
 * Stage 05.2.3 — GPU-instanced 3D Z04 West Reserve Storage & Replenishment subsystem.
 * Renders selective, double-deep, slow-moving, seasonal, bulk, oversized, empty pool,
 * and L00/L01/L02 replenishment buffer racks/pallets alongside separated Forklift, AMR,
 * and Pedestrian corridors and Z04->Z02 vertical/horizontal replenishment links.
 */
export const ReserveStorageLayer = memo(function ReserveStorageLayer({
  reserveStorage,
  visible,
  z04Visible,
  showTrafficLanes,
  showReplenishmentFlows,
  selectedBlockId,
  onSelectBlock,
  clippingPlanes,
  shadowsEnabled,
}: ReserveStorageLayerProps) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);

  const uprightMeshRef = useRef<THREE.InstancedMesh>(null);
  const beamMeshRef = useRef<THREE.InstancedMesh>(null);
  const palletMeshRef = useRef<THREE.InstancedMesh>(null);

  const materials = useMemo(() => {
    const mk = (
      color: string,
      opacity = 1,
      transparent = false,
      roughness = 0.6,
      metalness = 0.16
    ) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        transparent,
        opacity,
        depthWrite: !transparent,
        clippingPlanes,
        clipShadows: true,
      });

    return {
      uprightSteel: mk('#334155', 1, false, 0.45, 0.55),
      beamOrange: mk('#ea580c', 1, false, 0.5, 0.35),
      palletInstanced: mk('#ffffff', 0.94, false, 0.62, 0.1),
      vrcMast: mk('#475569', 0.92, false, 0.4, 0.65),
    };
  }, [clippingPlanes]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const geometryInstances = useMemo(() => {
    const uprights: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
    }> = [];
    const beams: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
    }> = [];
    const pallets: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      colorHex: string;
    }> = [];

    for (const block of reserveStorage.blocks) {
      const hasRackStructure = block.systemType !== 'FLOOR_BULK';

      if (hasRackStructure) {
        for (const bay of block.bays) {
          const [cx, , cz] = bay.centerWorld;
          const halfD = bay.bayDepthFt / 2;
          const halfW = bay.bayWidthFt / 2;
          const h = bay.bayHeightFt;
          const postThickness = 0.22;

          // 4 structural upright posts per bay
          const postOffsets: Array<[number, number]> = [
            [-halfD + 0.12, -halfW + 0.12],
            [halfD - 0.12, -halfW + 0.12],
            [-halfD + 0.12, halfW - 0.12],
            [halfD - 0.12, halfW - 0.12],
          ];
          for (const [ox, oz] of postOffsets) {
            uprights.push({
              x: cx + ox,
              y: h / 2,
              z: cz + oz,
              sx: postThickness,
              sy: h,
              sz: postThickness,
            });
          }

          // Front and rear horizontal load beams per level (skip floor slab L01 except rail tie)
          for (let l = 1; l < bay.levelCount; l += 1) {
            const beamY = l * bay.beamElevationStepFt + 0.2;
            if (beamY > h - 0.2) continue;
            beams.push({
              x: cx - halfD + 0.12,
              y: beamY,
              z: cz,
              sx: 0.18,
              sy: 0.32,
              sz: bay.bayWidthFt,
            });
            beams.push({
              x: cx + halfD - 0.12,
              y: beamY,
              z: cz,
              sx: 0.18,
              sy: 0.32,
              sz: bay.bayWidthFt,
            });
          }
        }
      }

      for (const pos of block.positions) {
        if (!pos.occupied) continue;
        const colorHex =
          pos.skuClass === 'EMPTY_POOL'
            ? EMPTY_PALLET_COLOR
            : RESERVE_SKU_META[pos.skuClass as ReserveSkuClass].colorHex;
        pallets.push({
          x: pos.worldX,
          y: pos.worldY,
          z: pos.worldZ,
          sx: pos.palletSizeFt[0],
          sy: pos.palletSizeFt[1],
          sz: pos.palletSizeFt[2],
          colorHex,
        });
      }
    }

    return { uprights, beams, pallets };
  }, [reserveStorage]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (uprightMeshRef.current) {
      geometryInstances.uprights.forEach((item, idx) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        uprightMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      uprightMeshRef.current.count = geometryInstances.uprights.length;
      uprightMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (beamMeshRef.current) {
      geometryInstances.beams.forEach((item, idx) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        beamMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      beamMeshRef.current.count = geometryInstances.beams.length;
      beamMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (palletMeshRef.current) {
      geometryInstances.pallets.forEach((item, idx) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        palletMeshRef.current!.setMatrixAt(idx, dummy.matrix);
        color.set(item.colorHex);
        palletMeshRef.current!.setColorAt(idx, color);
      });
      palletMeshRef.current.count = geometryInstances.pallets.length;
      palletMeshRef.current.instanceMatrix.needsUpdate = true;
      if (palletMeshRef.current.instanceColor) {
        palletMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [geometryInstances, visible, z04Visible]);

  if (!visible || !z04Visible) {
    return null;
  }

  return (
    <group name="Z04ReserveStorageSubsystem">
      {/* GPU-instanced structural rack uprights */}
      {geometryInstances.uprights.length > 0 && (
        <instancedMesh
          key={`uprights-${geometryInstances.uprights.length}`}
          ref={uprightMeshRef}
          args={[unitBox, materials.uprightSteel, geometryInstances.uprights.length]}
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {/* GPU-instanced orange load beams */}
      {geometryInstances.beams.length > 0 && (
        <instancedMesh
          key={`beams-${geometryInstances.beams.length}`}
          ref={beamMeshRef}
          args={[unitBox, materials.beamOrange, geometryInstances.beams.length]}
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {/* GPU-instanced occupied pallets colored by SKU class */}
      {geometryInstances.pallets.length > 0 && (
        <instancedMesh
          key={`pallets-${geometryInstances.pallets.length}`}
          ref={palletMeshRef}
          args={[unitBox, materials.palletInstanced, geometryInstances.pallets.length]}
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {/* Clickable storage system pads & selection outlines */}
      {reserveStorage.blocks.map((block) => {
        const isSelected = selectedBlockId === block.blockId;
        const b = block.boundsFt;
        return (
          <group key={block.blockId} name={block.blockId}>
            <mesh
              position={[block.centerWorld[0], 0.24, block.centerWorld[2]]}
              rotation={[-Math.PI / 2, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectBlock(block.blockId);
              }}
            >
              <planeGeometry args={[block.widthFt, block.lengthFt]} />
              <meshBasicMaterial
                color={block.colorHex}
                transparent
                opacity={isSelected ? 0.34 : 0.14}
                depthWrite={false}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
            <Line
              points={[
                [b.minX, 0.38, b.minZ],
                [b.maxX, 0.38, b.minZ],
                [b.maxX, 0.38, b.maxZ],
                [b.minX, 0.38, b.maxZ],
                [b.minX, 0.38, b.minZ],
              ]}
              color={isSelected ? '#0f172a' : block.colorHex}
              lineWidth={isSelected ? 3.5 : 1.5}
            />
          </group>
        );
      })}

      {/* Separated Forklift, AMR, and Pedestrian traffic corridors */}
      {showTrafficLanes &&
        reserveStorage.trafficCorridors.map((corridor) => {
          const b = corridor.boundsFt;
          return (
            <group key={corridor.corridorId} name={corridor.corridorId}>
              <mesh
                position={[corridor.centerWorld[0], corridor.centerWorld[1], corridor.centerWorld[2]]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={NOOP_RAYCAST}
              >
                <planeGeometry args={[corridor.widthFt, corridor.lengthFt]} />
                <meshBasicMaterial
                  color={corridor.colorHex}
                  transparent
                  opacity={corridor.mode === 'PEDESTRIAN' ? 0.28 : 0.18}
                  depthWrite={false}
                  clippingPlanes={clippingPlanes}
                />
              </mesh>
              <Line
                points={[
                  [b.minX, 0.32, b.minZ],
                  [b.maxX, 0.32, b.minZ],
                  [b.maxX, 0.32, b.maxZ],
                  [b.minX, 0.32, b.maxZ],
                  [b.minX, 0.32, b.minZ],
                ]}
                color={corridor.colorHex}
                lineWidth={1.6}
                dashed
                dashSize={6}
                gapSize={4}
              />
            </group>
          );
        })}

      {/* Z04 -> Z02 Replenishment Interfaces (L00, L01 +27 ft, L02 +54 ft) */}
      {showReplenishmentFlows &&
        reserveStorage.replenishmentInterfaces.map((link) => {
          const liftPoint = link.waypointsWorld[2];
          return (
            <group key={link.interfaceId} name={link.interfaceId}>
              <Line
                points={link.waypointsWorld}
                color={link.colorHex}
                lineWidth={3.2}
                dashed
                dashSize={8}
                gapSize={4}
              />
              {/* Vertical reciprocating lift tower marker for elevated L01/L02 links */}
              {link.targetElevationFt > 0 && liftPoint && (
                <mesh
                  geometry={unitBox}
                  material={materials.vrcMast}
                  position={[liftPoint[0], link.targetElevationFt / 2 + 1.5, liftPoint[2]]}
                  scale={[5.5, link.targetElevationFt + 3.0, 5.5]}
                  castShadow={shadowsEnabled}
                  raycast={NOOP_RAYCAST}
                />
              )}
            </group>
          );
        })}
    </group>
  );
});
