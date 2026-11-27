import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  MacroZoneSelection,
  MasterFacilityData,
  PrimaryZoneDefinition,
  PrimaryZoneId,
  RetainedEnclosureDef,
  ZoneVisibilityMap,
} from '../../facility/masterFacilityTypes';
import { formatFeetInches } from '../../model/structuralModel';
import {
  getSharedConcreteTexture,
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId } from '../../types/viewport';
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
  showInternalPartitions: boolean;
  showRoofs: boolean;
  activeCoreFloors?: readonly FloorLevelId[];
  l01ElevationFt?: number;
  l02ElevationFt?: number;
  showOpenPlanMarkings?: boolean;
  showDimensions: boolean;
  showOrientationIndicator: boolean;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
  immersiveOpaqueEnvelopes?: boolean;
}

interface BoxInstanceSpec {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
}

function splitWallSegmentsAlongSpan(
  spanMin: number,
  spanMax: number,
  openings: ReadonlyArray<{ center: number; width: number }>,
): Array<[number, number]> {
  const sorted = [...openings]
    .map((o) => ({
      min: Math.max(spanMin, o.center - o.width / 2),
      max: Math.min(spanMax, o.center + o.width / 2),
    }))
    .filter((o) => o.max > o.min)
    .sort((a, b) => a.min - b.min);

  const segs: Array<[number, number]> = [];
  let cursor = spanMin;
  for (const op of sorted) {
    if (op.min > cursor + 0.25) {
      segs.push([cursor, op.min]);
    }
    cursor = Math.max(cursor, op.max);
  }
  if (spanMax > cursor + 0.25) {
    segs.push([cursor, spanMax]);
  }
  return segs;
}

/**
 * Renders the Stage 05.2.1 / 05.2.11.2 open-plan distribution center architecture:
 * preserved external compound perimeter walls with yard portals, continuous zone slabs,
 * open-plan painted floor markings / pedestrian crosswalks / AMR highway bands,
 * GPU-instanced L00–L02 equipment & fall-protection guardrails, retained fire-rated MEP
 * and enclosed Z05 office/Control Tower rooms, toggleable roofs, and optional legacy
 * Internal Partitions overlay (OFF by default).
 */
export const MasterFacilityEnvelopeLayer = memo(function MasterFacilityEnvelopeLayer({
  masterFacility,
  zoneVisibility,
  selectedMacroZone,
  onSelectMacroZone,
  showGroundSlab,
  slabOpacity,
  showExteriorWalls,
  showInternalPartitions,
  showRoofs,
  activeCoreFloors = ['L00', 'L01', 'L02'],
  l01ElevationFt = 27,
  l02ElevationFt = 54,
  showOpenPlanMarkings = true,
  showDimensions,
  showOrientationIndicator,
  clippingPlanes,
  shadowsEnabled,
  immersiveOpaqueEnvelopes = false,
}: MasterFacilityEnvelopeLayerProps) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const concreteTex = useMemo(() => getSharedConcreteTexture(), []);
  const guardrailMeshRef = useRef<THREE.InstancedMesh>(null);
  const crosswalkMeshRef = useRef<THREE.InstancedMesh>(null);
  const { assumptions, bounds, coordinateSystem, zones, interfaces, retainedEnclosures } =
    masterFacility;

  const effectiveSlabOpacity = immersiveOpaqueEnvelopes ? 1.0 : slabOpacity;
  const isTransparent = effectiveSlabOpacity < 0.99;

  const wingSlabMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: '#dde3ec',
        roughness: 0.78,
        metalness: 0.03,
        transparent: isTransparent,
        opacity: effectiveSlabOpacity,
        depthWrite: !isTransparent,
        side: THREE.DoubleSide,
        clippingPlanes,
        clipShadows: true,
      }),
    [concreteTex, isTransparent, effectiveSlabOpacity, clippingPlanes],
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
        transparent: !immersiveOpaqueEnvelopes,
        opacity: immersiveOpaqueEnvelopes ? 1.0 : 0.72,
        depthWrite: true,
        side: THREE.DoubleSide,
        clippingPlanes,
        clipShadows: true,
      }),
    [clippingPlanes, immersiveOpaqueEnvelopes],
  );

  const comparisonPartitionMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        roughness: 0.55,
        metalness: 0.12,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
        clippingPlanes,
      }),
    [clippingPlanes],
  );

  const fireRatedWallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.62,
        metalness: 0.14,
        side: THREE.DoubleSide,
        clippingPlanes,
        clipShadows: true,
      }),
    [clippingPlanes],
  );

  const officeWallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.58,
        metalness: 0.06,
        side: THREE.DoubleSide,
        clippingPlanes,
        clipShadows: true,
      }),
    [clippingPlanes],
  );

  const glassWallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
        clippingPlanes,
      }),
    [clippingPlanes],
  );

  const guardrailMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#eab308',
        roughness: 0.42,
        metalness: 0.35,
        clippingPlanes,
      }),
    [clippingPlanes],
  );

  const crosswalkBarMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.72,
        metalness: 0.02,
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
        transparent: !immersiveOpaqueEnvelopes,
        opacity: immersiveOpaqueEnvelopes ? 1.0 : 0.52,
        depthWrite: immersiveOpaqueEnvelopes,
        side: THREE.DoubleSide,
        clippingPlanes,
      }),
    [clippingPlanes, immersiveOpaqueEnvelopes],
  );

  useEffect(() => {
    return () => {
      wingSlabMat.dispose();
      wingFoundationMat.dispose();
      exteriorWallMat.dispose();
      comparisonPartitionMat.dispose();
      fireRatedWallMat.dispose();
      officeWallMat.dispose();
      glassWallMat.dispose();
      guardrailMat.dispose();
      crosswalkBarMat.dispose();
      roofMat.dispose();
    };
  }, [
    wingSlabMat,
    wingFoundationMat,
    exteriorWallMat,
    comparisonPartitionMat,
    fireRatedWallMat,
    officeWallMat,
    glassWallMat,
    guardrailMat,
    crosswalkBarMat,
    roofMat,
  ]);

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

  const z01Zone = masterFacility.zoneById.Z01;
  const z02Zone = masterFacility.zoneById.Z02;
  const z03Zone = masterFacility.zoneById.Z03;
  const z04Zone = masterFacility.zoneById.Z04;
  const z05Zone = masterFacility.zoneById.Z05;

  // Open-plan painted floor crosswalk markings & GPU-instanced L00–L02 safety guardrails
  const openPlanGeometry = useMemo(() => {
    const guardrails: BoxInstanceSpec[] = [];
    const crosswalks: BoxInstanceSpec[] = [];

    const addGuardRun = (
      axis: 'x' | 'z',
      fixedCoord: number,
      baseY: number,
      s0: number,
      s1: number,
      postStepFt = 18,
    ) => {
      const len = s1 - s0;
      if (len < 4) return;
      const mid = (s0 + s1) / 2;
      for (const [ry, rh] of [
        [baseY + 3.5, 0.22],
        [baseY + 1.85, 0.18],
        [baseY + 0.2, 0.35],
      ] as const) {
        guardrails.push({
          x: axis === 'x' ? mid : fixedCoord,
          y: ry,
          z: axis === 'z' ? mid : fixedCoord,
          sx: axis === 'x' ? len : 0.22,
          sy: rh,
          sz: axis === 'z' ? len : 0.22,
        });
      }
      const posts = Math.max(2, Math.floor(len / postStepFt) + 1);
      for (let i = 0; i < posts; i += 1) {
        const p = posts === 1 ? mid : s0 + (i / (posts - 1)) * len;
        guardrails.push({
          x: axis === 'x' ? p : fixedCoord,
          y: baseY + 1.8,
          z: axis === 'z' ? p : fixedCoord,
          sx: 0.32,
          sy: 3.6,
          sz: 0.32,
        });
      }
    };

    if (showOpenPlanMarkings) {
      const cMinX = z02Zone.worldBounds.minX;
      const cMaxX = z02Zone.worldBounds.maxX;
      const cMinZ = z02Zone.worldBounds.minZ;
      const cMaxZ = z02Zone.worldBounds.maxZ;

      if (activeCoreFloors.includes('L00')) {
        if (zoneVisibility.Z01 || zoneVisibility.Z02) {
          for (const [s0, s1] of splitWallSegmentsAlongSpan(cMinX + 12, cMaxX - 12, [
            { center: -250, width: 42 },
            { center: -50, width: 48 },
            { center: 250, width: 42 },
          ])) {
            addGuardRun('x', cMinZ, 0, s0, s1, 28);
          }
        }
        if (zoneVisibility.Z02 || zoneVisibility.Z03) {
          for (const [s0, s1] of splitWallSegmentsAlongSpan(cMinX + 12, cMaxX - 12, [
            { center: -350, width: 46 },
            { center: -50, width: 48 },
            { center: 350, width: 46 },
          ])) {
            addGuardRun('x', cMaxZ, 0, s0, s1, 28);
          }
        }
        if (zoneVisibility.Z04 || zoneVisibility.Z02) {
          for (const [s0, s1] of splitWallSegmentsAlongSpan(cMinZ + 12, cMaxZ - 12, [
            { center: -200, width: 44 },
            { center: 0, width: 48 },
            { center: 200, width: 44 },
          ])) {
            addGuardRun('z', cMinX, 0, s0, s1, 28);
          }
        }
        if (zoneVisibility.Z02 || zoneVisibility.Z05) {
          for (const [s0, s1] of splitWallSegmentsAlongSpan(cMinZ + 12, cMaxZ - 12, [
            { center: -160, width: 44 },
            { center: 0, width: 52 },
            { center: 160, width: 44 },
          ])) {
            addGuardRun('z', cMaxX, 0, s0, s1, 28);
          }
        }
      }

      const elevatedSpecs: Array<{ floorId: FloorLevelId; y: number }> = [
        { floorId: 'L01', y: l01ElevationFt },
        { floorId: 'L02', y: l02ElevationFt },
      ];
      for (const spec of elevatedSpecs) {
        if (!activeCoreFloors.includes(spec.floorId)) continue;
        addGuardRun('x', cMinZ + 0.6, spec.y, cMinX + 2, cMaxX - 2, 24);
        addGuardRun('x', cMaxZ - 0.6, spec.y, cMinX + 2, cMaxX - 2, 24);
        addGuardRun('z', cMinX + 0.6, spec.y, cMinZ + 2, cMaxZ - 2, 24);
        const eastOpenings =
          spec.floorId === 'L01' ? [{ center: 26, width: 16 }] : [];
        for (const [s0, s1] of splitWallSegmentsAlongSpan(cMinZ + 2, cMaxZ - 2, eastOpenings)) {
          addGuardRun('z', cMaxX - 0.6, spec.y, s0, s1, 24);
        }
      }

      const ewCrossings: Array<{ cx: number; cz: number }> = [
        { cx: -250, cz: cMinZ },
        { cx: -50, cz: cMinZ },
        { cx: 250, cz: cMinZ },
        { cx: -350, cz: cMaxZ },
        { cx: -50, cz: cMaxZ },
        { cx: 350, cz: cMaxZ },
      ];
      for (const cr of ewCrossings) {
        for (const ox of [-9, -3, 3, 9]) {
          crosswalks.push({ x: cr.cx + ox, y: 0.13, z: cr.cz, sx: 2.2, sy: 0.04, sz: 14 });
        }
      }
      const nsCrossings: Array<{ cx: number; cz: number }> = [
        { cx: cMinX, cz: -200 },
        { cx: cMinX, cz: 0 },
        { cx: cMinX, cz: 200 },
        { cx: cMaxX, cz: -160 },
        { cx: cMaxX, cz: 0 },
        { cx: cMaxX, cz: 160 },
      ];
      for (const cr of nsCrossings) {
        for (const oz of [-9, -3, 3, 9]) {
          crosswalks.push({ x: cr.cx, y: 0.13, z: cr.cz + oz, sx: 14, sy: 0.04, sz: 2.2 });
        }
      }
    }

    return { guardrails, crosswalks };
  }, [
    showOpenPlanMarkings,
    activeCoreFloors,
    l01ElevationFt,
    l02ElevationFt,
    zoneVisibility,
    z02Zone.worldBounds,
  ]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    if (guardrailMeshRef.current && openPlanGeometry.guardrails.length > 0) {
      openPlanGeometry.guardrails.forEach((g, idx) => {
        dummy.position.set(g.x, g.y, g.z);
        dummy.scale.set(g.sx, g.sy, g.sz);
        dummy.updateMatrix();
        guardrailMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      guardrailMeshRef.current.count = openPlanGeometry.guardrails.length;
      guardrailMeshRef.current.instanceMatrix.needsUpdate = true;
    }
    if (crosswalkMeshRef.current && openPlanGeometry.crosswalks.length > 0) {
      openPlanGeometry.crosswalks.forEach((c, idx) => {
        dummy.position.set(c.x, c.y, c.z);
        dummy.scale.set(c.sx, c.sy, c.sz);
        dummy.updateMatrix();
        crosswalkMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      crosswalkMeshRef.current.count = openPlanGeometry.crosswalks.length;
      crosswalkMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [openPlanGeometry]);

  const renderZoneWing = (z: PrimaryZoneDefinition) => {
    if (!zoneVisibility[z.zoneId]) return null;
    const b = z.worldBounds;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const lx = b.maxX - b.minX;
    const wz = b.maxZ - b.minZ;
    const isSelected = selectedMacroZone === z.zoneId;
    const badge = zoneBadgeTextures.get(z.zoneId);

    const renderExteriorWallsForZone = () => {
      if (!showExteriorWalls) return null;
      const h = z.roofTopElevationFt;
      const wallY = h / 2;
      const portalW = 36;
      const portalH = Math.min(16, h - 4);
      const headerH = Math.max(2, h - portalH);
      const segments: Array<{
        key: string;
        px: number;
        py: number;
        pz: number;
        sx: number;
        sy: number;
        sz: number;
      }> = [];
      const copings: Array<{ key: string; px: number; pz: number; sx: number; sz: number }> = [];

      const pushPerimeterRun = (
        keyPrefix: string,
        axis: 'x' | 'z',
        fixedCoord: number,
        spanMin: number,
        spanMax: number,
        gateCenter: number | null,
      ) => {
        const len = spanMax - spanMin;
        const mid = (spanMin + spanMax) / 2;
        copings.push({
          key: `${keyPrefix}-coping`,
          px: axis === 'x' ? mid : fixedCoord,
          pz: axis === 'z' ? mid : fixedCoord,
          sx: (axis === 'x' ? len : wallT) + 0.4,
          sz: (axis === 'z' ? len : wallT) + 0.4,
        });
        if (gateCenter === null) {
          segments.push({
            key: keyPrefix,
            px: axis === 'x' ? mid : fixedCoord,
            py: wallY,
            pz: axis === 'z' ? mid : fixedCoord,
            sx: axis === 'x' ? len : wallT,
            sy: h,
            sz: axis === 'z' ? len : wallT,
          });
          return;
        }
        const split = splitWallSegmentsAlongSpan(spanMin, spanMax, [
          { center: gateCenter, width: portalW },
        ]);
        split.forEach(([s0, s1], idx) => {
          const sl = s1 - s0;
          const sm = (s0 + s1) / 2;
          segments.push({
            key: `${keyPrefix}-seg-${idx}`,
            px: axis === 'x' ? sm : fixedCoord,
            py: wallY,
            pz: axis === 'z' ? sm : fixedCoord,
            sx: axis === 'x' ? sl : wallT,
            sy: h,
            sz: axis === 'z' ? sl : wallT,
          });
        });
        segments.push({
          key: `${keyPrefix}-hdr`,
          px: axis === 'x' ? gateCenter : fixedCoord,
          py: portalH + headerH / 2,
          pz: axis === 'z' ? gateCenter : fixedCoord,
          sx: axis === 'x' ? portalW : wallT,
          sy: headerH,
          sz: axis === 'z' ? portalW : wallT,
        });
      };

      if (z.zoneId === 'Z01') {
        pushPerimeterRun('N', 'x', b.minZ + wallT / 2, b.minX, b.maxX, 0);
      } else if (z.zoneId === 'Z03') {
        pushPerimeterRun('S', 'x', b.maxZ - wallT / 2, b.minX, b.maxX, 0);
      } else if (z.zoneId === 'Z04') {
        pushPerimeterRun('N', 'x', b.minZ + wallT / 2, b.minX, b.maxX, null);
        pushPerimeterRun('S', 'x', b.maxZ - wallT / 2, b.minX, b.maxX, null);
        pushPerimeterRun('W', 'z', b.minX + wallT / 2, b.minZ, b.maxZ, 0);
      } else if (z.zoneId === 'Z05') {
        pushPerimeterRun('N', 'x', b.minZ + wallT / 2, b.minX, b.maxX, null);
        pushPerimeterRun('S', 'x', b.maxZ - wallT / 2, b.minX, b.maxX, null);
        pushPerimeterRun('E', 'z', b.maxX - wallT / 2, b.minZ, b.maxZ, 0);
      }

      return (
        <group name={`ext-walls-${z.zoneId}`}>
          {segments.map((w) => (
            <mesh
              key={w.key}
              geometry={unitBox}
              material={exteriorWallMat}
              position={[w.px, w.py, w.pz]}
              scale={[w.sx, w.sy, w.sz]}
              castShadow={shadowsEnabled}
              receiveShadow={shadowsEnabled}
              raycast={NOOP_RAYCAST}
            />
          ))}
          {copings.map((c) => (
            <mesh
              key={c.key}
              geometry={unitBox}
              position={[c.px, h + 0.35, c.pz]}
              scale={[c.sx, 0.7, c.sz]}
              raycast={NOOP_RAYCAST}
            >
              <meshStandardMaterial color={z.accentHex} roughness={0.5} />
            </mesh>
          ))}
        </group>
      );
    };

    const z05SecondFloor = z.zoneId === 'Z05' ? z.floors[1] : undefined;

    return (
      <group key={z.uniqueId} name={`macro-zone-${z.zoneId}`}>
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
              transparent={!immersiveOpaqueEnvelopes}
              opacity={immersiveOpaqueEnvelopes ? 1.0 : 0.78}
              depthWrite={true}
              side={THREE.DoubleSide}
              clippingPlanes={clippingPlanes}
            />
          </mesh>
        )}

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
            opacity={isSelected ? 0.24 : z.isAutomationCore ? 0.0 : immersiveOpaqueEnvelopes ? 0.08 : 0.16}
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
          lineWidth={isSelected ? 2.5 : 1.3}
          dashed
          dashSize={12}
          gapSize={7}
        />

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

        {badge && !z.isAutomationCore && (
          <mesh position={[cx, 0.4, cz]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
            <planeGeometry args={[24 * badge.aspect, 24]} />
            <meshBasicMaterial map={badge.texture} transparent depthWrite={false} />
          </mesh>
        )}

        {renderExteriorWallsForZone()}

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

  const renderRetainedEnclosure = (enc: RetainedEnclosureDef) => {
    const eb = enc.worldBounds;
    const h = eb.maxY - eb.minY;
    const lenX = eb.maxX - eb.minX;
    const lenZ = eb.maxZ - eb.minZ;
    const cx = (eb.minX + eb.maxX) / 2;
    const cz = (eb.minZ + eb.maxZ) / 2;
    const wt = Math.max(0.75, assumptions.interiorWallThicknessFt);
    const doorH = Math.min(enc.doorOpening.heightFt, h - 1);
    const hdrH = Math.max(1, h - doorH);
    const mat = enc.kind === 'fire_rated_mep' ? fireRatedWallMat : officeWallMat;

    const renderWallSide = (
      side: 'north' | 'south' | 'west' | 'east',
      axis: 'x' | 'z',
      fixedCoord: number,
      spanMin: number,
      spanMax: number,
      isGlazedFront = false,
    ) => {
      const openings: Array<{ center: number; width: number }> = [];
      if (enc.doorOpening.wall === side) {
        openings.push({ center: enc.doorOpening.centerAlongFt, width: enc.doorOpening.widthFt });
      }
      if (
        (enc.id === 'TRD-ENC-OPS-OFFICE' && side === 'south') ||
        (enc.id === 'TRD-ENC-WELFARE' && side === 'north')
      ) {
        openings.push({ center: cx, width: 14 });
      }

      const segs = splitWallSegmentsAlongSpan(spanMin, spanMax, openings);
      return (
        <group key={`${enc.id}-${side}`}>
          {segs.map(([s0, s1], idx) => {
            const sl = s1 - s0;
            const sm = (s0 + s1) / 2;
            const px = axis === 'x' ? sm : fixedCoord;
            const pz = axis === 'z' ? sm : fixedCoord;
            const sx = axis === 'x' ? sl : wt;
            const sz = axis === 'z' ? sl : wt;

            if (isGlazedFront) {
              const sillH = 3.5;
              const glassH = Math.max(2, h - sillH - 1.2);
              return (
                <group key={`${enc.id}-${side}-gl-${idx}`}>
                  <mesh
                    geometry={unitBox}
                    material={mat}
                    position={[px, eb.minY + sillH / 2, pz]}
                    scale={[sx, sillH, sz]}
                    raycast={NOOP_RAYCAST}
                  />
                  <mesh
                    geometry={unitBox}
                    material={glassWallMat}
                    position={[px, eb.minY + sillH + glassH / 2, pz]}
                    scale={[sx * 0.98, glassH, sz * 0.45]}
                    raycast={NOOP_RAYCAST}
                  />
                  <mesh
                    geometry={unitBox}
                    material={mat}
                    position={[px, eb.maxY - 0.6, pz]}
                    scale={[sx, 1.2, sz]}
                    raycast={NOOP_RAYCAST}
                  />
                </group>
              );
            }

            if (enc.kind === 'enclosed_office') {
              const lowerH = Math.min(4.5, h * 0.4);
              const upperH = Math.max(2, h - lowerH - 1.5);
              return (
                <group key={`${enc.id}-${side}-ofc-${idx}`}>
                  <mesh
                    geometry={unitBox}
                    material={mat}
                    position={[px, eb.minY + lowerH / 2, pz]}
                    scale={[sx, lowerH, sz]}
                    raycast={NOOP_RAYCAST}
                  />
                  <mesh
                    geometry={unitBox}
                    material={glassWallMat}
                    position={[px, eb.minY + lowerH + upperH / 2, pz]}
                    scale={[sx, upperH, sz * 0.45]}
                    raycast={NOOP_RAYCAST}
                  />
                  <mesh
                    geometry={unitBox}
                    material={mat}
                    position={[px, eb.maxY - 0.75, pz]}
                    scale={[sx, 1.5, sz]}
                    raycast={NOOP_RAYCAST}
                  />
                </group>
              );
            }

            return (
              <mesh
                key={`${enc.id}-${side}-sol-${idx}`}
                geometry={unitBox}
                material={mat}
                position={[px, eb.minY + h / 2, pz]}
                scale={[sx, h, sz]}
                castShadow={shadowsEnabled}
                receiveShadow={shadowsEnabled}
                raycast={NOOP_RAYCAST}
              />
            );
          })}
          {openings.map((op, oIdx) => (
            <mesh
              key={`${enc.id}-${side}-hdr-${oIdx}`}
              geometry={unitBox}
              material={mat}
              position={[
                axis === 'x' ? op.center : fixedCoord,
                eb.minY + doorH + hdrH / 2,
                axis === 'z' ? op.center : fixedCoord,
              ]}
              scale={[axis === 'x' ? op.width : wt, hdrH, axis === 'z' ? op.width : wt]}
              raycast={NOOP_RAYCAST}
            />
          ))}
        </group>
      );
    };

    return (
      <group key={enc.id} name={enc.id}>
        {renderWallSide('north', 'x', eb.minZ, eb.minX, eb.maxX, false)}
        {renderWallSide('south', 'x', eb.maxZ, eb.minX, eb.maxX, false)}
        {renderWallSide('west', 'z', eb.minX, eb.minZ, eb.maxZ, Boolean(enc.hasGlazedOverlook))}
        {renderWallSide('east', 'z', eb.maxX, eb.minZ, eb.maxZ, false)}
        <mesh
          geometry={unitBox}
          material={mat}
          position={[cx, eb.maxY - 0.3, cz]}
          scale={[lenX, 0.6, lenZ]}
          raycast={NOOP_RAYCAST}
        />
        {enc.fireRatedHours !== null && (
          <mesh
            geometry={unitBox}
            position={[cx, eb.minY + h * 0.78, cz]}
            scale={[lenX + 0.3, 0.45, lenZ + 0.3]}
            raycast={NOOP_RAYCAST}
          >
            <meshStandardMaterial color="#dc2626" roughness={0.5} />
          </mesh>
        )}
      </group>
    );
  };

  return (
    <group name="stage0521-master-facility-envelope">
      {zones.map(renderZoneWing)}

      {/* Stage 05.2.11.2 Open-Plan Painted Inter-Zone Markings, Pedestrian Walkways & AMR Highways */}
      {showOpenPlanMarkings && (
        <group name="open-plan-demarcations">
          {interfaces.map((iface) => {
            if (!zoneVisibility[iface.fromZoneId] && !zoneVisibility[iface.toZoneId]) {
              return null;
            }
            const cx = (iface.startWorld[0] + iface.endWorld[0]) / 2;
            const cz = (iface.startWorld[1] + iface.endWorld[1]) / 2;
            const len =
              iface.orientation === 'east_west'
                ? Math.abs(iface.endWorld[0] - iface.startWorld[0])
                : Math.abs(iface.endWorld[1] - iface.startWorld[1]);
            const isConcourse = iface.demarcationStyle === 'open_concourse_boundary';

            return (
              <group key={`open-mark-${iface.id}`}>
                <mesh
                  position={[cx, 0.09, cz]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  raycast={NOOP_RAYCAST}
                >
                  <planeGeometry
                    args={[
                      iface.orientation === 'east_west' ? len : isConcourse ? 6.0 : 2.2,
                      iface.orientation === 'east_west' ? 2.2 : len,
                    ]}
                  />
                  <meshBasicMaterial
                    color={isConcourse ? '#16a34a' : '#eab308'}
                    transparent
                    opacity={isConcourse ? 0.38 : 0.62}
                    depthWrite={false}
                    clippingPlanes={clippingPlanes}
                  />
                </mesh>
                <Line
                  points={[
                    [iface.startWorld[0], 0.28, iface.startWorld[1]],
                    [iface.endWorld[0], 0.28, iface.endWorld[1]],
                  ]}
                  color={isConcourse ? '#15803d' : '#ca8a04'}
                  lineWidth={2}
                  dashed
                  dashSize={10}
                  gapSize={6}
                />
              </group>
            );
          })}

          {(zoneVisibility.Z02 || zoneVisibility.Z05) && (
            <mesh
              position={[z02Zone.worldBounds.maxX + 10, 0.1, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry
                args={[12, z03Zone.worldBounds.maxZ - z01Zone.worldBounds.minZ - 32]}
              />
              <meshBasicMaterial
                color="#16a34a"
                transparent
                opacity={0.28}
                depthWrite={false}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
          )}

          {(
            [
              { key: 'amr-z01-z02-w', x: -250, z: z02Zone.worldBounds.minZ, w: 16, d: 34 },
              { key: 'amr-z01-z02-e', x: 250, z: z02Zone.worldBounds.minZ, w: 16, d: 34 },
              { key: 'amr-z02-z03-w', x: -350, z: z02Zone.worldBounds.maxZ, w: 16, d: 34 },
              { key: 'amr-z02-z03-e', x: 350, z: z02Zone.worldBounds.maxZ, w: 16, d: 34 },
              { key: 'amr-z04-z02-n', x: z02Zone.worldBounds.minX, z: -200, w: 34, d: 16 },
              { key: 'amr-z04-z02-s', x: z02Zone.worldBounds.minX, z: 200, w: 34, d: 16 },
            ] as const
          ).map((lane) => (
            <mesh
              key={lane.key}
              position={[lane.x, 0.1, lane.z]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[lane.w, lane.d]} />
              <meshBasicMaterial
                color="#0284c7"
                transparent
                opacity={0.34}
                depthWrite={false}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
          ))}

          {(['L01', 'L02'] as const).map((fid) => {
            if (!activeCoreFloors.includes(fid)) return null;
            const y = (fid === 'L01' ? l01ElevationFt : l02ElevationFt) + 0.18;
            const b = z02Zone.worldBounds;
            return (
              <Line
                key={`elev-edge-${fid}`}
                points={[
                  [b.minX + 1, y, b.minZ + 1],
                  [b.maxX - 1, y, b.minZ + 1],
                  [b.maxX - 1, y, b.maxZ - 1],
                  [b.minX + 1, y, b.maxZ - 1],
                  [b.minX + 1, y, b.minZ + 1],
                ]}
                color="#eab308"
                lineWidth={2}
                dashed
                dashSize={8}
                gapSize={4}
              />
            );
          })}
        </group>
      )}

      {openPlanGeometry.guardrails.length > 0 && (
        <instancedMesh
          key={`open-guard-${openPlanGeometry.guardrails.length}`}
          ref={guardrailMeshRef}
          args={[unitBox, guardrailMat, openPlanGeometry.guardrails.length]}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {openPlanGeometry.crosswalks.length > 0 && (
        <instancedMesh
          key={`open-xwalk-${openPlanGeometry.crosswalks.length}`}
          ref={crosswalkMeshRef}
          args={[unitBox, crosswalkBarMat, openPlanGeometry.crosswalks.length]}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
        />
      )}

      {zoneVisibility.Z05 && showExteriorWalls && (
        <group name="retained-z05-enclosures">
          {retainedEnclosures.map(renderRetainedEnclosure)}
        </group>
      )}

      {/* Optional Legacy Internal Partitions Comparison Overlay (OFF by default under Display dropdown) */}
      {showInternalPartitions &&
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
            <group key={`cmp-${iface.id}`} name={`cmp-${iface.id}`}>
              <mesh
                geometry={unitBox}
                material={comparisonPartitionMat}
                position={[cx, iface.wallHeightFt / 2, cz]}
                scale={[sx, iface.wallHeightFt, sz]}
                raycast={NOOP_RAYCAST}
              />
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
