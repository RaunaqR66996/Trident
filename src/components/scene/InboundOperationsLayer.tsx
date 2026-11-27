import { memo, useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  InboundAssetCategory,
  InboundAssetRecord,
  InboundOperationsData,
} from '../../inbound/inboundOperationsTypes';
import {
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';

interface InboundOperationsLayerProps {
  inboundOperations: InboundOperationsData;
  visible: boolean;
  z01Visible: boolean;
  showPathways: boolean;
  showMaintenanceEnvelopes: boolean;
  selectedAssetId: string | null;
  onSelectAsset: (assetId: string) => void;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
}

const CATEGORY_COLORS: Record<InboundAssetCategory, string> = {
  receiving_dock: '#ea580c',
  trailer_unloading: '#fb923c',
  pallet_staging_lane: '#16a34a',
  loose_carton_receiving: '#0ea5e9',
  lpn_verification: '#0284c7',
  dws_system: '#2563eb',
  npi_station: '#7c3aed',
  qa_inspection: '#0d9488',
  damaged_segregation: '#dc2626',
  quarantine_discrepancy: '#be123c',
  depalletizer: '#d97706',
  empty_pallet_collector: '#ca8a04',
  induction_buffer: '#0f766e',
};

/**
 * Stage 05.2.2 — GPU-first 3D Z01 North Inbound Operations subsystem.
 * Renders docks, dock levelers, exterior trailer bays, MHE/pedestrian circulation lanes,
 * staging lanes, LPN/DWS/NPI/QA stations, depalletizers, damaged/quarantine zones,
 * L00/L01/L02 induction buffers, maintenance envelopes, and Pathways A/B/C without
 * touching Z02–Z05 geometry.
 */
export const InboundOperationsLayer = memo(function InboundOperationsLayer({
  inboundOperations,
  visible,
  z01Visible,
  showPathways,
  showMaintenanceEnvelopes,
  selectedAssetId,
  onSelectAsset,
  clippingPlanes,
  shadowsEnabled,
}: InboundOperationsLayerProps) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);

  const materials = useMemo(() => {
    const mk = (color: string, opacity = 1, transparent = false) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.62,
        metalness: 0.14,
        transparent,
        opacity,
        depthWrite: !transparent,
        clippingPlanes,
        clipShadows: true,
      });

    return {
      dockFrame: mk('#334155'),
      dockDoor: mk('#1e293b'),
      levelerPlate: mk('#94a3b8'),
      trailerShell: mk('#f1f5f9', 0.45, true),
      palletLoad: mk('#d97706'),
      palletWood: mk('#b45309'),
      conveyorBed: mk('#475569'),
      scanArch: mk('#0284c7'),
      npiHood: mk('#7c3aed'),
      qaBench: mk('#0d9488'),
      depalFrame: mk('#f59e0b'),
      quarantineCage: mk('#f43f5e', 0.35, true),
      bufferL00: mk('#16a34a', 0.72, true),
      bufferL01: mk('#0284c7', 0.72, true),
      bufferL02: mk('#7c3aed', 0.72, true),
      apronPad: mk('#cbd5e1', 0.5, true),
    };
  }, [clippingPlanes]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  if (!visible || !z01Visible) {
    return null;
  }

  const { assets, corridors, pathways, z01Bounds } = inboundOperations;

  const renderAssetGeometry = (asset: InboundAssetRecord) => {
    const b = asset.worldBounds;
    const [cx, , cz] = asset.centerWorld;
    const { lengthX, depthZ, heightY } = asset.envelopeFt;
    const isSelected = selectedAssetId === asset.id;
    const accent = CATEGORY_COLORS[asset.category];

    const handleClick = (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelectAsset(asset.id);
    };

    return (
      <group key={asset.id} name={asset.id}>
        {/* Floor footprint pad + click target */}
        <mesh
          position={[cx, 0.22, cz]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={handleClick}
        >
          <planeGeometry args={[lengthX, depthZ]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={isSelected ? 0.38 : 0.16}
            depthWrite={false}
            clippingPlanes={clippingPlanes}
          />
        </mesh>

        {/* Selection highlight or clean equipment border */}
        <Line
          points={[
            [b.minX, 0.34, b.minZ],
            [b.maxX, 0.34, b.minZ],
            [b.maxX, 0.34, b.maxZ],
            [b.minX, 0.34, b.maxZ],
            [b.minX, 0.34, b.minZ],
          ]}
          color={isSelected ? '#0f172a' : accent}
          lineWidth={isSelected ? 3.5 : 1.3}
        />

        {/* Category-specific 3D equipment geometry */}
        {asset.category === 'receiving_dock' && (
          <group>
            {/* Dock overhead door housing */}
            <mesh
              geometry={unitBox}
              material={materials.dockFrame}
              position={[cx, (asset.dockSpecs?.doorHeightFt ?? 10) / 2, b.minZ + 1.2]}
              scale={[(asset.dockSpecs?.doorWidthFt ?? 9) + 1.5, asset.dockSpecs?.doorHeightFt ?? 10, 1.4]}
              castShadow={shadowsEnabled}
              onClick={handleClick}
            />
            <mesh
              geometry={unitBox}
              material={materials.dockDoor}
              position={[cx, (asset.dockSpecs?.doorHeightFt ?? 10) * 0.52, b.minZ + 0.6]}
              scale={[asset.dockSpecs?.doorWidthFt ?? 9, asset.dockSpecs?.doorHeightFt ?? 10, 0.4]}
              onClick={handleClick}
            />
            {/* Hydraulic pit dock leveler plate inside dock apron */}
            <mesh
              geometry={unitBox}
              material={materials.levelerPlate}
              position={[cx, 0.32, b.minZ + 2 + (asset.dockSpecs?.levelerLengthFt ?? 8) / 2]}
              scale={[
                asset.dockSpecs?.levelerWidthFt ?? 7,
                0.35,
                asset.dockSpecs?.levelerLengthFt ?? 8,
              ]}
              onClick={handleClick}
            />
            {/* Exterior trailer stall stripe (North of Z01 exterior wall) */}
            <Line
              points={[
                [cx - 4.8, 0.25, z01Bounds.minZ - 2],
                [cx - 4.8, 0.25, z01Bounds.minZ - 54],
                [cx + 4.8, 0.25, z01Bounds.minZ - 54],
                [cx + 4.8, 0.25, z01Bounds.minZ - 2],
              ]}
              color="#64748b"
              lineWidth={1}
            />
            {(asset.dockSpecs?.dockNumber ?? 1) % 3 === 1 && (
              <mesh
                geometry={unitBox}
                material={materials.trailerShell}
                position={[cx, 6.8, z01Bounds.minZ - 29]}
                scale={[8.5, 13.5, 53]}
                raycast={NOOP_RAYCAST}
              />
            )}
          </group>
        )}

        {asset.category === 'trailer_unloading' && (
          <mesh
            geometry={unitBox}
            material={materials.apronPad}
            position={[cx, 0.16, cz]}
            scale={[lengthX - 2, 0.12, depthZ - 1]}
            onClick={handleClick}
          />
        )}

        {asset.category === 'pallet_staging_lane' && (
          <group>
            {[0, 1, 2].map((idx) => {
              const pz = b.minZ + ((idx + 0.5) / 3) * depthZ;
              return (
                <mesh
                  key={idx}
                  geometry={unitBox}
                  material={idx % 2 === 0 ? materials.palletLoad : materials.palletWood}
                  position={[cx, 2.2, pz]}
                  scale={[Math.min(lengthX * 0.75, 12), 4.0, Math.min(depthZ * 0.24, 4.5)]}
                  castShadow={shadowsEnabled}
                  onClick={handleClick}
                />
              );
            })}
          </group>
        )}

        {(asset.category === 'loose_carton_receiving' ||
          asset.category === 'lpn_verification' ||
          asset.category === 'dws_system') && (
          <group>
            <mesh
              geometry={unitBox}
              material={materials.conveyorBed}
              position={[cx, 1.8, cz]}
              scale={[lengthX * 0.88, 3.2, Math.min(depthZ * 0.42, 6)]}
              castShadow={shadowsEnabled}
              onClick={handleClick}
            />
            <mesh
              geometry={unitBox}
              material={materials.scanArch}
              position={[cx, heightY * 0.55, cz]}
              scale={[Math.min(lengthX * 0.28, 8), heightY * 0.65, Math.min(depthZ * 0.5, 7)]}
              castShadow={shadowsEnabled}
              onClick={handleClick}
            />
          </group>
        )}

        {(asset.category === 'npi_station' || asset.category === 'qa_inspection') && (
          <group>
            <mesh
              geometry={unitBox}
              material={asset.category === 'npi_station' ? materials.npiHood : materials.qaBench}
              position={[cx, 2.2, cz]}
              scale={[lengthX * 0.82, 3.6, depthZ * 0.55]}
              castShadow={shadowsEnabled}
              onClick={handleClick}
            />
            <mesh
              geometry={unitBox}
              material={materials.scanArch}
              position={[cx, 5.8, cz]}
              scale={[lengthX * 0.4, 3.8, 3.5]}
              onClick={handleClick}
            />
          </group>
        )}

        {asset.category === 'depalletizer' && (
          <group>
            <mesh
              geometry={unitBox}
              material={materials.depalFrame}
              position={[cx, heightY * 0.48, cz]}
              scale={[lengthX * 0.78, heightY * 0.9, depthZ * 0.72]}
              castShadow={shadowsEnabled}
              onClick={handleClick}
            />
          </group>
        )}

        {asset.category === 'empty_pallet_collector' && (
          <mesh
            geometry={unitBox}
            material={materials.palletWood}
            position={[cx, heightY * 0.42, cz]}
            scale={[lengthX * 0.72, heightY * 0.8, depthZ * 0.65]}
            castShadow={shadowsEnabled}
            onClick={handleClick}
          />
        )}

        {(asset.category === 'damaged_segregation' ||
          asset.category === 'quarantine_discrepancy') && (
          <group>
            {/* Open safety wire-mesh perimeter guarding (Stage 05.2.11.2 — no opaque solid partition box) */}
            {[
              [b.minX + 0.6, b.minZ + 0.6],
              [b.maxX - 0.6, b.minZ + 0.6],
              [b.minX + 0.6, b.maxZ - 0.6],
              [b.maxX - 0.6, b.maxZ - 0.6],
            ].map(([px, pz], idx) => (
              <mesh
                key={`post-${idx}`}
                geometry={unitBox}
                material={materials.dockFrame}
                position={[px, 4.0, pz]}
                scale={[0.45, 8.0, 0.45]}
                raycast={NOOP_RAYCAST}
              />
            ))}
            {[3.6, 7.8].map((railY, rIdx) => (
              <group key={`rail-${rIdx}`}>
                <mesh
                  geometry={unitBox}
                  material={materials.depalFrame}
                  position={[cx, railY, b.minZ + 0.6]}
                  scale={[lengthX * 0.94, 0.25, 0.25]}
                  raycast={NOOP_RAYCAST}
                />
                <mesh
                  geometry={unitBox}
                  material={materials.depalFrame}
                  position={[cx, railY, b.maxZ - 0.6]}
                  scale={[lengthX * 0.94, 0.25, 0.25]}
                  raycast={NOOP_RAYCAST}
                />
                <mesh
                  geometry={unitBox}
                  material={materials.depalFrame}
                  position={[b.minX + 0.6, railY, cz]}
                  scale={[0.25, 0.25, depthZ * 0.92]}
                  raycast={NOOP_RAYCAST}
                />
                <mesh
                  geometry={unitBox}
                  material={materials.depalFrame}
                  position={[b.maxX - 0.6, railY, cz]}
                  scale={[0.25, 0.25, depthZ * 0.92]}
                  raycast={NOOP_RAYCAST}
                />
              </group>
            ))}
          </group>
        )}

        {asset.category === 'induction_buffer' && (
          <group>
            <mesh
              geometry={unitBox}
              material={
                asset.pathwayId === 'PATH_A_L00'
                  ? materials.bufferL00
                  : asset.pathwayId === 'PATH_B_L01'
                    ? materials.bufferL01
                    : materials.bufferL02
              }
              position={[cx, 1.8, cz]}
              scale={[lengthX * 0.92, 3.2, depthZ * 0.72]}
              castShadow={shadowsEnabled}
              onClick={handleClick}
            />
            {/* Elevated conveyor / vertical spiral riser into Z02 L01 (+27 ft) and L02 (+54 ft) */}
            {asset.targetCoreFloor !== 'L00' && (
              <mesh
                geometry={unitBox}
                material={
                  asset.targetCoreFloor === 'L01' ? materials.bufferL01 : materials.bufferL02
                }
                position={[cx, heightY / 2, b.maxZ - 4]}
                scale={[14, heightY, 10]}
                castShadow={shadowsEnabled}
                onClick={handleClick}
              />
            )}
          </group>
        )}

        {/* Maintenance Clearance Envelope */}
        {showMaintenanceEnvelopes && (
          <Line
            points={[
              [asset.maintenanceEnvelopeBounds.minX, 0.45, asset.maintenanceEnvelopeBounds.minZ],
              [asset.maintenanceEnvelopeBounds.maxX, 0.45, asset.maintenanceEnvelopeBounds.minZ],
              [asset.maintenanceEnvelopeBounds.maxX, 0.45, asset.maintenanceEnvelopeBounds.maxZ],
              [asset.maintenanceEnvelopeBounds.minX, 0.45, asset.maintenanceEnvelopeBounds.maxZ],
              [asset.maintenanceEnvelopeBounds.minX, 0.45, asset.maintenanceEnvelopeBounds.minZ],
            ]}
            color="#f59e0b"
            lineWidth={1.2}
            dashed
            dashSize={4}
            gapSize={3}
          />
        )}
      </group>
    );
  };

  return (
    <group name="stage0522-inbound-operations">
      {/* MHE Forklift Highways & Pedestrian Separation Corridors */}
      {corridors.map((c) => {
        const w = c.maxX - c.minX;
        const d = c.maxZ - c.minZ;
        const cx = (c.minX + c.maxX) / 2;
        const cz = (c.minZ + c.maxZ) / 2;
        const color = c.trafficType === 'PEDESTRIAN' ? '#16a34a' : '#2563eb';
        return (
          <group key={c.id} name={c.id}>
            <mesh
              position={[cx, 0.18, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[w, d]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={c.trafficType === 'PEDESTRIAN' ? 0.25 : 0.12}
                depthWrite={false}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
            <Line
              points={[
                [c.minX, 0.24, c.minZ],
                [c.maxX, 0.24, c.minZ],
                [c.maxX, 0.24, c.maxZ],
                [c.minX, 0.24, c.maxZ],
                [c.minX, 0.24, c.minZ],
              ]}
              color={color}
              lineWidth={1}
              dashed
              dashSize={10}
              gapSize={6}
            />
          </group>
        );
      })}

      {/* Selectable Docks, Workstations, Equipment, Exception Zones & Induction Buffers */}
      {assets.map(renderAssetGeometry)}

      {/* Three Independent Receiving-to-Induction Material Pathways (A -> L00, B -> L01, C -> L02) */}
      {showPathways &&
        pathways.map((pw) => (
          <group key={pw.id} name={`pathway-${pw.code}`}>
            <Line
              points={pw.waypointsWorld.map(([x, y, z]) => [x, y, z] as [number, number, number])}
              color={pw.colorHex}
              lineWidth={3}
            />
          </group>
        ))}
    </group>
  );
});
