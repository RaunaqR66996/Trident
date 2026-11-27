import { memo, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { AutomationFieldData } from '../../model/automationField';
import type { ExplorerSelectionResult } from '../../model/explorerModel';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';
import type {
  AmrAnimationDemo,
  AmrRackCompatibilityReport as AmrToRackReport,
  AmrRobotModel,
  AmrStatusMode,
} from '../../equipment/amrRobotTypes';
import type {
  InductionSequencePhase,
  InductionStationModel,
} from '../../equipment/inductionStationTypes';
import type {
  ChargingDemoPhase,
  ChargingMaintenanceModel,
} from '../../equipment/chargingMaintenanceTypes';
import type {
  OutboundSequencePhase,
  OutboundStationModel,
} from '../../equipment/outboundStationTypes';
import type { FacilityDeploymentData } from '../../equipment/facilityDeploymentTypes';
import type {
  FitScopeMode,
  MacroZoneSelection,
  MasterFacilityData,
  PrimaryZoneId,
  ZoneVisibilityMap,
} from '../../facility/masterFacilityTypes';
import { DEFAULT_ZONE_VISIBILITY } from '../../facility/masterFacilityModel';
import type { InboundOperationsData } from '../../inbound/inboundOperationsTypes';
import type { OutboundOperationsData } from '../../outbound/outboundOperationsTypes';
import type { ReserveStorageModel } from '../../reserve/reserveStorageTypes';
import type { VerticalTransportModel } from '../../vertical/verticalTransportTypes';
import type {
  WalkCameraPose,
  WalkNavigationGraph,
  WalkNavigationMode,
  WalkRouteResult,
  WalkSavedEngineeringSnapshot,
  WalkSettingsState,
  WalkSpatialCollisionGrid,
} from '../../walk/tridentWalkTypes';
import type { WalkTargetPoseRequest } from './CameraRig';
import { resolveWalkRenderState } from '../../walk/walkVisibilityModel';
import type { MasterFacilityZoningConfig } from '../../zoning/facilityZoningTypes';
import type {
  EquipmentLodPreviewMode,
  EquipmentPrototypeDefinition,
  RobotRackCompatibilityReport,
} from '../../equipment/equipmentTypes';
import type {
  RackGridCompatibilityReport,
  StorageRackModel,
} from '../../equipment/storageRackTypes';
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
  ViewportMouseControls,
  VisibilityState,
} from '../../types/viewport';
import { DEFAULT_VIEWPORT_MOUSE_CONTROLS } from '../../types/viewport';
import { AutomationFieldLayer } from './AutomationFieldLayer';
import { BuildingDimensions } from './BuildingDimensions';
import { CameraRig, type FocusTargetRequest } from './CameraRig';
import { ConcreteFloorsLayer } from './ConcreteFloorsLayer';
import { ChargingMaintenanceStage } from './ChargingMaintenanceStage';
import { EquipmentLibraryStage } from './EquipmentLibraryStage';
import { FacilityEquipmentLayer } from './FacilityEquipmentLayer';
import { FacilityZoningLayer } from './FacilityZoningLayer';
import { InboundOperationsLayer } from './InboundOperationsLayer';
import { InductionStationStage } from './InductionStationStage';
import { MasterFacilityEnvelopeLayer } from './MasterFacilityEnvelopeLayer';
import { OutboundOperationsLayer } from './OutboundOperationsLayer';
import { OutboundStationStage } from './OutboundStationStage';
import { ReserveStorageLayer } from './ReserveStorageLayer';
import { RobotInspectionStage } from './RobotInspectionStage';
import { VerticalTransportLayer } from './VerticalTransportLayer';
import { ExplodedFloorDetail } from './ExplodedFloorDetail';
import { LoadPathLayer } from './LoadPathLayer';
import { PerformanceProbe } from './PerformanceProbe';
import { SectionCutPlane } from './SectionCutPlane';
import { SiteAndFoundation } from './SiteAndFoundation';
import { StructuralColumns } from './StructuralColumns';
import { StructuralFrameworkLayer } from './StructuralFrameworkLayer';
import { StructuralGrid } from './StructuralGrid';
import { TridentWalkLayer } from './TridentWalkLayer';

export interface EquipmentViewerSceneState {
  readonly subMode: 'racks' | 'robots' | 'induction' | 'outbound' | 'charging_maint' | 'other';
  readonly equipment: EquipmentPrototypeDefinition;
  readonly rackModel: StorageRackModel;
  readonly isRackInspectionMode: boolean;
  readonly showLoadedInventory: boolean;
  readonly showDimensions: boolean;
  readonly showBarcodeCellPad: boolean;
  readonly gridValidation: RackGridCompatibilityReport;
  readonly lodPreview: EquipmentLodPreviewMode;
  readonly rotationDeg: number;
  readonly showFootprint: boolean;
  readonly showTurningEnvelope: boolean;
  readonly showDockingInterfaces: boolean;
  readonly showCellGrid: boolean;
  readonly pairTestActive: boolean;
  readonly pairRobot: EquipmentPrototypeDefinition;
  readonly pairRack: EquipmentPrototypeDefinition;
  readonly pairDocked: boolean;
  readonly compatibilityReport: RobotRackCompatibilityReport;
  readonly amrRobot: AmrRobotModel;
  readonly amrPairedRack: StorageRackModel;
  readonly amrCompatibilityReport: AmrToRackReport;
  readonly amrShowPairedRack: boolean;
  readonly amrAnimationDemo: AmrAnimationDemo;
  readonly amrAnimationPlaying: boolean;
  readonly amrManualLiftFraction: number;
  readonly amrStatusMode: AmrStatusMode;
  readonly inductionStation: InductionStationModel;
  readonly inductionSequencePhase: InductionSequencePhase;
  readonly inductionSequencePlaying: boolean;
  readonly inductionShowBufferRacks: boolean;
  readonly inductionShowSeparationZone: boolean;
  readonly outboundStation: OutboundStationModel;
  readonly outboundSequencePhase: OutboundSequencePhase;
  readonly outboundSequencePlaying: boolean;
  readonly outboundShowSeparationZone: boolean;
  readonly chargingMaintModel: ChargingMaintenanceModel;
  readonly chargingDemoPhase: ChargingDemoPhase;
  readonly chargingDemoPlaying: boolean;
  readonly chargingShowSpareRobots: boolean;
  readonly chargingShowHighwayZone: boolean;
}

interface TridentSceneProps {
  model: StructuralModelData;
  masterFacility?: MasterFacilityData;
  zoneVisibility?: ZoneVisibilityMap;
  selectedMacroZone?: MacroZoneSelection;
  fitScope?: FitScopeMode;
  onSelectMacroZone?: (zoneId: PrimaryZoneId) => void;
  inboundOperations?: InboundOperationsData;
  selectedInboundAssetId?: string | null;
  onSelectInboundAsset?: (assetId: string) => void;
  reserveStorage?: ReserveStorageModel;
  selectedReserveBlockId?: string | null;
  onSelectReserveBlock?: (blockId: string) => void;
  outboundOperations?: OutboundOperationsData;
  selectedOutboundAssetId?: string | null;
  onSelectOutboundAsset?: (assetId: string) => void;
  verticalTransport?: VerticalTransportModel;
  selectedVerticalAssetId?: string | null;
  onSelectVerticalAsset?: (assetId: string) => void;
  walkMode?: WalkNavigationMode;
  walkGraph?: WalkNavigationGraph;
  walkCollisionGrid?: WalkSpatialCollisionGrid;
  walkSettings?: WalkSettingsState;
  walkActiveFloorId?: FloorLevelId;
  walkActiveNodeId?: string | null;
  walkRoute?: WalkRouteResult | null;
  walkTargetPose?: WalkTargetPoseRequest | null;
  walkRestoreSnapshot?: WalkSavedEngineeringSnapshot | null;
  selectedHighlightPos?: readonly [number, number, number] | null;
  onSelectWalkNode?: (nodeId: string) => void;
  onWalkMoveToPoint?: (x: number, z: number, floorId: FloorLevelId) => void;
  onSaveEngineeringSnapshot?: (snapshot: WalkSavedEngineeringSnapshot) => void;
  onWalkPoseChange?: (pose: WalkCameraPose) => void;
  mouseControls?: ViewportMouseControls;
  onWalkStepBack?: () => void;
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
  equipmentViewer: EquipmentViewerSceneState;
  facilityDeployment: FacilityDeploymentData;
  zoningConfig: MasterFacilityZoningConfig;
  selectedZoneId: string | null;
  showZoneBoundaries: boolean;
  showZoneNames: boolean;
  onSelectZone: (zoneId: string, floorId: FloorLevelId) => void;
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

export const TridentScene = memo(function TridentScene({
  model,
  masterFacility,
  zoneVisibility = DEFAULT_ZONE_VISIBILITY,
  selectedMacroZone = 'ALL_FACILITY',
  fitScope = 'facility',
  onSelectMacroZone,
  inboundOperations,
  selectedInboundAssetId = null,
  onSelectInboundAsset,
  reserveStorage,
  selectedReserveBlockId = null,
  onSelectReserveBlock,
  outboundOperations,
  selectedOutboundAssetId = null,
  onSelectOutboundAsset,
  verticalTransport,
  selectedVerticalAssetId = null,
  onSelectVerticalAsset,
  walkMode = 'engineering',
  walkGraph,
  walkCollisionGrid,
  walkSettings,
  walkActiveFloorId = 'L00',
  walkActiveNodeId = null,
  walkRoute = null,
  walkTargetPose = null,
  walkRestoreSnapshot = null,
  selectedHighlightPos = null,
  onSelectWalkNode,
  onWalkMoveToPoint,
  onSaveEngineeringSnapshot,
  onWalkPoseChange,
  mouseControls = DEFAULT_VIEWPORT_MOUSE_CONTROLS,
  onWalkStepBack,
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
  equipmentViewer,
  facilityDeployment,
  zoningConfig,
  selectedZoneId,
  showZoneBoundaries,
  showZoneNames,
  onSelectZone,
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
  const shadowExtent = masterFacility
    ? Math.max(
      masterFacility.coordinateSystem.totalLengthFt,
      masterFacility.coordinateSystem.totalWidthFt,
    ) * 0.62
    : Math.max(model.config.building.lengthFt, model.config.building.widthFt) * 0.6;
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

  const walkFloorVisibilityMode =
    walkSettings?.floorVisibilityMode ??
    (walkSettings?.floorSpecificRendering ? 'current_floor_only' : 'full_facility');

  const walkRender = useMemo(
    () =>
      resolveWalkRenderState(
        walkMode,
        walkActiveFloorId,
        walkFloorVisibilityMode,
        explorerSelection.activeFloorIds,
        visibility,
        floorOffsets,
        zoneVisibility,
      ),
    [
      walkMode,
      walkActiveFloorId,
      walkFloorVisibilityMode,
      explorerSelection.activeFloorIds,
      visibility,
      floorOffsets,
      zoneVisibility,
    ],
  );

  const effectiveEntireFloor = walkRender.forceEntireFloor
    ? true
    : explorerSelection.isEntireFloor;
  const effectiveFloorOffsets = walkRender.effectiveFloorOffsets;
  const effectiveZoneVis = walkRender.zoneVisibility;

  const allModules = useMemo(() => {
    const baseField = floorFields.find((f) => f.floorId === 'L00') ?? floorFields[0];
    return baseField ? baseField.modules : explorerSelection.activeModules;
  }, [floorFields, explorerSelection.activeModules]);

  const allModuleIdsSet = useMemo(
    () => new Set(allModules.map((m) => m.moduleId)),
    [allModules],
  );

  const allColumnIdsSet = useMemo(
    () => new Set(model.columns.map((c) => c.id)),
    [model.columns],
  );

  const effectiveModuleIds = walkRender.forceEntireFloor
    ? allModuleIdsSet
    : explorerSelection.activeModuleIds;
  const effectiveModules = walkRender.forceEntireFloor
    ? allModules
    : explorerSelection.activeModules;
  const effectiveColumnIds = walkRender.forceEntireFloor
    ? allColumnIdsSet
    : explorerSelection.activeColumnIds;

  const effectiveActiveFloors = walkRender.structuralFloorIds;
  const effectiveEquipmentFloors = walkRender.equipmentFloorIds;

  const activeFields = useMemo(() => {
    const floorFilter = walkRender.structuralFloorIds;
    return floorFields.filter((f) => {
      if (!floorFilter.includes(f.floorId as FloorLevelId)) {
        return false;
      }
      if (
        !walkRender.isWalkActive &&
        slabControls.activeBarcodeFloor !== 'all' &&
        f.floorId !== slabControls.activeBarcodeFloor
      ) {
        return false;
      }
      return true;
    });
  }, [
    floorFields,
    walkRender.structuralFloorIds,
    walkRender.isWalkActive,
    slabControls.activeBarcodeFloor,
  ]);

  const primaryFloor = explorerSelection.selectedFloor;
  const gridElevationOffset =
    primaryFloor === 'L01'
      ? framework.firstFloorFflFt
      : primaryFloor === 'L02'
        ? framework.secondFloorFflFt
        : 0;

  const isMultiFloorOverview =
    explorerSelection.activeFloorIds.length > 1 && explorerSelection.isEntireFloor;

  const eqDirtyKey =
    viewPreset === 'equipment'
      ? `${equipmentViewer.subMode}|${equipmentViewer.equipment.id}|${JSON.stringify(equipmentViewer.equipment.dimensions)}|${equipmentViewer.isRackInspectionMode}|${equipmentViewer.rackModel.family}|${JSON.stringify(equipmentViewer.rackModel.params)}|${equipmentViewer.showLoadedInventory}|${equipmentViewer.showDimensions}|${equipmentViewer.showBarcodeCellPad}|${equipmentViewer.lodPreview}|${equipmentViewer.rotationDeg}|${equipmentViewer.showFootprint}|${equipmentViewer.showTurningEnvelope}|${equipmentViewer.showDockingInterfaces}|${equipmentViewer.showCellGrid}|${equipmentViewer.pairTestActive}|${equipmentViewer.pairRobot.id}|${equipmentViewer.pairRack.id}|${equipmentViewer.pairDocked}|${equipmentViewer.amrRobot.key}|${JSON.stringify(equipmentViewer.amrRobot.params)}|${equipmentViewer.amrPairedRack.family}|${equipmentViewer.amrShowPairedRack}|${equipmentViewer.amrAnimationDemo}|${equipmentViewer.amrAnimationPlaying}|${equipmentViewer.amrManualLiftFraction}|${equipmentViewer.amrStatusMode}|${equipmentViewer.inductionStation.key}|${JSON.stringify(equipmentViewer.inductionStation.params)}|${equipmentViewer.inductionSequencePhase}|${equipmentViewer.inductionSequencePlaying}|${equipmentViewer.inductionShowBufferRacks}|${equipmentViewer.inductionShowSeparationZone}|${equipmentViewer.outboundStation.key}|${JSON.stringify(equipmentViewer.outboundStation.params)}|${equipmentViewer.outboundSequencePhase}|${equipmentViewer.outboundSequencePlaying}|${equipmentViewer.outboundShowSeparationZone}|${equipmentViewer.chargingMaintModel.key}|${JSON.stringify(equipmentViewer.chargingMaintModel.params)}|${equipmentViewer.chargingDemoPhase}|${equipmentViewer.chargingDemoPlaying}|${equipmentViewer.chargingShowSpareRobots}|${equipmentViewer.chargingShowHighwayZone}`
      : '';
  const shadowDirtyKey = `${viewPreset}|${explorerSelection.activeFloorIds.join(',')}|${explorerSelection.activeModuleIds.size}|${floorOffsets.L01}|${floorOffsets.L02}|${visibility.columns}|${visibility.concreteSlabs}|${visibility.primaryGirders}|${visibility.secondaryBeams}|${visibility.trusses}|${visibility.exteriorWalls}|${visibility.internalPartitions}|${visibility.roofs}|${visibility.deployedRacks}|${visibility.deployedRobots}|${visibility.deployedStations}|${visibility.deployedCharging}|${facilityDeployment.config.scope}|${facilityDeployment.config.showLoadedRacks}|${facilityDeployment.summary.racksByType.total}|${graphics.shadowsEnabled}|${shadowRes}|${slabControls.explodeFactor}|${eqDirtyKey}`;
  const sceneDirtyKey = `${shadowDirtyKey}|${JSON.stringify(visibility)}|${JSON.stringify(clipping)}|${JSON.stringify(slabControls)}|${JSON.stringify(zoneVisibility)}|${selectedMacroZone}|${fitScope}|${masterFacility?.totals.grossAreaSqFt ?? 0}|${inboundOperations?.summary.totalAssets ?? 0}|${selectedInboundAssetId ?? ''}|${reserveStorage?.summary.occupiedPositions ?? 0}|${reserveStorage?.blocks.length ?? 0}|${selectedReserveBlockId ?? ''}|${outboundOperations?.summary.totalAssets ?? 0}|${selectedOutboundAssetId ?? ''}|${verticalTransport?.summary.totalAssets ?? 0}|${verticalTransport?.config.activePreset ?? ''}|${verticalTransport?.config.downtimeScenario ?? ''}|${selectedVerticalAssetId ?? ''}|${walkMode}|${walkSettings?.floorVisibilityMode ?? ''}|${walkSettings?.visualPreset ?? ''}|${walkSettings?.lightingMode ?? ''}|${selectedColumnId}|${selectedNodeId}|${selectedMemberId}|${selectedZoneId}|${showZoneBoundaries}|${showZoneNames}|${zoningConfig.floors.L00.zones.length}:${zoningConfig.floors.L01.zones.length}:${zoningConfig.floors.L02.zones.length}|${graphics.lodBias}|${effectiveDpr}|${graphics.renderMode}|${lastRebuildMs}`;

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
      <color
        attach="background"
        args={[
          walkMode !== 'engineering' && walkSettings?.lightingMode === 'industrial_artificial'
            ? '#cbd5e1'
            : '#edf1f5',
        ]}
      />

      {walkMode !== 'engineering' && walkSettings?.visualPreset === 'presentation' && (
        <fog
          attach="fog"
          args={[
            walkSettings.lightingMode === 'industrial_artificial' ? '#cbd5e1' : '#e2e8f0',
            320,
            1950,
          ]}
        />
      )}

      <ambientLight
        intensity={
          walkMode !== 'engineering' && walkSettings?.visualPreset === 'presentation'
            ? 0.56
            : 0.44
        }
        color={
          walkMode !== 'engineering' && walkSettings?.lightingMode === 'industrial_artificial'
            ? '#fef3c7'
            : '#f4f7fb'
        }
      />
      <hemisphereLight
        args={[
          walkMode !== 'engineering' && walkSettings?.lightingMode === 'industrial_artificial'
            ? '#fff7ed'
            : '#ffffff',
          '#94a3b8',
          walkMode !== 'engineering' && walkSettings?.visualPreset !== 'engineering' ? 0.78 : 0.65,
        ]}
      />

      <directionalLight
        position={[520, 720, 440]}
        intensity={
          walkMode !== 'engineering' && walkSettings?.lightingMode === 'industrial_artificial'
            ? 1.05
            : 1.35
        }
        color={
          walkMode !== 'engineering' && walkSettings?.lightingMode === 'industrial_artificial'
            ? '#fde68a'
            : '#fffdf9'
        }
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
        masterFacility={masterFacility}
        inboundOperations={inboundOperations}
        reserveStorage={reserveStorage}
        outboundOperations={outboundOperations}
        verticalTransport={verticalTransport}
        selectedMacroZone={selectedMacroZone}
        fitScope={fitScope}
        floorFields={floorFields}
        framework={framework}
        explorerSelection={explorerSelection}
        floorOffsets={floorOffsets}
        viewPreset={viewPreset}
        projectionMode={projectionMode}
        fitCounter={fitCounter}
        focusRequest={focusRequest}
        equipmentSubMode={equipmentViewer.subMode}
        benchmarkSweepRef={benchmarkSweepRef}
        walkMode={walkMode}
        walkCollisionGrid={walkCollisionGrid}
        walkSettings={walkSettings}
        walkActiveFloorId={walkActiveFloorId}
        walkTargetPose={walkTargetPose}
        walkRestoreSnapshot={walkRestoreSnapshot}
        onSaveEngineeringSnapshot={onSaveEngineeringSnapshot}
        onWalkPoseChange={onWalkPoseChange}
        mouseControls={mouseControls}
        onWalkStepBack={onWalkStepBack}
      />

      {viewPreset === 'equipment' && equipmentViewer.subMode === 'charging_maint' ? (
        <ChargingMaintenanceStage
          model={equipmentViewer.chargingMaintModel}
          demoPhase={equipmentViewer.chargingDemoPhase}
          demoPlaying={equipmentViewer.chargingDemoPlaying}
          showSpareRobots={equipmentViewer.chargingShowSpareRobots}
          showHighwayZone={equipmentViewer.chargingShowHighwayZone}
          showTurningEnvelope={equipmentViewer.showTurningEnvelope}
          showDimensions={equipmentViewer.showDimensions}
          showCellGrid={equipmentViewer.showCellGrid}
          lodPreview={equipmentViewer.lodPreview}
          rotationDeg={equipmentViewer.rotationDeg}
          shadowsEnabled={graphics.shadowsEnabled}
          lodTierRef={lodTierRef}
        />
      ) : viewPreset === 'equipment' && equipmentViewer.subMode === 'outbound' ? (
        <OutboundStationStage
          station={equipmentViewer.outboundStation}
          sequencePhase={equipmentViewer.outboundSequencePhase}
          sequencePlaying={equipmentViewer.outboundSequencePlaying}
          showSeparationZone={equipmentViewer.outboundShowSeparationZone}
          showTurningEnvelope={equipmentViewer.showTurningEnvelope}
          showDimensions={equipmentViewer.showDimensions}
          showCellGrid={equipmentViewer.showCellGrid}
          lodPreview={equipmentViewer.lodPreview}
          rotationDeg={equipmentViewer.rotationDeg}
          shadowsEnabled={graphics.shadowsEnabled}
          lodTierRef={lodTierRef}
        />
      ) : viewPreset === 'equipment' && equipmentViewer.subMode === 'induction' ? (
        <InductionStationStage
          station={equipmentViewer.inductionStation}
          sequencePhase={equipmentViewer.inductionSequencePhase}
          sequencePlaying={equipmentViewer.inductionSequencePlaying}
          showBufferRacks={equipmentViewer.inductionShowBufferRacks}
          showSeparationZone={equipmentViewer.inductionShowSeparationZone}
          showTurningEnvelope={equipmentViewer.showTurningEnvelope}
          showDimensions={equipmentViewer.showDimensions}
          showCellGrid={equipmentViewer.showCellGrid}
          lodPreview={equipmentViewer.lodPreview}
          rotationDeg={equipmentViewer.rotationDeg}
          shadowsEnabled={graphics.shadowsEnabled}
          lodTierRef={lodTierRef}
        />
      ) : viewPreset === 'equipment' && equipmentViewer.subMode === 'robots' ? (
        <RobotInspectionStage
          robot={equipmentViewer.amrRobot}
          pairedRack={equipmentViewer.amrPairedRack}
          compatibilityReport={equipmentViewer.amrCompatibilityReport}
          showPairedRack={equipmentViewer.amrShowPairedRack}
          showLoadedInventory={equipmentViewer.showLoadedInventory}
          animationDemo={equipmentViewer.amrAnimationDemo}
          animationPlaying={equipmentViewer.amrAnimationPlaying}
          manualLiftFraction={equipmentViewer.amrManualLiftFraction}
          statusMode={equipmentViewer.amrStatusMode}
          lodPreview={equipmentViewer.lodPreview}
          rotationDeg={equipmentViewer.rotationDeg}
          showFootprint={equipmentViewer.showFootprint}
          showTurningEnvelope={equipmentViewer.showTurningEnvelope}
          showDimensions={equipmentViewer.showDimensions}
          showBarcodeCellPad={equipmentViewer.showBarcodeCellPad}
          showCellGrid={equipmentViewer.showCellGrid}
          shadowsEnabled={graphics.shadowsEnabled}
          lodTierRef={lodTierRef}
        />
      ) : viewPreset === 'equipment' ? (
        <EquipmentLibraryStage
          equipment={equipmentViewer.equipment}
          rackModel={equipmentViewer.rackModel}
          isRackInspectionMode={equipmentViewer.isRackInspectionMode}
          showLoadedInventory={equipmentViewer.showLoadedInventory}
          showDimensions={equipmentViewer.showDimensions}
          showBarcodeCellPad={equipmentViewer.showBarcodeCellPad}
          gridValidation={equipmentViewer.gridValidation}
          lodPreview={equipmentViewer.lodPreview}
          rotationDeg={equipmentViewer.rotationDeg}
          showFootprint={equipmentViewer.showFootprint}
          showTurningEnvelope={equipmentViewer.showTurningEnvelope}
          showDockingInterfaces={equipmentViewer.showDockingInterfaces}
          showCellGrid={equipmentViewer.showCellGrid}
          pairTestActive={equipmentViewer.pairTestActive}
          pairRobot={equipmentViewer.pairRobot}
          pairRack={equipmentViewer.pairRack}
          pairDocked={equipmentViewer.pairDocked}
          compatibilityReport={equipmentViewer.compatibilityReport}
          shadowsEnabled={graphics.shadowsEnabled}
          lodTierRef={lodTierRef}
        />
      ) : viewPreset === 'exploded' ? (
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
            masterFacility={masterFacility}
            activeFloorIds={effectiveActiveFloors}
            activeModules={effectiveModules}
            isEntireFloor={effectiveEntireFloor}
            clippingPlanes={clippingPlanes}
            showGroundSlab={visibility.concreteSlabs && slabControls.showGroundSlab}
            slabOpacity={walkRender.immersiveOpaqueEnvelopes ? 1.0 : slabControls.slabOpacity}
            shadowsEnabled={graphics.shadowsEnabled}
          />

          {masterFacility && effectiveEntireFloor && (
            <MasterFacilityEnvelopeLayer
              masterFacility={masterFacility}
              zoneVisibility={effectiveZoneVis}
              selectedMacroZone={selectedMacroZone}
              onSelectMacroZone={(zid) => onSelectMacroZone?.(zid)}
              showGroundSlab={visibility.concreteSlabs && slabControls.showGroundSlab}
              slabOpacity={slabControls.slabOpacity}
              showExteriorWalls={walkRender.showExteriorWalls}
              showInternalPartitions={walkRender.showInternalPartitions}
              showRoofs={walkRender.showRoofs}
              activeCoreFloors={effectiveActiveFloors}
              l01ElevationFt={framework.firstFloorFflFt + effectiveFloorOffsets.L01}
              l02ElevationFt={framework.secondFloorFflFt + effectiveFloorOffsets.L02}
              showDimensions={walkMode === 'engineering' ? visibility.dimensions : false}
              showOrientationIndicator={visibility.orientationIndicator}
              clippingPlanes={clippingPlanes}
              shadowsEnabled={graphics.shadowsEnabled}
              immersiveOpaqueEnvelopes={walkRender.immersiveOpaqueEnvelopes}
            />
          )}

          {inboundOperations && effectiveEntireFloor && (
            <InboundOperationsLayer
              inboundOperations={inboundOperations}
              visible={visibility.inboundOperations && !walkRender.hideNonStructuralEquipment}
              z01Visible={effectiveZoneVis.Z01}
              showPathways={visibility.inboundPathways}
              showMaintenanceEnvelopes={visibility.inboundMaintenanceEnvelopes}
              selectedAssetId={selectedInboundAssetId}
              onSelectAsset={(id) => onSelectInboundAsset?.(id)}
              clippingPlanes={clippingPlanes}
              shadowsEnabled={graphics.shadowsEnabled}
            />
          )}

          {reserveStorage && effectiveEntireFloor && (
            <ReserveStorageLayer
              reserveStorage={reserveStorage}
              visible={visibility.reserveStorage && !walkRender.hideNonStructuralEquipment}
              z04Visible={effectiveZoneVis.Z04}
              showTrafficLanes={visibility.reserveTrafficLanes}
              showReplenishmentFlows={visibility.reserveReplenishmentFlows}
              selectedBlockId={selectedReserveBlockId}
              onSelectBlock={(id) => onSelectReserveBlock?.(id)}
              clippingPlanes={clippingPlanes}
              shadowsEnabled={graphics.shadowsEnabled}
            />
          )}

          {outboundOperations && effectiveEntireFloor && (
            <OutboundOperationsLayer
              outboundOperations={outboundOperations}
              visible={visibility.outboundOperations && !walkRender.hideNonStructuralEquipment}
              z03Visible={effectiveZoneVis.Z03}
              showStreams={visibility.outboundStreams}
              showExceptions={visibility.outboundExceptions}
              selectedAssetId={selectedOutboundAssetId}
              onSelectAsset={(id) => onSelectOutboundAsset?.(id)}
              clippingPlanes={clippingPlanes}
              shadowsEnabled={graphics.shadowsEnabled}
            />
          )}

          {verticalTransport && effectiveEntireFloor && (
            <VerticalTransportLayer
              verticalTransport={verticalTransport}
              floorOffsets={effectiveFloorOffsets}
              visible={visibility.verticalTransport}
              z02Visible={effectiveZoneVis.Z02}
              showMaintenanceEnvelopes={visibility.verticalMaintenanceEnvelopes}
              selectedAssetId={selectedVerticalAssetId}
              onSelectAsset={(id) => onSelectVerticalAsset?.(id)}
              clippingPlanes={clippingPlanes}
              shadowsEnabled={graphics.shadowsEnabled}
            />
          )}

          {walkGraph && walkSettings && (
            <TridentWalkLayer
              walkMode={walkMode}
              graph={walkGraph}
              activeFloorId={walkActiveFloorId}
              activeNodeId={walkActiveNodeId}
              activeRoute={walkRoute}
              settings={walkSettings}
              walkLeftClickAction={mouseControls.walkLeft}
              floorOffsets={effectiveFloorOffsets}
              selectedHighlightPos={selectedHighlightPos}
              onSelectNode={(nid) => onSelectWalkNode?.(nid)}
              onMoveToPoint={(x, z, fid) => onWalkMoveToPoint?.(x, z, fid)}
            />
          )}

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
            activeFloorIds={effectiveActiveFloors}
            activeModules={effectiveModules}
            isEntireFloor={effectiveEntireFloor}
            floorOffsets={effectiveFloorOffsets}
            visibility={visibility}
            slabControls={slabControls}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={graphics.shadowsEnabled}
            floorOpacityOverrides={walkRender.floorOpacityOverrides}
          />

          {visibility.automationGrid &&
            !walkRender.hideNonStructuralEquipment &&
            activeFields.map((fieldItem) => {
              const yOff =
                fieldItem.floorId === 'L01'
                  ? effectiveFloorOffsets.L01
                  : fieldItem.floorId === 'L02'
                    ? effectiveFloorOffsets.L02
                    : 0;
              return (
                <AutomationFieldLayer
                  key={`nav-${fieldItem.floorId}`}
                  structuralModel={model}
                  field={fieldItem}
                  activeModuleIds={effectiveModuleIds}
                  yOffset={yOff}
                  visibility={visibility}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={onSelectNode}
                  clippingPlanes={clippingPlanes}
                  isMultiFloorOverview={walkRender.isWalkActive || isMultiFloorOverview}
                  lodBias={graphics.lodBias}
                  lodTierRef={lodTierRef}
                />
              );
            })}

          <FacilityEquipmentLayer
            deployment={facilityDeployment}
            activeFloorIds={effectiveEquipmentFloors}
            activeModuleIds={effectiveModuleIds}
            floorOffsets={effectiveFloorOffsets}
            visibility={visibility}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={graphics.shadowsEnabled}
            isMultiFloorOverview={walkRender.isWalkActive || isMultiFloorOverview}
            lodBias={graphics.lodBias}
          />

          <FacilityZoningLayer
            zoningConfig={zoningConfig}
            activeFloorIds={effectiveActiveFloors}
            floorElevations={{
              L00: model.elevations.datumFt,
              L01: framework.firstFloorFflFt,
              L02: framework.secondFloorFflFt,
            }}
            floorOffsets={effectiveFloorOffsets}
            buildingLengthFt={model.config.building.lengthFt}
            buildingWidthFt={model.config.building.widthFt}
            visible={visibility.facilityZones}
            showBoundaries={showZoneBoundaries}
            showNames={showZoneNames && visibility.zoneLabels}
            selectedZoneId={selectedZoneId}
            onSelectZone={onSelectZone}
            clippingPlanes={clippingPlanes}
          />

          <StructuralColumns
            model={model}
            framework={framework}
            activeColumnIds={effectiveColumnIds}
            activeFloorIds={effectiveActiveFloors}
            floorOffsets={effectiveFloorOffsets}
            visible={visibility.columns}
            selectedColumnId={selectedColumnId}
            onSelectColumn={onSelectColumn}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={graphics.shadowsEnabled}
          />

          <StructuralFrameworkLayer
            structuralModel={model}
            framework={framework}
            activeFloorIds={effectiveActiveFloors}
            activeModuleIds={effectiveModuleIds}
            activeModules={effectiveModules}
            activeColumnIds={effectiveColumnIds}
            isEntireFloor={effectiveEntireFloor}
            floorOffsets={effectiveFloorOffsets}
            visibility={visibility}
            selectedMemberId={selectedMemberId}
            onSelectMember={onSelectMember}
            clippingPlanes={clippingPlanes}
            shadowsEnabled={graphics.shadowsEnabled}
          />

          <LoadPathLayer
            framework={framework}
            activeFloorIds={effectiveActiveFloors}
            activeModules={effectiveModules}
            isEntireFloor={effectiveEntireFloor}
            floorOffsets={effectiveFloorOffsets}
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
});
