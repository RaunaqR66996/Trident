import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import {
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId } from '../../types/viewport';
import type { VerticalTransportModel } from '../../vertical/verticalTransportTypes';

interface VerticalTransportLayerProps {
  verticalTransport: VerticalTransportModel;
  floorOffsets: Record<FloorLevelId, number>;
  visible: boolean;
  z02Visible: boolean;
  showMaintenanceEnvelopes: boolean;
  selectedAssetId: string | null;
  onSelectAsset: (assetId: string) => void;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
}

/**
 * Stage 05.2.5 — GPU-instanced Vertical Material Transportation Layer (L00 / L01 / L02).
 * Renders aligned lift shafts, carriage platforms, slab penetration collars, horizontal transfer
 * conveyors, and optional maintenance envelopes strictly inside Z02 structural bays.
 */
export const VerticalTransportLayer = memo(function VerticalTransportLayer({
  verticalTransport,
  floorOffsets,
  visible,
  z02Visible,
  showMaintenanceEnvelopes,
  selectedAssetId,
  onSelectAsset,
  clippingPlanes,
  shadowsEnabled,
}: VerticalTransportLayerProps) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const solidMeshRef = useRef<THREE.InstancedMesh>(null);
  const shaftFrameMeshRef = useRef<THREE.InstancedMesh>(null);

  const materials = useMemo(() => {
    const mk = (color: string, opacity = 1, transparent = false) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.5,
        metalness: 0.24,
        transparent,
        opacity,
        depthWrite: !transparent,
        clippingPlanes,
        clipShadows: true,
      });

    return {
      coloredUnits: mk('#ffffff', 0.94, false),
      shaftEnclosure: mk('#64748b', 0.24, true),
    };
  }, [clippingPlanes]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const instances = useMemo(() => {
    const solids: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      colorHex: string;
    }> = [];
    const shaftEnclosures: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
    }> = [];

    for (const asset of verticalTransport.assets) {
      const b = asset.shaftBounds;
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const sx = b.maxX - b.minX;
      const sz = b.maxZ - b.minZ;
      const activeColor = asset.isOfflineInScenario ? '#ef4444' : asset.colorHex;

      if (asset.equipmentType === 'transfer_conveyor') {
        const yOff =
          asset.originFloor === 'L01'
            ? floorOffsets.L01
            : asset.originFloor === 'L02'
              ? floorOffsets.L02
              : 0;
        solids.push({
          x: cx,
          y: b.minY + yOff + 2.2,
          z: cz,
          sx,
          sy: 1.4,
          sz,
          colorHex: activeColor,
        });
        continue;
      }

      const maxServedOff = Math.max(
        ...asset.floorOpenings.map((o) =>
          o.floorId === 'L01'
            ? floorOffsets.L01
            : o.floorId === 'L02'
              ? floorOffsets.L02
              : 0
        )
      );
      const towerMinY = b.minY;
      const towerMaxY = b.maxY + maxServedOff;
      const towerH = Math.max(8, towerMaxY - towerMinY);

      // Semi-transparent full vertical shaft enclosure
      shaftEnclosures.push({
        x: cx,
        y: towerMinY + towerH / 2,
        z: cz,
        sx,
        sy: towerH,
        sz,
      });

      // Equipment carriage / structural guide core
      const carriageY =
        asset.flowDirection === 'INBOUND_UP'
          ? towerMinY + towerH * 0.42
          : asset.flowDirection === 'OUTBOUND_DOWN'
            ? towerMinY + towerH * 0.62
            : towerMinY + towerH * 0.5;
      solids.push({
        x: cx,
        y: carriageY,
        z: cz,
        sx: sx * 0.78,
        sy: 5.5,
        sz: sz * 0.78,
        colorHex: activeColor,
      });

      // Floor penetration collar frames at each served level
      for (const op of asset.floorOpenings) {
        const opOff =
          op.floorId === 'L01'
            ? floorOffsets.L01
            : op.floorId === 'L02'
              ? floorOffsets.L02
              : 0;
        solids.push({
          x: cx,
          y: op.elevationFt + opOff + 0.35,
          z: cz,
          sx: sx + 1.0,
          sy: 0.7,
          sz: sz + 1.0,
          colorHex: '#334155',
        });
      }
    }

    return { solids, shaftEnclosures };
  }, [verticalTransport, floorOffsets]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (solidMeshRef.current) {
      instances.solids.forEach((item, idx) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        solidMeshRef.current!.setMatrixAt(idx, dummy.matrix);
        color.set(item.colorHex);
        solidMeshRef.current!.setColorAt(idx, color);
      });
      solidMeshRef.current.count = instances.solids.length;
      solidMeshRef.current.instanceMatrix.needsUpdate = true;
      if (solidMeshRef.current.instanceColor) {
        solidMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (shaftFrameMeshRef.current) {
      instances.shaftEnclosures.forEach((item, idx) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        shaftFrameMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      shaftFrameMeshRef.current.count = instances.shaftEnclosures.length;
      shaftFrameMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [instances, visible, z02Visible]);

  if (!visible || !z02Visible) {
    return null;
  }

  return (
    <group name="VerticalMaterialTransportLayer">
      {instances.solids.length > 0 && (
        <instancedMesh
          key={`vmt-solids-${instances.solids.length}`}
          ref={solidMeshRef}
          args={[unitBox, materials.coloredUnits, instances.solids.length]}
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {instances.shaftEnclosures.length > 0 && (
        <instancedMesh
          key={`vmt-shafts-${instances.shaftEnclosures.length}`}
          ref={shaftFrameMeshRef}
          args={[unitBox, materials.shaftEnclosure, instances.shaftEnclosures.length]}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {/* Selectable hit pads & optional maintenance clearance envelopes */}
      {verticalTransport.assets.map((asset) => {
        const b = asset.shaftBounds;
        const m = asset.maintenanceEnvelopeBounds;
        const cx = (b.minX + b.maxX) / 2;
        const cz = (b.minZ + b.maxZ) / 2;
        const isSelected = selectedAssetId === asset.equipmentId;
        const accent = asset.isOfflineInScenario ? '#ef4444' : asset.colorHex;
        const baseOffsetY =
          asset.originFloor === 'L01'
            ? floorOffsets.L01
            : asset.originFloor === 'L02'
              ? floorOffsets.L02
              : 0;
        const hitY = b.minY + baseOffsetY + 0.55;

        return (
          <group key={asset.equipmentId} name={asset.equipmentId}>
            <mesh
              position={[cx, hitY, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectAsset(asset.equipmentId);
              }}
            >
              <planeGeometry args={[b.maxX - b.minX, b.maxZ - b.minZ]} />
              <meshBasicMaterial
                color={accent}
                transparent
                opacity={isSelected ? 0.5 : 0.2}
                depthWrite={false}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
            <Line
              points={[
                [b.minX, hitY + 0.08, b.minZ],
                [b.maxX, hitY + 0.08, b.minZ],
                [b.maxX, hitY + 0.08, b.maxZ],
                [b.minX, hitY + 0.08, b.maxZ],
                [b.minX, hitY + 0.08, b.minZ],
              ]}
              color={isSelected ? '#0f172a' : accent}
              lineWidth={isSelected ? 3.5 : 1.6}
            />

            {showMaintenanceEnvelopes && (
              <Line
                points={[
                  [m.minX, hitY + 0.04, m.minZ],
                  [m.maxX, hitY + 0.04, m.minZ],
                  [m.maxX, hitY + 0.04, m.maxZ],
                  [m.minX, hitY + 0.04, m.maxZ],
                  [m.minX, hitY + 0.04, m.minZ],
                ]}
                color="#f59e0b"
                lineWidth={1.3}
                dashed
                dashSize={2.5}
                gapSize={2}
              />
            )}
          </group>
        );
      })}
    </group>
  );
});
