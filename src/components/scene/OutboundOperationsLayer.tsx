import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  OutboundOperationsData,
  OutboundStreamId,
} from '../../outbound/outboundOperationsTypes';
import {
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';

interface OutboundOperationsLayerProps {
  outboundOperations: OutboundOperationsData;
  visible: boolean;
  z03Visible: boolean;
  showStreams: boolean;
  showExceptions: boolean;
  selectedAssetId: string | null;
  onSelectAsset: (assetId: string) => void;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
}

const STREAM_ACCENT: Record<OutboundStreamId, string> = {
  STREAM_A_PALLET: '#16a34a',
  STREAM_B_CASE_LTL: '#0284c7',
  STREAM_C_EACH_PARCEL: '#7c3aed',
  EXCEPTION_HANDLING: '#dc2626',
};

/**
 * Stage 05.2.4 — GPU-instanced 3D Z03 South Outbound Fulfillment & Shipping subsystem.
 * Renders Stream A (L00 Full Pallet -> FTL), Stream B (L01 Case -> LTL), and
 * Stream C (L02 Each -> Parcel), carrier/staging/buffer lanes, configurable docks,
 * MHE/pedestrian circulation corridors, and 5 exception diversion pathways.
 */
export const OutboundOperationsLayer = memo(function OutboundOperationsLayer({
  outboundOperations,
  visible,
  z03Visible,
  showStreams,
  showExceptions,
  selectedAssetId,
  onSelectAsset,
  clippingPlanes,
  shadowsEnabled,
}: OutboundOperationsLayerProps) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const equipMeshRef = useRef<THREE.InstancedMesh>(null);
  const dockDoorMeshRef = useRef<THREE.InstancedMesh>(null);

  const materials = useMemo(() => {
    const mk = (color: string, opacity = 1, transparent = false) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.56,
        metalness: 0.16,
        transparent,
        opacity,
        depthWrite: !transparent,
        clippingPlanes,
        clipShadows: true,
      });

    return {
      equipBody: mk('#ffffff', 0.92, false),
      dockFrame: mk('#1e293b', 1, false),
    };
  }, [clippingPlanes]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const instances = useMemo(() => {
    const equips: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      colorHex: string;
    }> = [];
    const dockFrames: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
    }> = [];

    for (const asset of outboundOperations.assets) {
      const [cx, , cz] = asset.centerWorld;
      const b = asset.worldBounds;
      if (asset.category === 'outbound_dock_door') {
        dockFrames.push({
          x: cx,
          y: 5.5,
          z: b.maxZ - 0.9,
          sx: Math.min(10.5, asset.envelopeFt.lengthX * 0.72),
          sy: 11.0,
          sz: 1.5,
        });
        equips.push({
          x: cx,
          y: 0.55,
          z: cz - 1.5,
          sx: Math.min(8.0, asset.envelopeFt.lengthX * 0.58),
          sy: 1.1,
          sz: Math.max(4.0, asset.envelopeFt.depthZ * 0.55),
          colorHex: STREAM_ACCENT[asset.streamId],
        });
      } else {
        const bodyH =
          asset.category === 'shipment_buffer' ||
          asset.category === 'carrier_lane' ||
          asset.category.endsWith('_staging')
            ? 2.2
            : Math.min(asset.envelopeFt.heightY, 12.0);
        equips.push({
          x: cx,
          y: bodyH / 2 + 0.2,
          z: cz,
          sx: Math.max(3.5, asset.envelopeFt.lengthX * 0.84),
          sy: bodyH,
          sz: Math.max(3.5, asset.envelopeFt.depthZ * 0.76),
          colorHex: STREAM_ACCENT[asset.streamId],
        });

        // Vertical spiral / decline mast indicator for elevated L01 (+27 ft) & L02 (+54 ft) discharges
        if (asset.sourceCoreFloor === 'L01' || asset.sourceCoreFloor === 'L02') {
          const mastH = asset.sourceCoreFloor === 'L02' ? 32 : 24;
          equips.push({
            x: cx,
            y: mastH / 2,
            z: b.minZ + 3.0,
            sx: 5.5,
            sy: mastH,
            sz: 5.5,
            colorHex: STREAM_ACCENT[asset.streamId],
          });
        }
      }
    }

    return { equips, dockFrames };
  }, [outboundOperations]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (equipMeshRef.current) {
      instances.equips.forEach((item, idx) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        equipMeshRef.current!.setMatrixAt(idx, dummy.matrix);
        color.set(item.colorHex);
        equipMeshRef.current!.setColorAt(idx, color);
      });
      equipMeshRef.current.count = instances.equips.length;
      equipMeshRef.current.instanceMatrix.needsUpdate = true;
      if (equipMeshRef.current.instanceColor) {
        equipMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (dockDoorMeshRef.current) {
      instances.dockFrames.forEach((item, idx) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.scale.set(item.sx, item.sy, item.sz);
        dummy.updateMatrix();
        dockDoorMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      dockDoorMeshRef.current.count = instances.dockFrames.length;
      dockDoorMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [instances, visible, z03Visible]);

  if (!visible || !z03Visible) {
    return null;
  }

  return (
    <group name="Z03OutboundFulfillmentSubsystem">
      {instances.equips.length > 0 && (
        <instancedMesh
          key={`out-eq-${instances.equips.length}`}
          ref={equipMeshRef}
          args={[unitBox, materials.equipBody, instances.equips.length]}
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {instances.dockFrames.length > 0 && (
        <instancedMesh
          key={`out-dock-${instances.dockFrames.length}`}
          ref={dockDoorMeshRef}
          args={[unitBox, materials.dockFrame, instances.dockFrames.length]}
          castShadow={shadowsEnabled}
          receiveShadow={shadowsEnabled}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {/* Separated MHE & Pedestrian Corridors */}
      {outboundOperations.corridors.map((corr) => {
        const b = corr.boundsFt;
        const cx = (b.minX + b.maxX) / 2;
        const cz = (b.minZ + b.maxZ) / 2;
        const colorHex = corr.trafficType === 'PEDESTRIAN' ? '#22c55e' : '#f59e0b';
        return (
          <group key={corr.id} name={corr.id}>
            <mesh
              position={[cx, 0.18, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[corr.widthFt, corr.lengthFt]} />
              <meshBasicMaterial
                color={colorHex}
                transparent
                opacity={corr.trafficType === 'PEDESTRIAN' ? 0.25 : 0.16}
                depthWrite={false}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
          </group>
        );
      })}

      {/* Clickable Asset Footprint Pads & Selection Borders */}
      {outboundOperations.assets.map((asset) => {
        const b = asset.worldBounds;
        const isSelected = selectedAssetId === asset.id;
        const accent = STREAM_ACCENT[asset.streamId];
        return (
          <group key={asset.id} name={asset.id}>
            <mesh
              position={[asset.centerWorld[0], 0.24, asset.centerWorld[2]]}
              rotation={[-Math.PI / 2, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectAsset(asset.id);
              }}
            >
              <planeGeometry args={[asset.envelopeFt.lengthX, asset.envelopeFt.depthZ]} />
              <meshBasicMaterial
                color={accent}
                transparent
                opacity={isSelected ? 0.42 : 0.14}
                depthWrite={false}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
            <Line
              points={[
                [b.minX, 0.36, b.minZ],
                [b.maxX, 0.36, b.minZ],
                [b.maxX, 0.36, b.maxZ],
                [b.minX, 0.36, b.maxZ],
                [b.minX, 0.36, b.minZ],
              ]}
              color={isSelected ? '#0f172a' : accent}
              lineWidth={isSelected ? 3.5 : 1.3}
            />
          </group>
        );
      })}

      {/* Stream A/B/C Fulfillment Flow Pathways */}
      {showStreams &&
        outboundOperations.streams.map((stream) => (
          <Line
            key={stream.id}
            points={stream.waypointsWorld as [number, number, number][]}
            color={stream.colorHex}
            lineWidth={3.0}
          />
        ))}

      {/* 5 Exception Diversion Pathways -> EXC-W / EXC-E */}
      {showExceptions &&
        outboundOperations.exceptionPaths.map((exc) => (
          <Line
            key={exc.type}
            points={exc.waypointsWorld as [number, number, number][]}
            color={exc.colorHex}
            lineWidth={2.4}
            dashed
            dashSize={6}
            gapSize={4}
          />
        ))}
    </group>
  );
});
