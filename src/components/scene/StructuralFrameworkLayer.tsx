import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { FRAMING_SYSTEM_META } from '../../config/buildingConfig';
import type { AutomationModuleData } from '../../model/automationField';
import type {
  StructuralFrameworkData,
  StructuralMemberData,
} from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';
import {
  getSharedUnitBox,
  getSharedUnitPlane,
  NOOP_RAYCAST,
} from '../../rendering/gpuResourceRegistry';
import type { FloorLevelId, VisibilityState } from '../../types/viewport';
import { createColumnBadgeTexture, createDimensionLabelTexture } from './textureUtils';

interface StructuralFrameworkLayerProps {
  structuralModel: StructuralModelData;
  framework: StructuralFrameworkData;
  activeFloorIds: readonly FloorLevelId[];
  activeModuleIds: ReadonlySet<string>;
  activeModules: readonly AutomationModuleData[];
  activeColumnIds: ReadonlySet<string>;
  isEntireFloor: boolean;
  floorOffsets: Record<FloorLevelId, number>;
  visibility: VisibilityState;
  selectedMemberId: string | null;
  onSelectMember: (memberId: string | null) => void;
  clippingPlanes: THREE.Plane[];
  shadowsEnabled: boolean;
}

interface BoxInstanceSpec {
  pos: [number, number, number];
  scale: [number, number, number];
  rotX?: number;
  rotZ?: number;
  memberId: string;
}

interface BoxInstancedBatchProps {
  name: string;
  items: readonly BoxInstanceSpec[];
  visible: boolean;
  unitBoxGeometry: THREE.BoxGeometry;
  material: THREE.Material;
  onSelectMember: (memberId: string) => void;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function BoxInstancedBatch({
  name,
  items,
  visible,
  unitBoxGeometry,
  material,
  onSelectMember,
  castShadow = true,
  receiveShadow = true,
}: BoxInstancedBatchProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !visible || items.length === 0) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      dummy.rotation.set(it.rotX ?? 0, 0, it.rotZ ?? 0);
      dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, visible]);

  if (!visible || items.length === 0) {
    return null;
  }

  return (
    <instancedMesh
      key={`${name}-${items.length}`}
      name={name}
      ref={meshRef}
      args={[unitBoxGeometry, material, items.length]}
      frustumCulled
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        if (typeof e.instanceId === 'number') {
          const picked = items[e.instanceId];
          if (picked) {
            onSelectMember(picked.memberId);
          }
        }
      }}
    />
  );
}

function pushIBeamParts(
  target: BoxInstanceSpec[],
  m: StructuralMemberData,
  yOff: number,
  flangeThickness: number,
  webThickness: number,
) {
  const isEW = m.orientation === 'EW';
  const len = m.clearSpanFt;
  const cx = m.centerPos.x;
  const cz = m.centerPos.z;
  const topFlangeY = m.topElevationFt + yOff - flangeThickness / 2;
  const botFlangeY = m.bottomElevationFt + yOff + flangeThickness / 2;
  const webH = Math.max(0.2, m.depthFt - flangeThickness * 2);
  const webY = m.bottomElevationFt + yOff + flangeThickness + webH / 2;

  const flangeScale: [number, number, number] = isEW
    ? [len, flangeThickness, m.widthFt]
    : [m.widthFt, flangeThickness, len];
  const webScale: [number, number, number] = isEW
    ? [len, webH, webThickness]
    : [webThickness, webH, len];

  target.push(
    { pos: [cx, topFlangeY, cz], scale: flangeScale, memberId: m.id },
    { pos: [cx, botFlangeY, cz], scale: flangeScale, memberId: m.id },
    { pos: [cx, webY, cz], scale: webScale, memberId: m.id },
  );
}

function pushTrussParts(
  target: BoxInstanceSpec[],
  m: StructuralMemberData,
  yOff: number,
  chordSize: number,
  webSize: number,
  defaultPanels: number,
) {
  const isEW = m.orientation === 'EW';
  const len = m.clearSpanFt;
  const panels = Math.max(4, m.panelCount ?? defaultPanels);
  const cx = m.centerPos.x;
  const cz = m.centerPos.z;

  const topChordY = m.topElevationFt + yOff - chordSize / 2;
  const botChordY = m.bottomElevationFt + yOff + chordSize / 2;
  const innerH = Math.max(0.5, m.depthFt - chordSize * 2);
  const midY = (topChordY + botChordY) / 2;

  const chordScale: [number, number, number] = isEW
    ? [len, chordSize, m.widthFt]
    : [m.widthFt, chordSize, len];

  target.push(
    { pos: [cx, topChordY, cz], scale: chordScale, memberId: m.id },
    { pos: [cx, botChordY, cz], scale: chordScale, memberId: m.id },
  );

  const panelStep = len / panels;
  const startCoord = isEW ? m.startPos.x : m.startPos.z;

  for (let i = 0; i <= panels; i++) {
    const p = startCoord + i * panelStep;
    target.push({
      pos: isEW ? [p, midY, cz] : [cx, midY, p],
      scale: [webSize, innerH, webSize],
      memberId: m.id,
    });
  }

  const dy = topChordY - botChordY;
  const diagLen = Math.hypot(panelStep, dy);
  for (let i = 0; i < panels; i++) {
    const pMid = startCoord + (i + 0.5) * panelStep;
    const slopeSign = i % 2 === 0 ? 1 : -1;
    const angle = Math.atan2(dy * slopeSign, panelStep);
    if (isEW) {
      target.push({
        pos: [pMid, midY, cz],
        scale: [diagLen, webSize, webSize],
        rotZ: angle,
        memberId: m.id,
      });
    } else {
      target.push({
        pos: [cx, midY, pMid],
        scale: [webSize, webSize, diagLen],
        rotX: -angle,
        memberId: m.id,
      });
    }
  }
}

export const StructuralFrameworkLayer = memo(function StructuralFrameworkLayer({
  structuralModel,
  framework,
  activeFloorIds,
  activeModuleIds,
  activeModules,
  activeColumnIds,
  isEntireFloor,
  floorOffsets,
  visibility,
  selectedMemberId,
  onSelectMember,
  clippingPlanes,
  shadowsEnabled,
}: StructuralFrameworkLayerProps) {
  const fwCfg = structuralModel.config.framework;

  const isPrimaryInActiveModules = (m: StructuralMemberData) => {
    if (isEntireFloor) return true;
    return activeModules.some(
      (mod) =>
        m.centerPos.x >= mod.minWorldX - 0.5 &&
        m.centerPos.x <= mod.maxWorldX + 0.5 &&
        m.centerPos.z >= mod.minWorldZ - 0.5 &&
        m.centerPos.z <= mod.maxWorldZ + 0.5,
    );
  };

  const getOffset = (floorId: string) =>
    floorId === 'L01' ? floorOffsets.L01 : floorId === 'L02' ? floorOffsets.L02 : 0;

  const batches = useMemo(() => {
    const steelGirderParts: BoxInstanceSpec[] = [];
    const trussParts: BoxInstanceSpec[] = [];
    const hybridConcreteParts: BoxInstanceSpec[] = [];
    const hybridSteelCapParts: BoxInstanceSpec[] = [];
    const secondaryBeamParts: BoxInstanceSpec[] = [];
    const steelConnectionParts: BoxInstanceSpec[] = [];
    const concreteConnectionParts: BoxInstanceSpec[] = [];

    for (const m of framework.primaryMembers) {
      if (!activeFloorIds.includes(m.floorId as FloorLevelId)) continue;
      if (!isPrimaryInActiveModules(m)) continue;
      const yOff = getOffset(m.floorId);

      if (m.kind === 'truss') {
        pushTrussParts(
          trussParts,
          m,
          yOff,
          fwCfg.trussChordSizeFt,
          fwCfg.trussWebSizeFt,
          fwCfg.trussPanelCount,
        );
      } else if (m.framingSystem === 'hybrid_steel_concrete') {
        const isEW = m.orientation === 'EW';
        const capH = 0.55;
        const stemH = Math.max(1, m.depthFt - capH);
        const capY = m.topElevationFt + yOff - capH / 2;
        const stemY = m.bottomElevationFt + yOff + stemH / 2;

        hybridSteelCapParts.push({
          pos: [m.centerPos.x, capY, m.centerPos.z],
          scale: isEW
            ? [m.clearSpanFt, capH, m.widthFt + 0.35]
            : [m.widthFt + 0.35, capH, m.clearSpanFt],
          memberId: m.id,
        });
        hybridConcreteParts.push({
          pos: [m.centerPos.x, stemY, m.centerPos.z],
          scale: isEW
            ? [m.clearSpanFt, stemH, m.widthFt]
            : [m.widthFt, stemH, m.clearSpanFt],
          memberId: m.id,
        });
      } else {
        pushIBeamParts(
          steelGirderParts,
          m,
          yOff,
          fwCfg.deepGirderFlangeThicknessFt,
          fwCfg.deepGirderWebThicknessFt,
        );
      }
    }

    for (const sb of framework.secondaryBeams) {
      if (!activeFloorIds.includes(sb.floorId as FloorLevelId)) continue;
      if (sb.moduleId && !activeModuleIds.has(sb.moduleId)) continue;
      pushIBeamParts(secondaryBeamParts, sb, getOffset(sb.floorId), 0.22, 0.2);
    }

    for (const conn of framework.connections) {
      if (!activeFloorIds.includes(conn.floorId as FloorLevelId)) continue;
      if (!conn.connectedColumnIds.some((cid) => activeColumnIds.has(cid))) continue;
      const spec: BoxInstanceSpec = {
        pos: [
          conn.centerPos.x,
          conn.centerPos.y + getOffset(conn.floorId),
          conn.centerPos.z,
        ],
        scale: [conn.widthFt, conn.depthFt, conn.widthFt],
        memberId: conn.id,
      };
      if (conn.framingSystem === 'hybrid_steel_concrete') {
        concreteConnectionParts.push(spec);
      } else {
        steelConnectionParts.push(spec);
      }
    }

    return {
      steelGirderParts,
      trussParts,
      hybridConcreteParts,
      hybridSteelCapParts,
      secondaryBeamParts,
      steelConnectionParts,
      concreteConnectionParts,
    };
  }, [
    framework,
    activeFloorIds,
    activeModuleIds,
    activeModules,
    activeColumnIds,
    isEntireFloor,
    floorOffsets,
    fwCfg,
  ]);

  const unitBoxGeometry = useMemo(() => getSharedUnitBox(), []);
  const unitPlaneGeometry = useMemo(() => getSharedUnitPlane(), []);

  const materials = useMemo(() => {
    const common = {
      clippingPlanes,
      clipShadows: true,
      side: THREE.DoubleSide,
    };
    return {
      steelGirder: new THREE.MeshStandardMaterial({
        ...common,
        color: '#2d3b4e',
        roughness: 0.48,
        metalness: 0.48,
      }),
      truss: new THREE.MeshStandardMaterial({
        ...common,
        color: '#3f5166',
        roughness: 0.46,
        metalness: 0.5,
      }),
      hybridConcrete: new THREE.MeshStandardMaterial({
        ...common,
        color: '#88929e',
        roughness: 0.85,
        metalness: 0.06,
      }),
      hybridSteelCap: new THREE.MeshStandardMaterial({
        ...common,
        color: '#334155',
        roughness: 0.5,
        metalness: 0.45,
      }),
      secondaryBeam: new THREE.MeshStandardMaterial({
        ...common,
        color: '#526071',
        roughness: 0.54,
        metalness: 0.38,
      }),
      steelConnection: new THREE.MeshStandardMaterial({
        ...common,
        color: '#1e293b',
        roughness: 0.45,
        metalness: 0.55,
      }),
      concreteConnection: new THREE.MeshStandardMaterial({
        ...common,
        color: '#64748b',
        roughness: 0.78,
        metalness: 0.12,
      }),
      shaftFill: new THREE.MeshBasicMaterial({
        color: '#8b5cf6',
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    };
  }, [clippingPlanes]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const scopedShafts = useMemo(() => {
    return framework.shafts.filter(
      (s) =>
        activeFloorIds.includes(s.floorId as FloorLevelId) &&
        activeModuleIds.has(s.moduleId),
    );
  }, [framework.shafts, activeFloorIds, activeModuleIds]);

  const shaftOutlineGeometry = useMemo(() => {
    const pts: number[] = [];
    for (const s of scopedShafts) {
      const yBase =
        s.floorId === 'L01'
          ? framework.firstFloorFflFt + floorOffsets.L01
          : framework.secondFloorFflFt + floorOffsets.L02;
      const y = yBase + 0.15;
      pts.push(s.minWorldX, y, s.minWorldZ, s.maxWorldX, y, s.minWorldZ);
      pts.push(s.maxWorldX, y, s.minWorldZ, s.maxWorldX, y, s.maxWorldZ);
      pts.push(s.maxWorldX, y, s.maxWorldZ, s.minWorldX, y, s.maxWorldZ);
      pts.push(s.minWorldX, y, s.maxWorldZ, s.minWorldX, y, s.minWorldZ);
      pts.push(s.minWorldX, y, s.minWorldZ, s.maxWorldX, y, s.maxWorldZ);
      pts.push(s.maxWorldX, y, s.minWorldZ, s.minWorldX, y, s.maxWorldZ);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geom;
  }, [scopedShafts, framework.firstFloorFflFt, framework.secondFloorFflFt, floorOffsets]);

  useEffect(() => {
    return () => {
      shaftOutlineGeometry.dispose();
    };
  }, [shaftOutlineGeometry]);

  const shaftPadsRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = shaftPadsRef.current;
    if (!mesh || !visibility.shaftReservations || scopedShafts.length === 0) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < scopedShafts.length; i++) {
      const s = scopedShafts[i];
      const yBase =
        s.floorId === 'L01'
          ? framework.firstFloorFflFt + floorOffsets.L01
          : framework.secondFloorFflFt + floorOffsets.L02;
      dummy.position.set(s.centerX, yBase + 0.05, s.centerZ);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(s.widthFt, s.depthFt, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [
    scopedShafts,
    visibility.shaftReservations,
    framework.firstFloorFflFt,
    framework.secondFloorFflFt,
    floorOffsets,
  ]);

  const shaftBadgeAsset = useMemo(() => {
    return createDimensionLabelTexture('VTC / MEP SHAFT', 'RESERVED OPENING');
  }, []);

  useEffect(() => {
    return () => {
      shaftBadgeAsset.texture.dispose();
    };
  }, [shaftBadgeAsset]);

  const compareZoneBanners = useMemo(() => {
    if (framework.framingMode !== 'compare' || !isEntireFloor) return null;
    const { xLines } = structuralModel;
    const baysX = structuralModel.baysX;
    if (baysX < 3) return null;
    const z1 = Math.max(1, Math.round(baysX * 0.3));
    const z2 = Math.max(z1 + 1, Math.round(baysX * 0.7));

    return [
      {
        x: (xLines[0].worldPositionFt + xLines[z1].worldPositionFt) / 2,
        asset: createDimensionLabelTexture(
          'ZONE A · DEEP STEEL',
          FRAMING_SYSTEM_META.deep_steel_girder.shortCode,
        ),
      },
      {
        x: (xLines[z1].worldPositionFt + xLines[z2].worldPositionFt) / 2,
        asset: createDimensionLabelTexture(
          'ZONE B · STEEL TRUSSES',
          FRAMING_SYSTEM_META.long_span_truss.shortCode,
        ),
      },
      {
        x: (xLines[z2].worldPositionFt + xLines[baysX].worldPositionFt) / 2,
        asset: createDimensionLabelTexture(
          'ZONE C · HYBRID COMPOSITE',
          FRAMING_SYSTEM_META.hybrid_steel_concrete.shortCode,
        ),
      },
    ];
  }, [framework.framingMode, structuralModel, isEntireFloor]);

  useEffect(() => {
    return () => {
      compareZoneBanners?.forEach((b) => b.asset.texture.dispose());
    };
  }, [compareZoneBanners]);

  const selectedMember = selectedMemberId
    ? framework.memberById.get(selectedMemberId) ?? null
    : null;
  const selectedInScope =
    selectedMember && activeFloorIds.includes(selectedMember.floorId as FloorLevelId)
      ? selectedMember
      : null;

  const selectedBadge = useMemo(() => {
    if (!selectedInScope) return null;
    return createColumnBadgeTexture(selectedInScope.id, selectedInScope.profileLabel);
  }, [selectedInScope]);

  useEffect(() => {
    return () => {
      selectedBadge?.texture.dispose();
    };
  }, [selectedBadge]);

  const connectedHighlights = useMemo(() => {
    if (!selectedInScope) return [];
    return selectedInScope.connectedMemberIds
      .map((id) => framework.memberById.get(id))
      .filter((m): m is StructuralMemberData => m !== undefined);
  }, [selectedInScope, framework.memberById]);

  const renderMemberHighlightBox = (
    m: StructuralMemberData,
    color: string,
    opacity: number,
    wireframe: boolean,
  ) => {
    const isEW = m.orientation === 'EW';
    const isNode = m.orientation === 'NODE';
    const sx = isNode ? m.widthFt + 0.8 : isEW ? m.clearSpanFt + 0.5 : m.widthFt + 0.8;
    const sz = isNode ? m.widthFt + 0.8 : isEW ? m.widthFt + 0.8 : m.clearSpanFt + 0.5;
    const sy = m.depthFt + 0.6;
    const yOff = getOffset(m.floorId);
    return (
      <mesh
        key={`hl-${m.id}-${wireframe ? 'w' : 's'}`}
        position={[m.centerPos.x, m.centerPos.y + yOff, m.centerPos.z]}
        raycast={NOOP_RAYCAST}
      >
        <boxGeometry args={[sx, sy, sz]} />
        <meshBasicMaterial
          color={color}
          transparent={!wireframe}
          opacity={opacity}
          wireframe={wireframe}
          depthWrite={false}
        />
      </mesh>
    );
  };

  const bannerBaseY =
    (activeFloorIds.includes('L02')
      ? framework.secondFloorFflFt + floorOffsets.L02
      : framework.firstFloorFflFt + floorOffsets.L01) + 22;

  return (
    <group name="structural-framework-layer">
      <BoxInstancedBatch
        name="primary-steel-girders"
        items={batches.steelGirderParts}
        visible={visibility.primaryGirders}
        unitBoxGeometry={unitBoxGeometry}
        material={materials.steelGirder}
        onSelectMember={onSelectMember}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
      />
      <BoxInstancedBatch
        name="primary-hybrid-concrete"
        items={batches.hybridConcreteParts}
        visible={visibility.primaryGirders}
        unitBoxGeometry={unitBoxGeometry}
        material={materials.hybridConcrete}
        onSelectMember={onSelectMember}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
      />
      <BoxInstancedBatch
        name="primary-hybrid-caps"
        items={batches.hybridSteelCapParts}
        visible={visibility.primaryGirders}
        unitBoxGeometry={unitBoxGeometry}
        material={materials.hybridSteelCap}
        onSelectMember={onSelectMember}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
      />

      <BoxInstancedBatch
        name="primary-trusses"
        items={batches.trussParts}
        visible={visibility.trusses}
        unitBoxGeometry={unitBoxGeometry}
        material={materials.truss}
        onSelectMember={onSelectMember}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
      />

      <BoxInstancedBatch
        name="secondary-beams"
        items={batches.secondaryBeamParts}
        visible={visibility.secondaryBeams}
        unitBoxGeometry={unitBoxGeometry}
        material={materials.secondaryBeam}
        onSelectMember={onSelectMember}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
      />

      <BoxInstancedBatch
        name="connections-steel"
        items={batches.steelConnectionParts}
        visible={visibility.structuralConnections}
        unitBoxGeometry={unitBoxGeometry}
        material={materials.steelConnection}
        onSelectMember={onSelectMember}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
      />
      <BoxInstancedBatch
        name="connections-concrete"
        items={batches.concreteConnectionParts}
        visible={visibility.structuralConnections}
        unitBoxGeometry={unitBoxGeometry}
        material={materials.concreteConnection}
        onSelectMember={onSelectMember}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
      />

      {visibility.shaftReservations && scopedShafts.length > 0 && (
        <group name="shaft-reservations">
          <lineSegments geometry={shaftOutlineGeometry} raycast={NOOP_RAYCAST}>
            <lineBasicMaterial color="#7c3aed" />
          </lineSegments>
          <instancedMesh
            key={`shaft-pads-${scopedShafts.length}`}
            ref={shaftPadsRef}
            args={[unitPlaneGeometry, materials.shaftFill, scopedShafts.length]}
            frustumCulled
            raycast={NOOP_RAYCAST}
          />
          {scopedShafts.map((s) => {
            const yBase =
              s.floorId === 'L01'
                ? framework.firstFloorFflFt + floorOffsets.L01
                : framework.secondFloorFflFt + floorOffsets.L02;
            return (
              <sprite
                key={s.id}
                position={[s.centerX, yBase + 9, s.centerZ]}
                scale={[7 * shaftBadgeAsset.aspect, 7, 1]}
                raycast={NOOP_RAYCAST}
              >
                <spriteMaterial map={shaftBadgeAsset.texture} transparent depthTest={false} />
              </sprite>
            );
          })}
        </group>
      )}

      {compareZoneBanners &&
        compareZoneBanners.map((b, idx) => (
          <sprite
            key={`cmp-zone-${idx}`}
            position={[
              b.x,
              bannerBaseY,
              -structuralModel.config.building.widthFt / 2 - 20,
            ]}
            scale={[18 * b.asset.aspect, 18, 1]}
            raycast={NOOP_RAYCAST}
          >
            <spriteMaterial map={b.asset.texture} transparent depthWrite={false} />
          </sprite>
        ))}

      {selectedInScope && (
        <group name="selected-structural-member">
          {renderMemberHighlightBox(selectedInScope, '#0284c7', 0.42, false)}
          {renderMemberHighlightBox(selectedInScope, '#0369a1', 1, true)}

          {connectedHighlights.map((cm) =>
            renderMemberHighlightBox(cm, '#38bdf8', 0.22, false),
          )}

          {selectedBadge && (
            <sprite
              position={[
                selectedInScope.centerPos.x,
                selectedInScope.topElevationFt + getOffset(selectedInScope.floorId) + 14,
                selectedInScope.centerPos.z,
              ]}
              scale={[13 * selectedBadge.aspect, 13, 1]}
              raycast={NOOP_RAYCAST}
            >
              <spriteMaterial map={selectedBadge.texture} transparent depthTest={false} />
            </sprite>
          )}
        </group>
      )}
    </group>
  );
});
