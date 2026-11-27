import { useRef, useState } from 'react';
import type { MasterFacilityData } from '../../facility/masterFacilityTypes';
import type { AutomationFieldData } from '../../model/automationField';
import type { FloorLevelId } from '../../types/viewport';
import type {
  WalkCameraPose,
  WalkNavigationGraph,
  WalkRouteResult,
} from '../../walk/tridentWalkTypes';

interface FacilityMinimapProps {
  masterFacility: MasterFacilityData;
  floorFields: readonly AutomationFieldData[];
  graph: WalkNavigationGraph;
  pose: WalkCameraPose;
  route: WalkRouteResult | null;
  destinationPos: readonly [number, number, number] | null;
  collapsed: boolean;
  expanded: boolean;
  onToggleCollapsed: () => void;
  onToggleExpanded: () => void;
  onClickMapNavigate: (worldX: number, worldZ: number, floorId: FloorLevelId) => void;
}

/**
 * Stage 05.2.11 — Interactive Engineering-Synced Facility Minimap + Full Map Modal.
 * Tracks camera XZ position, live FOV cone, current floor/zone/section/bay,
 * navigable pathways, stations, destination pin, and shortest route with pan/zoom.
 */
export function FacilityMinimap({
  masterFacility,
  floorFields,
  graph,
  pose,
  route,
  destinationPos,
  collapsed,
  expanded,
  onToggleCollapsed,
  onToggleExpanded,
  onClickMapNavigate,
}: FacilityMinimapProps) {
  const [zoom, setZoom] = useState(1);
  const [panFt, setPanFt] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const dragRef = useRef<{ active: boolean; sx: number; sz: number }>({
    active: false,
    sx: 0,
    sz: 0,
  });

  const bounds = masterFacility.bounds;
  const fullW = bounds.maxX - bounds.minX;
  const fullH = bounds.maxZ - bounds.minZ;
  const viewW = fullW / zoom;
  const viewH = fullH / zoom;
  const cx = (bounds.minX + bounds.maxX) / 2 + panFt.x;
  const cz = (bounds.minZ + bounds.maxZ) / 2 + panFt.z;
  const vx = cx - viewW / 2;
  const vz = cz - viewH / 2;

  const activeField =
    floorFields.find((f) => f.floorId === pose.floorId) ?? floorFields[0];
  const floorNodes = graph.nodesByFloor[pose.floorId] ?? [];

  // Camera look vector in Three.js XZ: (-sin(yaw), -cos(yaw))
  const lookDx = -Math.sin(pose.yawRad);
  const lookDz = -Math.cos(pose.yawRad);
  const coneLen = Math.max(45, 75 / zoom);
  const spread = ((pose.fovDeg * Math.PI) / 180) * 0.45;
  const coneLeft = [
    pose.x + (lookDx * Math.cos(spread) - lookDz * Math.sin(spread)) * coneLen,
    pose.z + (lookDx * Math.sin(spread) + lookDz * Math.cos(spread)) * coneLen,
  ];
  const coneRight = [
    pose.x + (lookDx * Math.cos(-spread) - lookDz * Math.sin(-spread)) * coneLen,
    pose.z + (lookDx * Math.sin(-spread) + lookDz * Math.cos(-spread)) * coneLen,
  ];

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const rx = (e.clientX - rect.left) / rect.width;
    const rz = (e.clientY - rect.top) / rect.height;
    const wx = vx + rx * viewW;
    const wz = vz + rz * viewH;
    onClickMapNavigate(wx, wz, pose.floorId);
  };

  if (collapsed && !expanded) {
    return (
      <div className="tw-minimap-collapsed bim-panel">
        <button
          type="button"
          className="mini-btn"
          onClick={onToggleCollapsed}
          title="Expand Minimap"
        >
          Map ({pose.floorId} · {pose.zoneId})
        </button>
      </div>
    );
  }

  return (
    <div
      className={expanded ? 'tw-map-modal-backdrop' : 'tw-minimap-dock'}
      role={expanded ? 'dialog' : 'region'}
      aria-label="Facility Navigation Map"
    >
      <div className={`bim-panel ${expanded ? 'tw-map-modal' : 'tw-minimap-card'}`}>
        <div className="tw-map-header">
          <div>
            <span className="eyebrow">
              {pose.floorId} · {pose.zoneId}
              {pose.sectionId ? ` · SEC ${pose.sectionId}` : ''}
              {pose.moduleId ? ` · ${pose.moduleId}` : ''}
            </span>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#0f172a' }}>
              ({pose.x.toFixed(0)}, {pose.z.toFixed(0)}) ft · Zoom {zoom.toFixed(1)}×
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className="mini-btn"
              onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(1))))}
              title="Zoom in map"
            >
              +
            </button>
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))));
                if (zoom <= 1.5) setPanFt({ x: 0, z: 0 });
              }}
              title="Zoom out map"
            >
              -
            </button>
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                setZoom(1);
                setPanFt({ x: 0, z: 0 });
              }}
              title="Center facility map"
            >
              Fit
            </button>
            <button
              type="button"
              className="mini-btn"
              onClick={onToggleExpanded}
              title={expanded ? 'Dock as compact minimap' : 'Expand interactive facility map'}
            >
              {expanded ? 'Dock' : 'Full Map'}
            </button>
            {!expanded && (
              <button
                type="button"
                className="mini-btn"
                onClick={onToggleCollapsed}
                title="Collapse minimap"
              >
                Hide
              </button>
            )}
          </div>
        </div>

        <svg
          className="tw-minimap-svg"
          viewBox={`${vx} ${vz} ${viewW} ${viewH}`}
          preserveAspectRatio="xMidYMid meet"
          onClick={handleSvgClick}
          onMouseDown={(e) => {
            if (e.button === 1 || e.shiftKey) {
              dragRef.current = { active: true, sx: e.clientX, sz: e.clientY };
            }
          }}
          onMouseMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = (e.clientX - dragRef.current.sx) * (viewW / 360);
            const dz = (e.clientY - dragRef.current.sz) * (viewH / 240);
            dragRef.current = { active: true, sx: e.clientX, sz: e.clientY };
            setPanFt((p) => ({ x: p.x - dx, z: p.z - dz }));
          }}
          onMouseUp={() => {
            dragRef.current.active = false;
          }}
        >
          {/* External Compound Perimeter Wall & Open-Plan 5 Macro Zones */}
          <rect
            x={bounds.minX}
            y={bounds.minZ}
            width={fullW}
            height={fullH}
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth={Math.max(4, 6 / zoom)}
          />
          {masterFacility.zones.map((z) => {
            const b = z.worldBounds;
            return (
              <g key={z.zoneId}>
                <rect
                  x={b.minX}
                  y={b.minZ}
                  width={b.maxX - b.minX}
                  height={b.maxZ - b.minZ}
                  fill={z.accentHex}
                  fillOpacity={0.11}
                  stroke={z.accentHex}
                  strokeWidth={Math.max(1.5, 2.2 / zoom)}
                  strokeDasharray={`${14 / zoom},${8 / zoom}`}
                />
                <text
                  x={(b.minX + b.maxX) / 2}
                  y={(b.minZ + b.maxZ) / 2}
                  textAnchor="middle"
                  fontSize={Math.max(16, 26 / zoom)}
                  fontWeight={700}
                  fill={z.accentHex}
                  opacity={0.75}
                >
                  {z.zoneId}
                </text>
              </g>
            );
          })}

          {/* Retained Fire-Rated MEP & Enclosed Z05 Rooms */}
          {masterFacility.retainedEnclosures
            .filter((enc) => enc.floorId === pose.floorId)
            .map((enc) => {
              const eb = enc.worldBounds;
              const strokeHex =
                enc.kind === 'fire_rated_mep'
                  ? '#dc2626'
                  : enc.kind === 'glazed_control_tower'
                    ? '#0284c7'
                    : '#334155';
              return (
                <rect
                  key={enc.id}
                  x={eb.minX}
                  y={eb.minZ}
                  width={eb.maxX - eb.minX}
                  height={eb.maxZ - eb.minZ}
                  fill="#ffffff"
                  fillOpacity={0.72}
                  stroke={strokeHex}
                  strokeWidth={Math.max(2.5, 3.5 / zoom)}
                />
              );
            })}

          {/* Z02 Structural Bays outline */}
          {activeField?.modules.map((m) => (
            <rect
              key={m.moduleId}
              x={m.minWorldX}
              y={m.minWorldZ}
              width={m.spanXFt}
              height={m.spanZFt}
              fill="none"
              stroke="#64748b"
              strokeWidth={1.2 / zoom}
              opacity={0.35}
            />
          ))}

          {/* Navigable Pathway Edges & Nodes */}
          {floorNodes.map((node) =>
            node.connectedNodeIds.map((nid) => {
              const target = graph.nodeById.get(nid);
              if (!target || target.floorId !== pose.floorId || target.id < node.id) {
                return null;
              }
              return (
                <line
                  key={`e-${node.id}-${nid}`}
                  x1={node.worldPos[0]}
                  y1={node.worldPos[2]}
                  x2={target.worldPos[0]}
                  y2={target.worldPos[2]}
                  stroke="#0284c7"
                  strokeWidth={2.5 / zoom}
                  opacity={0.45}
                />
              );
            })
          )}

          {floorNodes.map((n) => (
            <circle
              key={n.id}
              cx={n.worldPos[0]}
              cy={n.worldPos[2]}
              r={n.accessibility === 'vertical_personnel' ? 8 / zoom : 5.5 / zoom}
              fill={
                n.accessibility === 'vertical_personnel'
                  ? '#16a34a'
                  : n.accessibility === 'mhe_restricted'
                    ? '#dc2626'
                    : '#0ea5e9'
              }
              opacity={0.85}
            />
          ))}

          {/* Active Route Polyline */}
          {route?.reachable && route.waypointsWorld.length >= 2 && (
            <polyline
              fill="none"
              stroke="#f59e0b"
              strokeWidth={6 / zoom}
              strokeDasharray={`${10 / zoom},${5 / zoom}`}
              points={route.waypointsWorld
                .map((p) => `${p[0]},${p[2]}`)
                .join(' ')}
            />
          )}

          {/* Selected Destination Pin */}
          {destinationPos && (
            <circle
              cx={destinationPos[0]}
              cy={destinationPos[2]}
              r={11 / zoom}
              fill="#e11d48"
              stroke="#ffffff"
              strokeWidth={2.5 / zoom}
            />
          )}

          {/* Live Camera Viewing Cone & Avatar */}
          <polygon
            points={`${pose.x},${pose.z} ${coneLeft[0]},${coneLeft[1]} ${coneRight[0]},${coneRight[1]}`}
            fill="#0284c7"
            fillOpacity={0.28}
          />
          <circle
            cx={pose.x}
            cy={pose.z}
            r={10 / zoom}
            fill="#0284c7"
            stroke="#ffffff"
            strokeWidth={3 / zoom}
          />
        </svg>

        <div style={{ fontSize: 9.5, color: '#64748b', marginTop: 4 }}>
          Click map to jump · Solid = Compound / Enclosed Rooms · Dashed = Open-Plan Zones · Green = Stairs / Elevators
        </div>
      </div>
    </div>
  );
}
