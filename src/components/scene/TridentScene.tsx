import { useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { AutomationFieldData } from '../../model/automationField';
import type { ExplorerSelectionResult } from '../../model/explorerModel';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';
import type {
  GraphicsSettings,
  LodTier,
  RendererTelemetrySnapshot,
} from '../../types/rendering';
import type {
  ClippingPlanesState,
  FloorLevelId,
  ProjectionMode,
  SlabControlState,
  ViewPreset,
  VisibilityState,
} from '../../types/viewport';
import { AutomationFieldLayer } from './AutomationFieldLayer';
import { BuildingDimensions } from './BuildingDimensions';
import { CameraRig, type FocusTargetRequest } from './CameraRig';
import { ConcreteFloorsLayer } from './ConcreteFloorsLayer';
import { ExplodedFloorDetail } from './ExplodedFloorDetail';
import { LoadPathLayer } from './LoadPathLayer';
import { PerformanceProbe } from './PerformanceProbe';
import { SectionCutPlane } from './SectionCutPlane';
import { SiteAndFoundation } from './SiteAndFoundation';
import { StructuralColumns } from './StructuralColumns';
import { StructuralFrameworkLayer } from './StructuralFrameworkLayer';
import { StructuralGrid } from './StructuralGrid';

interface TridentSceneProps {
  model: StructuralModelData;
  floorFields: readonly AutomationFieldData[];
  framework: StructuralFrameworkData;
  explorerSelection: ExplorerSelectionResult;
  floorOffsets: Record<FloorLevelId, number>;
  viewPreset: ViewPreset;
  projectionMode: ProjectionMode;
  clipping: ClippingPlanesState;
  slabControls: SlabControlState;
  visibility: VisibilityState;
  graphics: GraphicsSettings;
  lastRebuildMs: number;
  workerEnabled: boolean;
  telemetryLiveRef: MutableRefObject<RendererTelemetrySnapshot>;
  onTelemetryUpdate: (snapshot: RendererTelemetrySnapshot) => void;
  benchmarkSweepRef: MutableRefObject<{ active: boolean; speedRadPerSec: number }>;
  selectedColumnId: string | null;
  selectedNodeId: string | null;
  selectedMemberId: string | null;
  onSelectColumn: (columnId: string | null) => void;
  onSelectNode: (nodeId: string | null) => void;
  onSelectMember: (memberId: string | null) => void;
  fitCounter: number;
  focusRequest: FocusTargetRequest | null;
}

export function TridentScene({
  model,
  floorFields,
  framework,
  explorerSelection,
  floorOffsets,
  viewPreset,
  projectionMode,
  clipping,
  slabControls,
  visibility,
  graphics,
  lastRebuildMs,
  workerEnabled,
  telemetryLiveRef,
  onTelemetryUpdate,
  benchmarkSweepRef,
  selectedColumnId,
  selectedNodeId,
  selectedMemberId,
  onSelectColumn,
  onSelectNode,
  onSelectMember,
  fitCounter,
  focusRequest,
}: TridentSceneProps) {
  const lodTierRef = useRef<LodTier>('medium');
  const shadowExtent = Math.max(model.config.building.lengthFt, model.config.building.widthFt) * 0.6;
  const shadowRes = graphics.shadowMapSize || 1024;
  const effectiveDpr = Math.max(
    0.5,
    Number((graphics.pixelRatio * graphics.resolutionScale).toFixed(2)),
  );

  const clippingPlanes = useMemo(() => {
    if (viewPreset === 'exploded') return [];
    const planes: THREE.Plane[] = [];
    if (clipping.x.enabled) {
      const sign = clipping.x.flip ? 1 : -1;
      planes.push(
        new THREE.Plane(
          new THREE.Vector3(sign, 0, 0),
          clipping.x.flip ? -clipping.x.positionFt : clipping.x.positionFt,
        ),
      );
    }
    if (clipping.y.enabled) {
      const sign = clipping.y.flip ? 1 : -1;
      planes.push(
        new THREE.Plane(
          new THREE.Vector3(0, sign, 0),
          clipping.y.flip ? -clipping.y.positionFt : clipping.y.positionFt,
        ),
      );
    }
    if (clipping.z.enabled) {
      const sign = clipping.z.flip ? 1 : -1;
      planes.push(
        new THREE.Plane(
          new THREE.Vector3(0, 0, sign),
          clipping.z.flip ? -clipping.z.positionFt : clipping.z.positionFt,
        ),
      );
    }
    return planes;
  }, [clipping, viewPreset]);

  const activeFields = useMemo(() => {
    return floorFields.filter((f) => {
      if (!explorerSelection.activeFloorIds.includes(f.floorId as FloorLevelId)) {
        return false;
      }
      if (
        slabControls.activeBarcodeFloor !== 'all' &&
        f.floorId !== slabControls.activeBarcodeFloor
      ) {
        return false;
      }
      return true;
    });
  }, [floorFields, explorerSelection.activeFloorIds, slabControls.activeBarcodeFloor]);

  const primaryFloor = explorerSelection.selectedFloor;
  const gridElevationOffset =
    primaryFloor === 'L01'
      ? framework.firstFloorFflFt
      : primaryFloor === 'L02'
        ? framework.secondFloorFflFt
        : 0;

  const isMultiFloorOverview =
    explorerSelection.activeFloorIds.length > 1 && explorerSelection.isEntireFloor;

  const shadowDirtyKey = `${viewPreset}|${explorerSelection.activeFloorIds.join(',')}|${explorerSelection.activeModuleIds.size}|${floorOffsets.L01}|${floorOffsets.L02}|${visibility.columns}|${visibility.concreteSlabs}|${visibility.primaryGirders}|${visibility.secondaryBeams}|${visibility.trusses}|${graphics.shadowsEnabled}|${shadowRes}|${slabControls.explodeFactor}`;
  const sceneDirtyKey = `${shadowDirtyKey}|${JSON.stringify(visibility)}|${JSON.stringify(clipping)}|${JSON.stringify(slabControls)}|${selectedColumnId}|${selectedNodeId}|${selectedMemberId}|${graphics.lodBias}|${effectiveDpr}|${graphics.renderMode}|${lastRebuildMs}`;

  return (
    <Canvas
      key={graphics.antialias ? 'webgl2-aa-on' : 'webgl2-aa-off'}
      frameloop={graphics.renderMode === 'continuous' ? 'always' : 'demand'}
      shadows={graphics.shadowsEnabled ? 'soft' : false}
      dpr={effectiveDpr}
      gl={{
        antialias: graphics.antialias,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
        stencil: false,
        localClippingEnabled: true,
      }}
      onPointerMissed={() => {
        onSelectColumn(null);
        onSelectNode(null);
        onSelectMember(null);
      }}
    >
      <color attach="background" args={['#edf1f5']} />

      <ambientLight intensity={0.44} color="#f4f7fb" />
      <hemisphereLight args={['#ffffff', '#94a3b8', 0.65]} />

      <directionalLight
        position={[520, 720, 440]}
        intensity={1.35}
        color="#fffdf9"
        castShadow={graphics.shadowsEnabled}
        shadow-mapSize={[shadowRes, shadowRes]}
        shadow-radius={3}
        shadow-bias={-0.0003}
        shadow-normalBias={0.08}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-near={100}
        shadow-camera-far={2400}
      />

      <directionalLight position={[-480, 320, -380]} intensity={0.45} color="#dbeafe" />

      <PerformanceProbe
        renderMode={graphics.renderMode}
        sceneDirtyKey={sceneDirtyKey}
        shadowDirtyKey={shadowDirtyKey}
        shadowsEnabled={graphics.shadowsEnabled}
        lodTierRef={lodTierRef}
        lastRebuildMs={lastRebuildMs}
        workerEnabled={workerEnabled}
        onTelemetryUpdate={onTelemetryUpdate}
        telemetryLiveRef={telemetryLiveRef}
      />

      <CameraRig
        model={model}
        floorFields={floorFields}
        framework={framework}
        explorerSelection={explorerSelection}
        floorOffsets={floorOffsets}
        viewPreset={viewPreset}
        projectionMode={projectionMode}
        fitCounter={fitCounter}
        focusRequest={focusRequest}
        benchmarkSweepRef={benchmarkSweepRef}
      />

      {viewPreset === 'exploded' ? (
        <ExplodedFloorDetail
          structuralModel={model}
          framework={framework}
          explodeFactor={slabControls.explodeFactor}
          slabOpacity={slabControls.slabOpacity}
          shadowsEnabled={graphics.shadowsEnabled}
        />
      ) : (
        <>
          <SiteAndFoundation
            model={model}
            activeFloorIds={explorerSelection.activeFloorIds}
            activeModules={explorerSelection.activeModules}
            isEntireFloor={explorerSelection.isEntireFloor}
            clippingPlanes={clippingPlanes}
            showGroundSlab={visibility.concreteSlabs && slabControls.showGroundSlab}
            slabOpacity={slabControls.slabOpacity}
            shadowsEnabled={graphics.shadowsEnabled}
          />

          <StructuralGrid
            model={model}
            visible={visibility.grid}
            elevationOffsetFt={gridElevationOffset}
          />

          <BuildingDimensions
            model={model}
            visible={visibility.dimensions}
            elevationOffsetFt={gridElevationOffset}
          />

          <ConcreteFloorsLayer
            structuralModel={model}
            framework={framework}
            activeFloorIds={explorerSelection.activeFloorIds}
            activeModules={explorerSelection.activeModules}
            isEntireFloor={explorerSelection.isEntireFloor}
            floorOffsets={floorOffsets}
            visibility={visibility}
            slabControls={slabControls}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={graphics.shadowsEnabled}
          />

          {visibility.automationGrid &&
            activeFields.map((fieldItem) => {
              const yOff =
                fieldItem.floorId === 'L01'
                  ? floorOffsets.L01
                  : fieldItem.floorId === 'L02'
                    ? floorOffsets.L02
                    : 0;
              return (
                <AutomationFieldLayer
                  key={`nav-${fieldItem.floorId}`}
                  structuralModel={model}
                  field={fieldItem}
                  activeModuleIds={explorerSelection.activeModuleIds}
                  yOffset={yOff}
                  visibility={visibility}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={onSelectNode}
                  clippingPlanes={clippingPlanes}
                  isMultiFloorOverview={isMultiFloorOverview}
                  lodBias={graphics.lodBias}
                  lodTierRef={lodTierRef}
                />
              );
            })}

          <StructuralColumns
            model={model}
            framework={framework}
            activeColumnIds={explorerSelection.activeColumnIds}
            activeFloorIds={explorerSelection.activeFloorIds}
            floorOffsets={floorOffsets}
            visible={visibility.columns}
            selectedColumnId={selectedColumnId}
            onSelectColumn={onSelectColumn}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={graphics.shadowsEnabled}
          />

          <StructuralFrameworkLayer
            structuralModel={model}
            framework={framework}
            activeFloorIds={explorerSelection.activeFloorIds}
            activeModuleIds={explorerSelection.activeModuleIds}
            activeModules={explorerSelection.activeModules}
            activeColumnIds={explorerSelection.activeColumnIds}
            isEntireFloor={explorerSelection.isEntireFloor}
            floorOffsets={floorOffsets}
            visibility={visibility}
            selectedMemberId={selectedMemberId}
            onSelectMember={onSelectMember}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={graphics.shadowsEnabled}
          />

          <LoadPathLayer
            framework={framework}
            activeFloorIds={explorerSelection.activeFloorIds}
            activeModules={explorerSelection.activeModules}
            isEntireFloor={explorerSelection.isEntireFloor}
            floorOffsets={floorOffsets}
            visible={visibility.loadPaths}
          />

          <SectionCutPlane
            structuralModel={model}
            framework={framework}
            clipping={clipping}
            maxVisualY={explorerSelection.bounds.maxY}
          />
        </>
      )}
    </Canvas>
  );
}
