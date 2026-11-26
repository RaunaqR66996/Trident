import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { NOOP_RAYCAST } from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId } from '../../types/viewport';
import { FACILITY_ZONE_TYPE_META } from '../../zoning/facilityZoningDefaults';
import type {
  FacilityZoneDefinition,
  MasterFacilityZoningConfig,
} from '../../zoning/facilityZoningTypes';

interface FacilityZoningLayerProps {
  zoningConfig: MasterFacilityZoningConfig;
  activeFloorIds: readonly FloorLevelId[];
  floorElevations: Readonly<Record<FloorLevelId, number>>;
  floorOffsets: Readonly<Record<FloorLevelId, number>>;
  buildingLengthFt: number;
  buildingWidthFt: number;
  visible: boolean;
  showBoundaries: boolean;
  showNames: boolean;
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string, floorId: FloorLevelId) => void;
  clippingPlanes: THREE.Plane[];
}

function makeZoneLabelTexture(title: string, subLabel: string, strokeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = strokeHex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const trimmed = title.length > 26 ? `${title.slice(0, 24)}…` : title;
    ctx.fillText(trimmed, canvas.width / 2, 62);

    ctx.fillStyle = strokeHex;
    ctx.font = 'bold 26px JetBrains Mono, Consolas, monospace';
    ctx.fillText(subLabel, canvas.width / 2, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const ZoneLabelBillboard = memo(function ZoneLabelBillboard({
  zone,
  y,
  worldX,
  worldZ,
  w,
  d,
  strokeHex,
}: {
  zone: FacilityZoneDefinition;
  y: number;
  worldX: number;
  worldZ: number;
  w: number;
  d: number;
  strokeHex: string;
}) {
  const meta = FACILITY_ZONE_TYPE_META[zone.zoneType];
  const texture = useMemo(
    () =>
      makeZoneLabelTexture(
        zone.name,
        `${meta.shortCode} · ${Math.round(w * d).toLocaleString()} sf`,
        strokeHex,
      ),
    [zone.name, meta.shortCode, w, d, strokeHex],
  );

  useEffect(() => () => texture.dispose(), [texture]);

  const labelW = Math.min(w * 0.86, 56);
  const labelD = Math.min(d * 0.65, labelW * 0.3125);
  if (labelW < 12 || labelD < 6) {
    return null;
  }

  return (
    <mesh
      position={[worldX, y, worldZ]}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={NOOP_RAYCAST}
      renderOrder={4}
    >
      <planeGeometry args={[labelW, labelD]} />
      <meshBasicMaterial map={texture} transparent opacity={0.94} depthWrite={false} />
    </mesh>
  );
});

const FloorZoningGroup = memo(function FloorZoningGroup({
  floorId,
  zones,
  yBase,
  halfLen,
  halfWid,
  showBoundaries,
  showNames,
  selectedZoneId,
  onSelectZone,
  clippingPlanes,
}: {
  floorId: FloorLevelId;
  zones: readonly FacilityZoneDefinition[];
  yBase: number;
  halfLen: number;
  halfWid: number;
  showBoundaries: boolean;
  showNames: boolean;
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string, floorId: FloorLevelId) => void;
  clippingPlanes: THREE.Plane[];
}) {
  const boundaryGeometry = useMemo(() => {
    if (!showBoundaries || zones.length === 0) return null;
    const positions = new Float32Array(zones.length * 8 * 3);
    let offset = 0;
    const yLine = yBase + 0.08;
    for (const z of zones) {
      const x1 = z.rect.minX - halfLen;
      const x2 = z.rect.maxX - halfLen;
      const z1 = z.rect.minY - halfWid;
      const z2 = z.rect.maxY - halfWid;
      const segs = [
        x1, yLine, z1, x2, yLine, z1,
        x2, yLine, z1, x2, yLine, z2,
        x2, yLine, z2, x1, yLine, z2,
        x1, yLine, z2, x1, yLine, z1,
      ];
      positions.set(segs, offset);
      offset += 24;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [zones, yBase, halfLen, halfWid, showBoundaries]);

  useEffect(() => () => boundaryGeometry?.dispose(), [boundaryGeometry]);

  return (
    <group name={`zoning-floor-${floorId}`}>
      {zones.map((zone) => {
        const meta = FACILITY_ZONE_TYPE_META[zone.zoneType];
        const w = zone.rect.maxX - zone.rect.minX;
        const d = zone.rect.maxY - zone.rect.minY;
        const cx = (zone.rect.minX + zone.rect.maxX) / 2 - halfLen;
        const cz = (zone.rect.minY + zone.rect.maxY) / 2 - halfWid;
        const isSelected = zone.id === selectedZoneId;
        return (
          <group key={zone.id}>
            <mesh
              position={[cx, yBase + (isSelected ? 0.065 : 0.05), cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={2}
              onClick={(e) => {
                e.stopPropagation();
                onSelectZone(zone.id, floorId);
              }}
            >
              <planeGeometry args={[w, d]} />
              <meshBasicMaterial
                color={isSelected ? meta.strokeColor : meta.fillColor}
                transparent
                opacity={isSelected ? 0.52 : 0.3}
                depthWrite={false}
                polygonOffset
                polygonOffsetFactor={-1}
                clippingPlanes={clippingPlanes}
              />
            </mesh>
            {showNames && (
              <ZoneLabelBillboard
                zone={zone}
                y={yBase + 0.11}
                worldX={cx}
                worldZ={cz}
                w={w}
                d={d}
                strokeHex={meta.strokeColor}
              />
            )}
          </group>
        );
      })}

      {boundaryGeometry && (
        <lineSegments geometry={boundaryGeometry} raycast={NOOP_RAYCAST} renderOrder={3}>
          <lineBasicMaterial
            color="#0f172a"
            transparent
            opacity={0.72}
            clippingPlanes={clippingPlanes}
          />
        </lineSegments>
      )}
    </group>
  );
});

export const FacilityZoningLayer = memo(function FacilityZoningLayer({
  zoningConfig,
  activeFloorIds,
  floorElevations,
  floorOffsets,
  buildingLengthFt,
  buildingWidthFt,
  visible,
  showBoundaries,
  showNames,
  selectedZoneId,
  onSelectZone,
  clippingPlanes,
}: FacilityZoningLayerProps) {
  if (!visible) {
    return null;
  }

  const halfLen = buildingLengthFt / 2;
  const halfWid = buildingWidthFt / 2;

  return (
    <group name="trident-facility-zoning-root">
      {activeFloorIds.map((floorId) => {
        const yBase = floorElevations[floorId] + (floorOffsets[floorId] ?? 0);
        return (
          <FloorZoningGroup
            key={floorId}
            floorId={floorId}
            zones={zoningConfig.floors[floorId].zones}
            yBase={yBase}
            halfLen={halfLen}
            halfWid={halfWid}
            showBoundaries={showBoundaries}
            showNames={showNames}
            selectedZoneId={selectedZoneId}
            onSelectZone={onSelectZone}
            clippingPlanes={clippingPlanes}
          />
        );
      })}
    </group>
  );
});
