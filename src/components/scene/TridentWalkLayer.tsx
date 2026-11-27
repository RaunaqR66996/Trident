import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Billboard, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  getSharedUnitBox,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId, WalkLeftClickAction } from '../../types/viewport';
import type {
  WalkNavigationGraph,
  WalkNavigationMode,
  WalkNode,
  WalkRouteResult,
  WalkSettingsState,
} from '../../walk/tridentWalkTypes';
import { findNearestWalkNode } from '../../walk/walkNavigationGraph';

interface TridentWalkLayerProps {
  walkMode: WalkNavigationMode;
  graph: WalkNavigationGraph;
  activeFloorId: FloorLevelId;
  activeNodeId: string | null;
  activeRoute: WalkRouteResult | null;
  settings: WalkSettingsState;
  walkLeftClickAction?: WalkLeftClickAction;
  floorOffsets: Record<FloorLevelId, number>;
  selectedHighlightPos: readonly [number, number, number] | null;
  onSelectNode: (nodeId: string) => void;
  onMoveToPoint: (x: number, z: number, floorId: FloorLevelId) => void;
}

const ZONE_SIGNAGE: ReadonlyArray<{
  id: string;
  label: string;
  pos: readonly [number, number, number];
  rotY: number;
  color: string;
}> = [
  { id: 'SIG-Z01', label: 'Z01 NORTH INBOUND · RECEIVING & QA', pos: [0, 24, -340], rotY: 0, color: '#c2410c' },
  { id: 'SIG-Z02-L00', label: 'Z02 AUTOMATION CORE · LEVEL L00 (+0 FT)', pos: [0, 18.5, 0], rotY: 0, color: '#0284c7' },
  { id: 'SIG-Z02-L01', label: 'Z02 AUTOMATION CORE · LEVEL L01 (+27 FT)', pos: [0, 45.5, 0], rotY: 0, color: '#0284c7' },
  { id: 'SIG-Z02-L02', label: 'Z02 AUTOMATION CORE · LEVEL L02 (+54 FT)', pos: [0, 70.0, 0], rotY: 0, color: '#0284c7' },
  { id: 'SIG-Z03', label: 'Z03 SOUTH OUTBOUND · FTL / LTL / PARCEL', pos: [0, 24, 340], rotY: Math.PI, color: '#7c3aed' },
  { id: 'SIG-Z04', label: 'Z04 WEST RESERVE STORAGE', pos: [-610, 24, 0], rotY: Math.PI / 2, color: '#059669' },
  { id: 'SIG-Z05', label: 'Z05 ADMIN & CONTROL TOWER', pos: [570, 22, 0], rotY: -Math.PI / 2, color: '#0f766e' },
];

/**
 * Stage 05.2.11 — Immersive TRIDENT Walk 3D overlay rendered inside the single existing
 * engineering <Canvas>. Provides Street View directional arrows, floor click-to-move,
 * navigation route ribbons, personnel stair/elevator cores, and visual realism markers.
 */
export const TridentWalkLayer = memo(function TridentWalkLayer({
  walkMode,
  graph,
  activeFloorId,
  activeNodeId,
  activeRoute,
  settings,
  walkLeftClickAction = 'drag_look',
  floorOffsets,
  selectedHighlightPos,
  onSelectNode,
  onMoveToPoint,
}: TridentWalkLayerProps) {
  const unitBox = useMemo(() => getSharedUnitBox(), []);
  const luminaireMeshRef = useRef<THREE.InstancedMesh>(null);
  const isWalkActive = walkMode !== 'engineering';

  const materials = useMemo(() => {
    const mk = (color: string, opacity: number, transparent = false, emissive = '#000000') =>
      new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: emissive === '#000000' ? 0 : 0.45,
        roughness: 0.4,
        metalness: 0.2,
        transparent,
        opacity,
        depthWrite: !transparent,
      });

    return {
      stairCore: mk('#0ea5e9', 0.28, true),
      stairFrame: mk('#1e293b', 0.9, false),
      arrowPad: mk('#0284c7', 0.88, false, '#0369a1'),
      arrowRing: mk('#38bdf8', 0.55, true),
      markerBeacon: mk('#f59e0b', 0.82, true, '#d97706'),
      walkwayStripe: mk('#22c55e', 0.32, true),
      ceilingLuminaire: mk('#ffffff', 0.95, false, '#fef9c3'),
    };
  }, []);

  // GPU-instanced overhead industrial high-bay luminaires beneath Z02 L01 (+20.5 ft), L02 (+47.5 ft), Roof (+69.5 ft),
  // and adjacent open-plan Z01 (+35 ft), Z03 (+35 ft), and Z04 (+39 ft) warehouse soffits
  const luminaireInstances = useMemo(() => {
    if (!isWalkActive) return [] as Array<{ x: number; y: number; z: number }>;
    const xs = [-450, -350, -250, -150, -50, 50, 150, 250, 350, 450];
    const zs = [-200, -100, 0, 100, 200];
    const ys = [20.5, 47.5, 69.5];
    const list: Array<{ x: number; y: number; z: number }> = [];
    for (const y of ys) {
      for (const x of xs) {
        for (const z of zs) {
          list.push({ x, y, z });
        }
      }
    }
    // Z01 North Inbound & Z03 South Outbound open-plan high-bay lighting
    for (const x of [-400, -200, 0, 200, 400]) {
      list.push({ x, y: 35.0, z: -340 });
      list.push({ x, y: 35.0, z: 340 });
    }
    // Z04 West Reserve high-bay aisle lighting
    for (const z of [-300, -150, 0, 150, 300]) {
      list.push({ x: -610, y: 39.0, z });
    }
    return list;
  }, [isWalkActive]);

  useLayoutEffect(() => {
    const mesh = luminaireMeshRef.current;
    if (!mesh || luminaireInstances.length === 0) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < luminaireInstances.length; i += 1) {
      const l = luminaireInstances[i];
      dummy.position.set(l.x, l.y, l.z);
      dummy.scale.set(16, 0.45, 2.2);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.count = luminaireInstances.length;
    mesh.instanceMatrix.needsUpdate = true;
  }, [luminaireInstances]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const activeNode: WalkNode | null = activeNodeId
    ? graph.nodeById.get(activeNodeId) ?? null
    : null;

  const connectedNodes = useMemo(() => {
    if (!activeNode) return [] as WalkNode[];
    return activeNode.connectedNodeIds
      .map((id) => graph.nodeById.get(id))
      .filter((n): n is WalkNode => Boolean(n && n.accessibility !== 'mhe_restricted'));
  }, [activeNode, graph]);

  const floorVisY = (fid: FloorLevelId, baseY: number) =>
    fid === 'L01'
      ? baseY + floorOffsets.L01
      : fid === 'L02'
        ? baseY + floorOffsets.L02
        : baseY;

  return (
    <group name="TridentWalkImmersiveOverlay">
      {/* Modeled Personnel Stairwells & Personnel Elevators (always visible & distinct from VRCs) */}
      {graph.connectors.map((conn) => {
        const totalH = 62 + Math.max(floorOffsets.L01, floorOffsets.L02);
        return (
          <group key={conn.id} name={conn.id} position={[conn.worldX, 0, conn.worldZ]}>
            <mesh
              geometry={unitBox}
              material={materials.stairCore}
              position={[0, totalH / 2, 0]}
              scale={[conn.widthFt, totalH, conn.depthFt]}
              raycast={NOOP_RAYCAST}
            />
            <mesh
              geometry={unitBox}
              material={materials.stairFrame}
              position={[conn.widthFt / 2, totalH / 2, 0]}
              scale={[0.5, totalH, conn.depthFt]}
              raycast={NOOP_RAYCAST}
            />
            {isWalkActive && (
              <Billboard position={[0, 12, 0]} follow lockZ>
                <Text
                  fontSize={1.8}
                  color="#0369a1"
                  anchorX="center"
                  anchorY="middle"
                  outlineWidth={0.12}
                  outlineColor="#ffffff"
                >
                  {conn.connectorType === 'personnel_elevator' ? 'PERSONNEL ELEV' : 'STAIRS'}
                </Text>
              </Billboard>
            )}
          </group>
        );
      })}

      {/* Overhead Industrial Ceiling LED Luminaires on L00, L01, and L02 Soffits */}
      {isWalkActive && luminaireInstances.length > 0 && (
        <instancedMesh
          key={`walk-luminaires-${luminaireInstances.length}`}
          ref={luminaireMeshRef}
          args={[unitBox, materials.ceilingLuminaire, luminaireInstances.length]}
          raycast={NOOP_RAYCAST}
          frustumCulled
        />
      )}

      {/* Visual Realism Overhead Zone Signage (Double-sided Back-to-Back FrontSide so never mirrored) */}
      {isWalkActive && settings.visualPreset !== 'engineering' && (
        <group name="VisualRealismSignage">
          {ZONE_SIGNAGE.map((sig) => (
            <group key={sig.id} position={[sig.pos[0], sig.pos[1], sig.pos[2]]} rotation={[0, sig.rotY, 0]}>
              <Text
                fontSize={4.0}
                color={sig.color}
                anchorX="center"
                anchorY="middle"
                outlineWidth={0.2}
                outlineColor="#ffffff"
                material-side={THREE.FrontSide}
              >
                {sig.label}
              </Text>
              <Text
                position={[0, 0, -0.05]}
                rotation={[0, Math.PI, 0]}
                fontSize={4.0}
                color={sig.color}
                anchorX="center"
                anchorY="middle"
                outlineWidth={0.2}
                outlineColor="#ffffff"
                material-side={THREE.FrontSide}
              >
                {sig.label}
              </Text>
            </group>
          ))}
          <mesh
            geometry={unitBox}
            material={materials.walkwayStripe}
            position={[0, floorVisY(activeFloorId, activeFloorId === 'L00' ? 0.12 : activeFloorId === 'L01' ? 27.12 : 54.12), 0]}
            scale={[980, 0.08, 6]}
            raycast={NOOP_RAYCAST}
          />
        </group>
      )}

      {/* Street View Click-to-Move / Double-Click Interactive Ground Plane */}
      {isWalkActive && (
        <mesh
          position={[
            0,
            floorVisY(activeFloorId, activeFloorId === 'L00' ? 0.18 : activeFloorId === 'L01' ? 27.18 : 54.18),
            0,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            if (walkLeftClickAction !== 'click_to_move') return;
            e.stopPropagation();
            const pt = e.point;
            if (walkMode === 'street_view') {
              const nearest = findNearestWalkNode(graph, pt.x, pt.z, activeFloorId, true);
              if (nearest) onSelectNode(nearest.id);
            } else {
              onMoveToPoint(pt.x, pt.z, activeFloorId);
            }
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            const pt = e.point;
            if (walkMode === 'street_view') {
              const nearest = findNearestWalkNode(graph, pt.x, pt.z, activeFloorId, true);
              if (nearest) onSelectNode(nearest.id);
            } else {
              onMoveToPoint(pt.x, pt.z, activeFloorId);
            }
          }}
        >
          <planeGeometry args={[1650, 1200]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* Clickable Street View Directional Arrows & Floor Hotspots */}
      {isWalkActive &&
        settings.showStreetArrows &&
        walkMode === 'street_view' &&
        activeNode &&
        connectedNodes.map((target) => {
          const sameFloor = target.floorId === activeNode.floorId;
          const ax = sameFloor
            ? activeNode.worldPos[0] + (target.worldPos[0] - activeNode.worldPos[0]) * 0.22
            : target.worldPos[0];
          const az = sameFloor
            ? activeNode.worldPos[2] + (target.worldPos[2] - activeNode.worldPos[2]) * 0.22
            : target.worldPos[2];
          const baseY = activeNode.worldPos[1] - 4.9;
          const ay = floorVisY(activeNode.floorId, baseY);
          const angleY = Math.atan2(
            target.worldPos[0] - activeNode.worldPos[0],
            target.worldPos[2] - activeNode.worldPos[2]
          );

          return (
            <group
              key={`arrow-${target.id}`}
              position={[ax, ay, az]}
              rotation={[0, angleY, 0]}
            >
              {/* Chevron / Clickable Directional Pad */}
              <mesh
                position={[0, 0, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(target.id);
                }}
              >
                <cylinderGeometry args={[2.6, 2.6, 0.35, 18]} />
                <meshBasicMaterial color="#0ea5e9" transparent opacity={0.42} />
              </mesh>
              <mesh
                position={[0, 0.32, 1.4]}
                rotation={[Math.PI / 2, 0, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(target.id);
                }}
              >
                <coneGeometry args={[1.6, 3.2, 4]} />
                <meshStandardMaterial
                  color={sameFloor ? '#38bdf8' : '#22c55e'}
                  emissive={sameFloor ? '#0284c7' : '#15803d'}
                  emissiveIntensity={0.65}
                />
              </mesh>
              <Billboard position={[0, 1.8, 0]} follow lockZ>
                <Text
                  fontSize={1.35}
                  color="#0f172a"
                  anchorX="center"
                  anchorY="middle"
                  outlineWidth={0.14}
                  outlineColor="#ffffff"
                >
                  {sameFloor ? target.areaTag : `${target.floorId} ACCESS`}
                </Text>
              </Billboard>
            </group>
          );
        })}

      {/* Connected Navigation Route Ribbon */}
      {isWalkActive &&
        settings.showRouteRibbon &&
        activeRoute?.reachable &&
        activeRoute.waypointsWorld.length >= 2 && (
          <Line
            points={activeRoute.waypointsWorld.map(([wx, wy, wz]) => [wx, wy - 4.2, wz])}
            color="#f59e0b"
            lineWidth={4}
            dashed
            dashSize={5}
            gapSize={2.5}
          />
        )}

      {/* Search / Tour Highlighted Destination Beacon */}
      {isWalkActive && selectedHighlightPos && (
        <mesh
          geometry={unitBox}
          material={materials.markerBeacon}
          position={[selectedHighlightPos[0], selectedHighlightPos[1] + 6, selectedHighlightPos[2]]}
          scale={[3, 14, 3]}
          raycast={NOOP_RAYCAST}
        />
      )}
    </group>
  );
});
