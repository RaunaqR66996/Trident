import { memo, useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  MacroZoneSelection,
  MasterFacilityData,
  PrimaryZoneDefinition,
  PrimaryZoneId,
  ZoneVisibilityMap,
} from '../../facility/masterFacilityTypes';
import { formatFeetInches } from '../../model/structuralModel';
import {
  getSharedConcreteTexture,
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import {
  createCompassRoseTexture,
  createDimensionLabelTexture,
} from './textureUtils';

interface MasterFacilityEnvelopeLayerProps {
  masterFacility: MasterFacilityData;
  zoneVisibility: ZoneVisibilityMap;
  selectedMacroZone: MacroZoneSelection;
  onSelectMacroZone: (zoneId: PrimaryZoneId) => void;
  showGroundSlab: boolean;
  slabOpacity: number;
  showExteriorWalls: boolean;
  showInteriorWalls: boolean;
  showRoofs: boolean;
  showDimensions: boolean;
  showOrientationIndicator: boolean;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
}

/**
 * Renders the Stage 05.2.1 expanded distribution center wings (Z01, Z03, Z04, Z05),
 * zone floor plates/foundations, Z05 mezzanine, exterior walls, interior separation interfaces,
 * toggleable roofs, facility-wide dimensions, and the 3D North orientation compass.
 * Z02 structural columns, beams, racks, AMRs, and slabs remain owned untouched by their original layers.
 */
export const MasterFacilityEnvelopeLayer = memo(function MasterFacilityEnvelopeLayer({
  masterFacility,
  zoneVisibility,
  selectedMacroZone,
  onSelectMacroZone,
  showGroundSlab,
  slabOpacity,
  showExteriorWalls,
  showInteriorWalls,
  showRoofs,
  showDimensions,
  showOrientationIndicator,
  clippingPlanes,
  shadowsEnabled,
}: MasterFacilityEnvelopeLayerProps) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const concreteTex = useMemo(() => getSharedConcreteTexture(), []);
  const { assumptions, bounds, coordinateSystem, zones, interfaces } = masterFacility;

  const isTransparent = slabOpacity < 0.99;

  const wingSlabMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: '#dde3ec',
        roughness: 0.78,
        metalness: 0.03,
        transparent: isTransparent,
        opacity: slabOpacity,
        depthWrite: !isTransparent,
        clippingPlanes,
        clipShadows: true,
      }),
    [concreteTex, isTransparent, slabOpacity, clippingPlanes],
  );

  const wingFoundationMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#b6bfc9',
        roughness: 0.9,
        metalness: 0.02,
        clippingPlanes,
        clipShadows: true,
      }),
    [clippingPlanes],
  );

  const exteriorWallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.65,
        metalness: 0.08,
        transparent: true,
        opacity: 0.72,
        depthWrite: true,
        clippingPlanes,
        clipShadows: true,
      }),
    [clippingPlanes],
  );

  const interfaceWallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.58,
        metalness: 0.25,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        clippingPlanes,
      }),
    [clippingPlanes],
  );

  const roofMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.55,
        metalness: 0.12,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        side: THREE.DoubleSide,
        clippingPlanes,
      }),
    [clippingPlanes],
  );

  useEffect(() => {
    return () => {
      wingSlabMat.dispose();
      wingFoundationMat.dispose();
      exteriorWallMat.dispose();
      interfaceWallMat.dispose();
      roofMat.dispose();
    };
  }, [wingSlabMat, wingFoundationMat, exteriorWallMat, interfaceWallMat, roofMat]);

  const compassTexture = useMemo(() => createCompassRoseTexture(), []);
  const dimTextures = useMemo(() => {
    const z01 = masterFacility.zoneById.Z01;
    const z03 = masterFacility.zoneById.Z03;
    const z04 = masterFacility.zoneById.Z04;
    const z05 = masterFacility.zoneById.Z05;
    return {
      totalLength: createDimensionLabelTexture(
        formatFeetInches(coordinateSystem.totalLengthFt),
        `FACILITY TOTAL LENGTH (${coordinateSystem.totalLengthFt.toLocaleString()} ft)`,
      ),
      totalWidth: createDimensionLabelTexture(
        formatFeetInches(coordinateSystem.totalWidthFt),
        `FACILITY TOTAL WIDTH (${coordinateSystem.totalWidthFt.toLocaleString()} ft)`,
      ),
      northDepth: createDimensionLabelTexture(
        formatFeetInches(z01.widthZFt),
        'Z01 NORTH INBOUND',
      ),
      southDepth: createDimensionLabelTexture(
        formatFeetInches(z03.widthZFt),
        'Z03 SOUTH OUTBOUND',
      ),
      westWidth: createDimensionLabelTexture(
        formatFeetInches(z04.lengthXFt),
        'Z04 WEST RESERVE',
      ),
      eastWidth: createDimensionLabelTexture(
        formatFeetInches(z05.lengthXFt),
        'Z05 EAST ADMIN',
      ),
    };
  }, [
    coordinateSystem.totalLengthFt,
    coordinateSystem.totalWidthFt,
    masterFacility.zoneById,
  ]);

  const zoneBadgeTextures = useMemo(() => {
    const map = new Map<PrimaryZoneId, { texture: THREE.CanvasTexture; aspect: number }>();
    for (const z of zones) {
      map.set(
        z.zoneId,
        createDimensionLabelTexture(
          `${z.shortCode} · ${z.name.toUpperCase()}`,
          `${z.lengthXFt}×${z.widthZFt} ft · CLR ${z.clearHeightFt} ft · ${z.areaMetrics.grossAreaSqFt.toLocaleString()} sq ft`,
        ),
      );
    }
    return map;
  }, [zones]);

  useEffect(() => {
    return () => {
      compassTexture.dispose();
      Object.values(dimTextures).forEach((d) => d.texture.dispose());
      zoneBadgeTextures.forEach((d) => d.texture.dispose());
    };
  }, [compassTexture, dimTextures, zoneBadgeTextures]);

  // Dimension line segments outside overall facility bounds
  const facilityDimPoints = useMemo(() => {
    const y = 0.16;
    const pad = 112;
    const zSouth = bounds.maxZ + pad;
    const xEast = bounds.maxX + pad;
    const tick = 8;
    const pts: Array<[number, number, number]> = [];
    const add = (x1: number, z1: number, x2: number, z2: number) => {
      pts.push([x1, y, z1], [x2, y, z2]);
    };

    // Overall E-W length line (South of Z03)
    add(bounds.minX, zSouth, bounds.maxX, zSouth);
    add(bounds.minX, bounds.maxZ + 8, bounds.minX, zSouth + 10);
    add(bounds.maxX, bounds.maxZ + 8, bounds.maxX, zSouth + 10);
    add(bounds.minX - tick, zSouth + tick, bounds.minX + tick, zSouth - tick);
    add(bounds.maxX - tick, zSouth + tick, bounds.maxX + tick, zSouth - tick);

    // Overall N-S width line (East of Z05)
    add(xEast, bounds.minZ, xEast, bounds.maxZ);
    add(bounds.maxX + 8, bounds.minZ, xEast + 10, bounds.minZ);
    add(bounds.maxX + 8, bounds.maxZ, xEast + 10, bounds.maxZ);
    add(xEast - tick, bounds.minZ - tick, xEast + tick, bounds.minZ + tick);
    add(xEast - tick, bounds.maxZ - tick, xEast + tick, bounds.maxZ + tick);

    return pts;
  }, [bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ]);

  const slabCenterY = -assumptions.slabThicknessFt / 2;
  const foundationCenterY = -assumptions.slabThicknessFt - assumptions.foundationDepthFt / 2;
  const wallT = assumptions.exteriorWallThicknessFt;

  const renderZoneWing = (z: PrimaryZoneDefinition) => {
    if (!zoneVisibility[z.zoneId]) return null;
    const b = z.worldBounds;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const lx = b.maxX - b.minX;
    const wz = b.maxZ - b.minZ;
    const isSelected = selectedMacroZone === z.zoneId;
    const badge = zoneBadgeTextures.get(z.zoneId);

    // Exterior perimeter wall segments belonging to this zone
    const renderExteriorWallsForZone = () => {
      if (!showExteriorWalls) return null;
      const h = z.roofTopElevationFt;
      const wallY = h / 2;
      const walls: Array<{
        key: string;
        px: number;
        pz: number;
        sx: number;
        sz: number;
        hasDockApron?: boolean;
      }> = [];

      if (z.zoneId === 'Z01') {
        walls.push({ key: 'N', px: cx, pz: b.minZ + wallT / 2, sx: lx, sz: wallT, hasDockApron: true });
      } else if (z.zoneId === 'Z03') {
        walls.push({ key: 'S', px: cx, pz: b.maxZ - wallT / 2, sx: lx, sz: wallT, hasDockApron: true });
      } else if (z.zoneId === 'Z04') {
        walls.push({ key: 'N', px: cx, pz: b.minZ + wallT / 2, sx: lx, sz: wallT });
        walls.push({ key: 'S', px: cx, pz: b.maxZ - wallT / 2, sx: lx, sz: wallT });
        walls.push({ key: 'W', px: b.minX + wallT / 2, pz: cz, sx: wallT, sz: wz });
      } else if (z.zoneId === 'Z05') {
        walls.push({ key: 'N', px: cx, pz: b.minZ + wallT / 2, sx: lx, sz: wallT });
        walls.push({ key: 'S', px: cx, pz: b.maxZ - wallT / 2, sx: lx, sz: wallT });
        walls.push({ key: 'E', px: b.maxX - wallT / 2, pz: cz, sx: wallT, sz: wz });
      }

      return (
        <group name={`ext-walls-${z.zoneId}`}>
          {walls.map((w) => (
            <group key={w.key}>
              <mesh
                geometry={unitBox}
                material={exteriorWallMat}
                position={[w.px, wallY, w.pz]}
                scale={[w.sx, h, w.sz]}
                castShadow={shadowsEnabled}
                receiveShadow={shadowsEnabled}
                raycast={NOOP_RAYCAST}
              />
              {/* Parapet coping stripe */}
              <mesh
                geometry={unitBox}
                position={[w.px, h + 0.35, w.pz]}
                scale={[w.sx + 0.4, 0.7, w.sz + 0.4]}
                raycast={NOOP_RAYCAST}
              >
                <meshStandardMaterial color={z.accentHex} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      );
    };

    const z05SecondFloor = z.zoneId === 'Z05' ? z.floors[1] : undefined;

    return (
      <group key={z.uniqueId} name={`macro-zone-${z.zoneId}`}>
        {/* Non-core wings render their own foundation & concrete ground slab */}
        {!z.isAutomationCore && (
          <>
            <mesh
              geometry={unitBox}
              material={wingFoundationMat}
              position={[cx, foundationCenterY, cz]}
              scale={[lx + assumptions.foundationOverhangFt, assumptions.foundationDepthFt, wz + assumptions.foundationOverhangFt]}
              receiveShadow={shadowsEnabled}
              raycast={NOOP_RAYCAST}
            />
            {showGroundSlab && (
              <mesh
                geometry={unitBox}
                material={wingSlabMat}
                position={[cx, slabCenterY, cz]}
                scale={[lx, assumptions.slabThicknessFt, wz]}
                receiveShadow={shadowsEnabled}
                raycast={NOOP_RAYCAST}
              />
            )}
          </>
        )}

        {/* Z05 East Admin Level 1 mezzanine floor slab */}
        {z05SecondFloor && (
          <mesh
            geometry={unitBox}
            position={[cx, z05SecondFloor.elevationFt - 0.5, cz]}
            scale={[lx - 2, 1.0, wz - 2]}
            receiveShadow={shadowsEnabled}
            raycast={NOOP_RAYCAST}
          >
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.7}
              transparent
              opacity={0.78}
              clippingPlanes={clippingPlanes}
            />
          </mesh>
        )}

        {/* Clickable Zone Floor Overlay + Perimeter Accent Border */}
        <mesh
          position={[cx, z.isAutomationCore ? 0.06 : 0.14, cz]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectMacroZone(z.zoneId);
          }}
        >
          <planeGeometry args={[lx - 3, wz - 3]} />
          <meshBasicMaterial
            color={z.colorHex}
            transparent
            opacity={isSelected ? 0.28 : z.isAutomationCore ? 0.0 : 0.22}
            depthWrite={false}
            clippingPlanes={clippingPlanes}
          />
        </mesh>

        <Line
          points={[
            [b.minX + 1.5, 0.26, b.minZ + 1.5],
            [b.maxX - 1.5, 0.26, b.minZ + 1.5],
            [b.maxX - 1.5, 0.26, b.maxZ - 1.5],
            [b.minX + 1.5, 0.26, b.maxZ - 1.5],
            [b.minX + 1.5, 0.26, b.minZ + 1.5],
          ]}
          color={isSelected ? '#0f172a' : z.accentHex}
          lineWidth={isSelected ? 3 : 1.5}
        />

        {/* Operational Sub-area Floor Striping inside non-core wings */}
        {!z.isAutomationCore &&
          z.operationalAreas.map((op) => {
            const ow = op.worldBounds.maxX - op.worldBounds.minX;
            const od = op.worldBounds.maxZ - op.worldBounds.minZ;
            const ocx = (op.worldBounds.minX + op.worldBounds.maxX) / 2;
            const ocz = (op.worldBounds.minZ + op.worldBounds.maxZ) / 2;
            return (
              <Line
                key={op.id}
                points={[
                  [ocx - ow / 2, op.worldBounds.minY + 0.32, ocz - od / 2],
                  [ocx + ow / 2, op.worldBounds.minY + 0.32, ocz - od / 2],
                  [ocx + ow / 2, op.worldBounds.minY + 0.32, ocz + od / 2],
                  [ocx - ow / 2, op.worldBounds.minY + 0.32, ocz + od / 2],
                  [ocx - ow / 2, op.worldBounds.minY + 0.32, ocz - od / 2],
                ]}
                color={z.accentHex}
                lineWidth={1}
                dashed
                dashSize={8}
                gapSize={5}
              />
            );
          })}

        {/* Floating / Floor Zone Badge Label */}
        {badge && !z.isAutomationCore && (
          <mesh position={[cx, 0.4, cz]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
            <planeGeometry args={[24 * badge.aspect, 24]} />
            <meshBasicMaterial map={badge.texture} transparent depthWrite={false} />
          </mesh>
        )}

        {renderExteriorWallsForZone()}

        {/* Roof Plane (toggleable via Facility / Display dropdowns) */}
        {showRoofs && (
          <group name={`roof-${z.zoneId}`}>
            <mesh
              geometry={unitBox}
              material={roofMat}
              position={[cx, z.roofTopElevationFt - 0.5, cz]}
              scale={[lx, 1.0, wz]}
              raycast={NOOP_RAYCAST}
            />
            <Line
              points={[
                [b.minX, z.roofTopElevationFt + 0.2, b.minZ],
                [b.maxX, z.roofTopElevationFt + 0.2, b.minZ],
                [b.maxX, z.roofTopElevationFt + 0.2, b.maxZ],
                [b.minX, z.roofTopElevationFt + 0.2, b.maxZ],
                [b.minX, z.roofTopElevationFt + 0.2, b.minZ],
              ]}
              color={z.accentHex}
              lineWidth={2}
            />
          </group>
        )}
      </group>
    );
  };

  const z01Zone = masterFacility.zoneById.Z01;
  const z03Zone = masterFacility.zoneById.Z03;
  const z04Zone = masterFacility.zoneById.Z04;
  const z05Zone = masterFacility.zoneById.Z05;

  return (
    <group name="stage0521-master-facility-envelope">
      {zones.map(renderZoneWing)}

      {/* Interior Separation Walls & Structural Transfer Interfaces (TRD-IF-*) */}
      {showInteriorWalls &&
        interfaces.map((iface) => {
          if (!zoneVisibility[iface.fromZoneId] && !zoneVisibility[iface.toZoneId]) {
            return null;
          }
          const cx = (iface.startWorld[0] + iface.endWorld[0]) / 2;
          const cz = (iface.startWorld[1] + iface.endWorld[1]) / 2;
          const len =
            iface.orientation === 'east_west'
              ? Math.abs(iface.endWorld[0] - iface.startWorld[0])
              : Math.abs(iface.endWorld[1] - iface.startWorld[1]);
          const sx = iface.orientation === 'east_west' ? len : iface.wallThicknessFt;
          const sz = iface.orientation === 'east_west' ? iface.wallThicknessFt : len;

          return (
            <group key={iface.id} name={iface.id}>
              <mesh
                geometry={unitBox}
                material={interfaceWallMat}
                position={[cx, iface.wallHeightFt / 2, cz]}
                scale={[sx, iface.wallHeightFt, sz]}
                raycast={NOOP_RAYCAST}
              />
              {/* Top structural separation joint chord */}
              <mesh
                geometry={unitBox}
                position={[cx, iface.wallHeightFt + 0.25, cz]}
                scale={[sx + 0.5, 0.5, sz + 0.5]}
                raycast={NOOP_RAYCAST}
              >
                <meshStandardMaterial color="#f59e0b" roughness={0.4} />
              </mesh>
            </group>
          );
        })}

      {/* Facility-Scale Dimension Annotations */}
      {showDimensions && (
        <group name="facility-overall-dimensions">
          <Line points={facilityDimPoints} segments color="#0f172a" lineWidth={2} />
          <mesh
            position={[(bounds.minX + bounds.maxX) / 2, 0.45, bounds.maxZ + 112]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={NOOP_RAYCAST}
          >
            <planeGeometry args={[28 * dimTextures.totalLength.aspect, 28]} />
            <meshBasicMaterial map={dimTextures.totalLength.texture} transparent depthWrite={false} />
          </mesh>
          <mesh
            position={[bounds.maxX + 112, 0.45, (bounds.minZ + bounds.maxZ) / 2]}
            rotation={[-Math.PI / 2, 0, Math.PI / 2]}
            raycast={NOOP_RAYCAST}
          >
            <planeGeometry args={[28 * dimTextures.totalWidth.aspect, 28]} />
            <meshBasicMaterial map={dimTextures.totalWidth.texture} transparent depthWrite={false} />
          </mesh>
          <mesh
            position={[0, 0.45, z01Zone.worldBounds.minZ - 26]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={NOOP_RAYCAST}
          >
            <planeGeometry args={[18 * dimTextures.northDepth.aspect, 18]} />
            <meshBasicMaterial map={dimTextures.northDepth.texture} transparent depthWrite={false} />
          </mesh>
          <mesh
            position={[0, 0.45, z03Zone.worldBounds.maxZ + 26]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={NOOP_RAYCAST}
          >
            <planeGeometry args={[18 * dimTextures.southDepth.aspect, 18]} />
            <meshBasicMaterial map={dimTextures.southDepth.texture} transparent depthWrite={false} />
          </mesh>
          <mesh
            position={[z04Zone.worldBounds.minX - 28, 0.45, 0]}
            rotation={[-Math.PI / 2, 0, Math.PI / 2]}
            raycast={NOOP_RAYCAST}
          >
            <planeGeometry args={[18 * dimTextures.westWidth.aspect, 18]} />
            <meshBasicMaterial map={dimTextures.westWidth.texture} transparent depthWrite={false} />
          </mesh>
          <mesh
            position={[z05Zone.worldBounds.maxX + 28, 0.45, 0]}
            rotation={[-Math.PI / 2, 0, Math.PI / 2]}
            raycast={NOOP_RAYCAST}
          >
            <planeGeometry args={[18 * dimTextures.eastWidth.aspect, 18]} />
            <meshBasicMaterial map={dimTextures.eastWidth.texture} transparent depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* 3D Facility Orientation Indicator (True North -Z Compass Rose) */}
      {showOrientationIndicator && (
        <mesh
          name="facility-north-compass"
          position={[bounds.minX - 64, 0.65, bounds.minZ - 64]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={NOOP_RAYCAST}
        >
          <planeGeometry args={[112, 112]} />
          <meshBasicMaterial map={compassTexture} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  );
});
