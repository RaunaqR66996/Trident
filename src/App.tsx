import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  cloneDefaultConfig,
  type FramingDisplayMode,
  type ModuleOperationType,
  type NavigationLayoutMode,
  type TridentStructuralConfig,
} from './config/buildingConfig';
import {
  buildInspectionSections,
  computeFloorVisualOffsetY,
  resolveExplorerSelection,
} from './model/explorerModel';
import {
  createInitialTelemetrySnapshot,
  GRAPHICS_PRESETS,
  type BenchmarkScenarioId,
  type BenchmarkScenarioResult,
  type GraphicsSettings,
  type RendererTelemetrySnapshot,
} from './types/rendering';
import type {
  ClippingPlanesState,
  FloorLevelId,
  ProjectionMode,
  SectionSelectionState,
  SelectedFloor,
  SlabControlState,
  ViewPreset,
  VisibilityState,
} from './types/viewport';
import { useTridentFieldCompute } from './workers/useTridentFieldCompute';
import {
  evaluateRobotRackCompatibility,
} from './equipment/equipmentCompatibility';
import { buildEquipmentPrototype } from './equipment/equipmentLibrary';
import {
  buildAmrRobotModel,
  evaluateAmrToRackCompatibility,
} from './equipment/amrRobotLibrary';
import type {
  AmrAnimationDemo,
  AmrRobotModelKey,
  AmrRobotParams,
  AmrStatusMode,
} from './equipment/amrRobotTypes';
import { buildInductionStationModel } from './equipment/inductionStationLibrary';
import type {
  InductionSequencePhase,
  InductionStationKey,
  InductionStationParams,
} from './equipment/inductionStationTypes';
import { buildOutboundStationModel } from './equipment/outboundStationLibrary';
import type {
  OutboundSequencePhase,
  OutboundStationKey,
  OutboundStationParams,
} from './equipment/outboundStationTypes';
import {
  buildChargingMaintenanceModel,
} from './equipment/chargingMaintenanceLibrary';
import type {
  ChargingDemoPhase,
  ChargingMaintenanceKey,
  ChargingMaintenanceParams,
} from './equipment/chargingMaintenanceTypes';
import {
  DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  buildFacilityDeployment,
} from './equipment/facilityDeploymentEngine';
import type {
  FacilityDeploymentConfig,
  FloorDeploymentParams,
} from './equipment/facilityDeploymentTypes';
import {
  buildStorageRackModel,
  validateRackAgainstStorageGrid,
} from './equipment/storageRackLibrary';
import type {
  EquipmentDimensions,
  EquipmentLodPreviewMode,
  EquipmentTypeId,
} from './equipment/equipmentTypes';
import type {
  StorageRackFamily,
  StorageRackParams,
} from './equipment/storageRackTypes';
import type { FocusTargetRequest } from './components/scene/CameraRig';
import { TridentScene, type EquipmentViewerSceneState } from './components/scene/TridentScene';
import { HeaderOverlay } from './components/ui/HeaderOverlay';
import { ViewportToolbar } from './components/ui/ViewportToolbar';
import { WorkspaceStatusBar } from './components/ui/WorkspaceStatusBar';
import { PanelFlyout } from './components/ui/WorkspacePrimitives';
import { FloorSectionExplorerPanel } from './components/ui/FloorSectionExplorerPanel';
import { EquipmentLibraryPanel } from './components/ui/EquipmentLibraryPanel';
import {
  RightInspectorSidebar,
  type RightSidebarTabId,
} from './components/ui/RightInspectorSidebar';
import { RIGHT_SIDEBAR_DEFAULT_WIDTH } from './components/ui/SidebarPrimitives';
import { ColumnInspector } from './components/ui/ColumnInspector';
import { InboundAssetInspector } from './components/ui/InboundAssetInspector';
import { ReserveAssetInspector } from './components/ui/ReserveAssetInspector';
import { OutboundAssetInspector } from './components/ui/OutboundAssetInspector';
import { VerticalTransportInspector } from './components/ui/VerticalTransportInspector';
import { NodeInspector } from './components/ui/NodeInspector';
import { StructuralInspector } from './components/ui/StructuralInspector';
import { FramingComparisonPanel } from './components/ui/FramingComparisonPanel';
import { ModuleManagerPanel } from './components/ui/ModuleManagerPanel';
import { ConfigPanel } from './components/ui/ConfigPanel';
import { AxisLegend } from './components/ui/AxisLegend';
import { FacilityLayoutEditor } from './components/ui/FacilityLayoutEditor';
import { buildStructuralValidationRegister } from './model/structuralValidationRegister';
import { createDefaultMasterZoningConfig } from './zoning/facilityZoningDefaults';
import { analyzeMasterFacilityZoning } from './zoning/facilityZoningEngine';
import type {
  FitScopeMode,
  MacroZoneSelection,
  MasterFacilityAssumptionsConfig,
  PrimaryZoneId,
  ZoneVisibilityMap,
} from './facility/masterFacilityTypes';
import {
  DEFAULT_MASTER_FACILITY_ASSUMPTIONS,
  DEFAULT_ZONE_VISIBILITY,
  buildMasterFacilityModel,
} from './facility/masterFacilityModel';
import type { InboundOperationsConfig } from './inbound/inboundOperationsTypes';
import {
  DEFAULT_INBOUND_OPERATIONS_CONFIG,
  buildInboundOperationsModel,
} from './inbound/inboundOperationsModel';
import type { ReserveStorageConfig } from './reserve/reserveStorageTypes';
import {
  DEFAULT_RESERVE_STORAGE_CONFIG,
  buildReserveStorageModel,
} from './reserve/reserveStorageModel';
import type { OutboundOperationsConfig } from './outbound/outboundOperationsTypes';
import {
  DEFAULT_OUTBOUND_OPERATIONS_CONFIG,
  buildOutboundOperationsModel,
} from './outbound/outboundOperationsModel';
import type { VerticalTransportConfig } from './vertical/verticalTransportTypes';
import { DEFAULT_VERTICAL_TRANSPORT_CONFIG } from './vertical/verticalTransportLibrary';
import { buildVerticalTransportModel } from './vertical/verticalTransportModel';
import type {
  MasterFacilityZoningConfig,
  SavedZoningPreset,
} from './zoning/facilityZoningTypes';

const ZONING_PRESETS_STORAGE_KEY = 'trident.zoning.presets.v1';

function loadSavedZoningPresets(): SavedZoningPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ZONING_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedZoningPreset[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [config, setConfig] = useState<TridentStructuralConfig>(() => cloneDefaultConfig());
  const [moduleAssignments, setModuleAssignments] = useState<
    Record<string, ModuleOperationType>
  >({});
  const [selectedModuleId, setSelectedModuleId] = useState<string>('M01');

  const [selectedFloor, setSelectedFloor] = useState<SelectedFloor>('ALL');
  const [sectionSelection, setSectionSelection] = useState<SectionSelectionState>({
    mode: 'entire',
    selectedSections: [],
    selectedBayId: null,
  });

  const [viewPreset, setViewPreset] = useState<ViewPreset>('isometric');
  const [projectionMode, setProjectionMode] = useState<ProjectionMode>('orthographic');

  const [clipping, setClipping] = useState<ClippingPlanesState>({
    x: { enabled: false, positionFt: 0, flip: false },
    y: { enabled: false, positionFt: 30, flip: false },
    z: { enabled: false, positionFt: 0, flip: false },
  });

  const [slabControls, setSlabControls] = useState<SlabControlState>({
    showGroundSlab: true,
    showFirstFloorSlab: true,
    showSecondFloorSlab: true,
    showSteelDecking: true,
    slabOpacity: 0.88,
    activeBarcodeFloor: 'all',
    explodeFactor: 0.85,
    floorSeparationFt: 0,
  });

  const [visibility, setVisibility] = useState<VisibilityState>({
    columns: true,
    concreteSlabs: true,
    steelDecking: true,
    primaryGirders: true,
    secondaryBeams: true,
    trusses: true,
    structuralConnections: true,
    automationGrid: true,
    loadPaths: false,
    shaftReservations: true,
    grid: true,
    dimensions: true,
    moduleBoundaries: true,
    primaryHighways: true,
    secondaryHighways: true,
    intersections: true,
    storageBarcodes: true,
    travelBarcodes: true,
    restrictedLocations: true,
    deployedRacks: true,
    deployedRobots: true,
    deployedStations: true,
    deployedCharging: true,
    facilityZones: true,
    zoneLabels: true,
    exteriorWalls: true,
    interiorWalls: true,
    roofs: false,
    orientationIndicator: true,
    inboundOperations: true,
    inboundPathways: true,
    inboundMaintenanceEnvelopes: false,
    reserveStorage: true,
    reserveReplenishmentFlows: true,
    reserveTrafficLanes: true,
    outboundOperations: true,
    outboundStreams: true,
    outboundExceptions: true,
    verticalTransport: true,
    verticalMaintenanceEnvelopes: false,
  });

  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [selectedInboundAssetId, setSelectedInboundAssetId] = useState<string | null>(null);
  const [selectedReserveBlockId, setSelectedReserveBlockId] = useState<string | null>(null);
  const [selectedOutboundAssetId, setSelectedOutboundAssetId] = useState<string | null>(null);
  const [selectedVerticalAssetId, setSelectedVerticalAssetId] = useState<string | null>(null);

  const [explorerOpen, setExplorerOpen] = useState(false);
  const [framingOpen, setFramingOpen] = useState(false);
  const [modulesOpen, setModulesOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [equipmentLibOpen, setEquipmentLibOpen] = useState(true);
  const [legendOpen, setLegendOpen] = useState(false);
  const [fullscreenViewport, setFullscreenViewport] = useState(false);
  const [pinnedPanels, setPinnedPanels] = useState({
    explorer: false,
    inspector: true,
    equipmentLibrary: true,
    framing: false,
    modules: false,
    config: false,
  });
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [rightSidebarCollapsed, setRightSidebarCollapsed] = useState(false);
  const [rightSidebarTab, setRightSidebarTab] = useState<RightSidebarTabId>('equipment');
  const [rightSidebarWidthPx, setRightSidebarWidthPx] = useState(RIGHT_SIDEBAR_DEFAULT_WIDTH);
  const [deploymentConfig, setDeploymentConfig] = useState<FacilityDeploymentConfig>(
    DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  );
  const [zoningConfig, setZoningConfig] = useState<MasterFacilityZoningConfig>(() =>
    createDefaultMasterZoningConfig(),
  );
  const [masterAssumptions, setMasterAssumptions] = useState<MasterFacilityAssumptionsConfig>(
    DEFAULT_MASTER_FACILITY_ASSUMPTIONS,
  );
  const [zoneVisibility, setZoneVisibility] = useState<ZoneVisibilityMap>(DEFAULT_ZONE_VISIBILITY);
  const [selectedMacroZone, setSelectedMacroZone] = useState<MacroZoneSelection>('ALL_FACILITY');
  const [fitScope, setFitScope] = useState<FitScopeMode>('facility');
  const [inboundConfig, setInboundConfig] = useState<InboundOperationsConfig>(
    DEFAULT_INBOUND_OPERATIONS_CONFIG,
  );
  const [reserveConfig, setReserveConfig] = useState<ReserveStorageConfig>(
    DEFAULT_RESERVE_STORAGE_CONFIG,
  );
  const [outboundConfig, setOutboundConfig] = useState<OutboundOperationsConfig>(
    DEFAULT_OUTBOUND_OPERATIONS_CONFIG,
  );
  const [verticalConfig, setVerticalConfig] = useState<VerticalTransportConfig>(
    DEFAULT_VERTICAL_TRANSPORT_CONFIG,
  );
  const [layoutEditorOpen, setLayoutEditorOpen] = useState(false);
  const [layoutFloorId, setLayoutFloorId] = useState<FloorLevelId>('L00');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [showZoneBoundaries, setShowZoneBoundaries] = useState(true);
  const [showZoneNames, setShowZoneNames] = useState(true);
  const [savedZoningPresets, setSavedZoningPresets] = useState<SavedZoningPreset[]>(() =>
    loadSavedZoningPresets(),
  );
  const [fitCounter, setFitCounter] = useState(0);
  const [focusRequest, setFocusRequest] = useState<FocusTargetRequest | null>(null);

  const [graphics, setGraphics] = useState<GraphicsSettings>(() => ({
    ...GRAPHICS_PRESETS.balanced,
  }));
  const [telemetry, setTelemetry] = useState<RendererTelemetrySnapshot>(() =>
    createInitialTelemetrySnapshot(GRAPHICS_PRESETS.balanced.renderMode),
  );
  const telemetryLiveRef = useRef<RendererTelemetrySnapshot>(telemetry);
  const benchmarkSweepRef = useRef<{ active: boolean; speedRadPerSec: number }>({
    active: false,
    speedRadPerSec: 1.35,
  });
  const [benchmarkResults, setBenchmarkResults] = useState<BenchmarkScenarioResult[]>([]);
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [benchmarkProgressLabel, setBenchmarkProgressLabel] = useState<string | null>(null);

  const [selectedEquipmentId, setSelectedEquipmentId] =
    useState<EquipmentTypeId>('mpu_pallet_rack');
  const [equipmentDimOverrides, setEquipmentDimOverrides] = useState<
    Partial<Record<EquipmentTypeId, Partial<EquipmentDimensions>>>
  >({});
  const [rackFamily, setRackFamily] = useState<StorageRackFamily>('mpu');
  const [inspectionSubMode, setInspectionSubMode] = useState<
    'racks' | 'robots' | 'induction' | 'outbound' | 'charging_maint' | 'other'
  >('charging_maint');
  const [isRackInspectionMode, setIsRackInspectionMode] = useState(true);
  const [chargingMaintKey, setChargingMaintKey] =
    useState<ChargingMaintenanceKey>('auto_charging_dock');
  const [chargingMaintParamOverrides, setChargingMaintParamOverrides] = useState<
    Partial<Record<ChargingMaintenanceKey, Partial<ChargingMaintenanceParams>>>
  >({});
  const [chargingDemoPhase, setChargingDemoPhase] = useState<ChargingDemoPhase>('auto_loop');
  const [chargingDemoPlaying, setChargingDemoPlaying] = useState(false);
  const [chargingShowSpareRobots, setChargingShowSpareRobots] = useState(true);
  const [chargingShowHighwayZone, setChargingShowHighwayZone] = useState(true);
  const [outboundKey, setOutboundKey] = useState<OutboundStationKey>('pallet_outbound');
  const [outboundParamOverrides, setOutboundParamOverrides] = useState<
    Partial<Record<OutboundStationKey, Partial<OutboundStationParams>>>
  >({});
  const [outboundSequencePhase, setOutboundSequencePhase] =
    useState<OutboundSequencePhase>('auto_loop');
  const [outboundSequencePlaying, setOutboundSequencePlaying] = useState(false);
  const [outboundShowSeparationZone, setOutboundShowSeparationZone] = useState(true);
  const [inductionKey, setInductionKey] = useState<InductionStationKey>('pallet_induction');
  const [inductionParamOverrides, setInductionParamOverrides] = useState<
    Partial<Record<InductionStationKey, Partial<InductionStationParams>>>
  >({});
  const [inductionSequencePhase, setInductionSequencePhase] =
    useState<InductionSequencePhase>('auto_loop');
  const [inductionSequencePlaying, setInductionSequencePlaying] = useState(false);
  const [inductionShowBufferRacks, setInductionShowBufferRacks] = useState(true);
  const [inductionShowSeparationZone, setInductionShowSeparationZone] = useState(true);
  const [amrModelKey, setAmrModelKey] = useState<AmrRobotModelKey>('heavy_pallet_amr');
  const [amrParamOverrides, setAmrParamOverrides] = useState<
    Partial<Record<AmrRobotModelKey, Partial<AmrRobotParams>>>
  >({});
  const [amrPairedRackFamily, setAmrPairedRackFamily] = useState<StorageRackFamily>('mpu');
  const [amrShowPairedRack, setAmrShowPairedRack] = useState(true);
  const [amrAnimationDemo, setAmrAnimationDemo] = useState<AmrAnimationDemo>('static');
  const [amrAnimationPlaying, setAmrAnimationPlaying] = useState(true);
  const [amrManualLiftFraction, setAmrManualLiftFraction] = useState(0);
  const [amrStatusMode, setAmrStatusMode] = useState<AmrStatusMode>('idle');
  const [rackParamOverrides, setRackParamOverrides] = useState<
    Partial<Record<StorageRackFamily, Partial<StorageRackParams>>>
  >({});
  const [showLoadedInventory, setShowLoadedInventory] = useState(true);
  const [showRackDimensions, setShowRackDimensions] = useState(true);
  const [showBarcodeCellPad, setShowBarcodeCellPad] = useState(true);
  const [equipmentLodPreview, setEquipmentLodPreview] =
    useState<EquipmentLodPreviewMode>('close');
  const [equipmentRotationDeg, setEquipmentRotationDeg] = useState(25);
  const [showEqFootprint, setShowEqFootprint] = useState(true);
  const [showEqTurning, setShowEqTurning] = useState(true);
  const [showEqDocking, setShowEqDocking] = useState(true);
  const [showEqCellGrid, setShowEqCellGrid] = useState(true);
  const [pairTestActive, setPairTestActive] = useState(false);
  const [pairRobotId, setPairRobotId] = useState<EquipmentTypeId>('heavy_pallet_robot');
  const [pairRackId, setPairRackId] = useState<EquipmentTypeId>('mpu_pallet_rack');
  const [pairDocked, setPairDocked] = useState(true);

  const {
    model,
    groundField,
    framework,
    l01Field,
    l02Field,
    navigationComparison,
    lastRebuildMs,
    workerEnabled,
  } = useTridentFieldCompute(config, moduleAssignments);

  const activeEquipment = useMemo(
    () => buildEquipmentPrototype(selectedEquipmentId, equipmentDimOverrides[selectedEquipmentId]),
    [selectedEquipmentId, equipmentDimOverrides],
  );
  const activeRackModel = useMemo(
    () => buildStorageRackModel(rackFamily, rackParamOverrides[rackFamily]),
    [rackFamily, rackParamOverrides],
  );
  const rackGridValidation = useMemo(
    () => validateRackAgainstStorageGrid(activeRackModel, config),
    [activeRackModel, config],
  );
  const pairRobotPrototype = useMemo(
    () => buildEquipmentPrototype(pairRobotId, equipmentDimOverrides[pairRobotId]),
    [pairRobotId, equipmentDimOverrides],
  );
  const pairRackPrototype = useMemo(
    () => buildEquipmentPrototype(pairRackId, equipmentDimOverrides[pairRackId]),
    [pairRackId, equipmentDimOverrides],
  );
  const equipmentCompatibilityReport = useMemo(
    () =>
      evaluateRobotRackCompatibility(pairRobotPrototype, pairRackPrototype, {
        clearHeightFt: config.framework.automationClearHeightFt,
      }),
    [pairRobotPrototype, pairRackPrototype, config.framework.automationClearHeightFt],
  );
  const activeAmrRobot = useMemo(
    () => buildAmrRobotModel(amrModelKey, amrParamOverrides[amrModelKey]),
    [amrModelKey, amrParamOverrides],
  );
  const amrPairedRackModel = useMemo(
    () => buildStorageRackModel(amrPairedRackFamily, rackParamOverrides[amrPairedRackFamily]),
    [amrPairedRackFamily, rackParamOverrides],
  );
  const amrCompatibilityReport = useMemo(
    () => evaluateAmrToRackCompatibility(activeAmrRobot, amrPairedRackModel, config),
    [activeAmrRobot, amrPairedRackModel, config],
  );
  const activeInductionStation = useMemo(
    () =>
      buildInductionStationModel(inductionKey, inductionParamOverrides[inductionKey], config),
    [inductionKey, inductionParamOverrides, config],
  );
  const activeOutboundStation = useMemo(
    () => buildOutboundStationModel(outboundKey, outboundParamOverrides[outboundKey], config),
    [outboundKey, outboundParamOverrides, config],
  );
  const activeChargingMaintModel = useMemo(
    () =>
      buildChargingMaintenanceModel(
        chargingMaintKey,
        chargingMaintParamOverrides[chargingMaintKey],
        config,
      ),
    [chargingMaintKey, chargingMaintParamOverrides, config],
  );
  const equipmentViewerState = useMemo<EquipmentViewerSceneState>(
    () => ({
      subMode: inspectionSubMode,
      equipment: activeEquipment,
      rackModel: activeRackModel,
      isRackInspectionMode,
      showLoadedInventory,
      showDimensions: showRackDimensions,
      showBarcodeCellPad,
      gridValidation: rackGridValidation,
      lodPreview: equipmentLodPreview,
      rotationDeg: equipmentRotationDeg,
      showFootprint: showEqFootprint,
      showTurningEnvelope: showEqTurning,
      showDockingInterfaces: showEqDocking,
      showCellGrid: showEqCellGrid,
      pairTestActive,
      pairRobot: pairRobotPrototype,
      pairRack: pairRackPrototype,
      pairDocked,
      compatibilityReport: equipmentCompatibilityReport,
      amrRobot: activeAmrRobot,
      amrPairedRack: amrPairedRackModel,
      amrCompatibilityReport,
      amrShowPairedRack,
      amrAnimationDemo,
      amrAnimationPlaying,
      amrManualLiftFraction,
      amrStatusMode,
      inductionStation: activeInductionStation,
      inductionSequencePhase,
      inductionSequencePlaying,
      inductionShowBufferRacks,
      inductionShowSeparationZone,
      outboundStation: activeOutboundStation,
      outboundSequencePhase,
      outboundSequencePlaying,
      outboundShowSeparationZone,
      chargingMaintModel: activeChargingMaintModel,
      chargingDemoPhase,
      chargingDemoPlaying,
      chargingShowSpareRobots,
      chargingShowHighwayZone,
    }),
    [
      inspectionSubMode,
      activeEquipment,
      activeRackModel,
      isRackInspectionMode,
      showLoadedInventory,
      showRackDimensions,
      showBarcodeCellPad,
      rackGridValidation,
      equipmentLodPreview,
      equipmentRotationDeg,
      showEqFootprint,
      showEqTurning,
      showEqDocking,
      showEqCellGrid,
      pairTestActive,
      pairRobotPrototype,
      pairRackPrototype,
      pairDocked,
      equipmentCompatibilityReport,
      activeAmrRobot,
      amrPairedRackModel,
      amrCompatibilityReport,
      amrShowPairedRack,
      amrAnimationDemo,
      amrAnimationPlaying,
      amrManualLiftFraction,
      amrStatusMode,
      activeInductionStation,
      inductionSequencePhase,
      inductionSequencePlaying,
      inductionShowBufferRacks,
      inductionShowSeparationZone,
      activeOutboundStation,
      outboundSequencePhase,
      outboundSequencePlaying,
      outboundShowSeparationZone,
      activeChargingMaintModel,
      chargingDemoPhase,
      chargingDemoPlaying,
      chargingShowSpareRobots,
      chargingShowHighwayZone,
    ],
  );

  const floorFields = useMemo(
    () => [groundField, l01Field, l02Field] as const,
    [groundField, l01Field, l02Field],
  );

  const facilityDeployment = useMemo(
    () => buildFacilityDeployment(model, framework, floorFields, deploymentConfig),
    [model, framework, floorFields, deploymentConfig],
  );
  const structuralRegister = useMemo(
    () => buildStructuralValidationRegister(model, framework, facilityDeployment),
    [model, framework, facilityDeployment],
  );
  const zoningAnalysis = useMemo(
    () => analyzeMasterFacilityZoning(zoningConfig, floorFields),
    [zoningConfig, floorFields],
  );
  const masterFacility = useMemo(
    () => buildMasterFacilityModel(model, framework, zoningAnalysis, masterAssumptions),
    [model, framework, zoningAnalysis, masterAssumptions],
  );
  const inboundOperations = useMemo(
    () => buildInboundOperationsModel(masterFacility.zoneById.Z01, inboundConfig),
    [masterFacility.zoneById.Z01, inboundConfig],
  );
  const reserveStorage = useMemo(() => {
    const z04 = masterFacility.zoneById.Z04;
    return buildReserveStorageModel(z04.worldBounds, z04.clearHeightFt, reserveConfig);
  }, [masterFacility.zoneById.Z04, reserveConfig]);
  const outboundOperations = useMemo(
    () => buildOutboundOperationsModel(masterFacility.zoneById.Z03, outboundConfig),
    [masterFacility.zoneById.Z03, outboundConfig],
  );
  const verticalTransport = useMemo(
    () =>
      buildVerticalTransportModel(model, framework, verticalConfig, {
        inboundPalletsPerHr: inboundOperations.config.pathwayAPalletsPerHr,
        inboundCasesPerHr: inboundOperations.config.pathwayBCasesPerHr,
        inboundUnitsPerHr: inboundOperations.config.pathwayCUnitsPerHr,
        outboundPalletsPerHr: outboundOperations.config.streamAPalletsPerHr,
        outboundCasesPerHr: outboundOperations.config.streamBCasesPerHr,
        outboundParcelsPerHr: outboundOperations.config.streamCParcelsPerHr,
      }),
    [model, framework, verticalConfig, inboundOperations.config, outboundOperations.config],
  );

  const handleUpdateInboundConfig = useCallback((patch: Partial<InboundOperationsConfig>) => {
    setInboundConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetInboundConfig = useCallback(() => {
    setInboundConfig(DEFAULT_INBOUND_OPERATIONS_CONFIG);
  }, []);

  const handleUpdateReserveConfig = useCallback((patch: Partial<ReserveStorageConfig>) => {
    setReserveConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetReserveConfig = useCallback(() => {
    setReserveConfig(DEFAULT_RESERVE_STORAGE_CONFIG);
  }, []);

  const handleUpdateOutboundConfig = useCallback((patch: Partial<OutboundOperationsConfig>) => {
    setOutboundConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetOutboundConfig = useCallback(() => {
    setOutboundConfig(DEFAULT_OUTBOUND_OPERATIONS_CONFIG);
  }, []);

  const handleUpdateVerticalConfig = useCallback((patch: Partial<VerticalTransportConfig>) => {
    setVerticalConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetVerticalConfig = useCallback(() => {
    setVerticalConfig(DEFAULT_VERTICAL_TRANSPORT_CONFIG);
  }, []);

  const handleUpdateMasterAssumptions = useCallback(
    (patch: Partial<MasterFacilityAssumptionsConfig>) => {
      setMasterAssumptions((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const handleResetMasterAssumptions = useCallback(() => {
    setMasterAssumptions(DEFAULT_MASTER_FACILITY_ASSUMPTIONS);
  }, []);

  const persistPresets = useCallback((next: SavedZoningPreset[]) => {
    setSavedZoningPresets(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(ZONING_PRESETS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota / sandbox restriction errors
      }
    }
  }, []);

  const handleSaveZoningPreset = useCallback(
    (name: string) => {
      const entry: SavedZoningPreset = {
        id: `preset-${Date.now().toString(36)}`,
        name,
        savedAtIso: new Date().toISOString(),
        config: zoningConfig,
      };
      persistPresets([entry, ...savedZoningPresets].slice(0, 12));
    },
    [zoningConfig, savedZoningPresets, persistPresets],
  );

  const handleRestoreZoningPreset = useCallback(
    (presetId: string) => {
      const found = savedZoningPresets.find((p) => p.id === presetId);
      if (found) {
        setZoningConfig(found.config);
        setSelectedZoneId(null);
      }
    },
    [savedZoningPresets],
  );

  const handleDeleteZoningPreset = useCallback(
    (presetId: string) => {
      persistPresets(savedZoningPresets.filter((p) => p.id !== presetId));
    },
    [savedZoningPresets, persistPresets],
  );

  const handleUpdateFloorDeployment = useCallback(
    (floorId: FloorLevelId, patch: Partial<FloorDeploymentParams>) => {
      setDeploymentConfig((prev) => ({
        ...prev,
        floors: {
          ...prev.floors,
          [floorId]: { ...prev.floors[floorId], ...patch },
        },
      }));
    },
    [],
  );

  const handleFocusPilotBay = useCallback((floorId: FloorLevelId, moduleId: string) => {
    setSelectedFloor(floorId);
    setSectionSelection({ mode: 'bay', selectedSections: [], selectedBayId: moduleId });
    setViewPreset('isometric');
    setFitCounter((c) => c + 1);
  }, []);

  const handleChangeLayoutMode = useCallback((layoutMode: NavigationLayoutMode) => {
    setConfig((prev) => ({
      ...prev,
      navigation: { ...prev.navigation, layoutMode },
    }));
  }, []);

  const inspectionSections = useMemo(
    () => buildInspectionSections(groundField),
    [groundField],
  );

  const explorerSelection = useMemo(
    () =>
      resolveExplorerSelection(
        selectedFloor,
        sectionSelection,
        inspectionSections,
        model,
        floorFields,
        framework,
        slabControls.floorSeparationFt,
      ),
    [
      selectedFloor,
      sectionSelection,
      inspectionSections,
      model,
      floorFields,
      framework,
      slabControls.floorSeparationFt,
    ],
  );

  const floorOffsets = useMemo<Record<FloorLevelId, number>>(
    () => ({
      L00: computeFloorVisualOffsetY('L00', selectedFloor, slabControls.floorSeparationFt),
      L01: computeFloorVisualOffsetY('L01', selectedFloor, slabControls.floorSeparationFt),
      L02: computeFloorVisualOffsetY('L02', selectedFloor, slabControls.floorSeparationFt),
    }),
    [selectedFloor, slabControls.floorSeparationFt],
  );

  const activeSelectedColumn = useMemo(() => {
    if (!selectedColumnId) return null;
    return model.columnById.get(selectedColumnId) ?? null;
  }, [model, selectedColumnId]);

  const activeSelectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    for (const ff of floorFields) {
      const hit = ff.nodeById.get(selectedNodeId);
      if (hit) {
        return { node: hit, field: ff };
      }
    }
    return null;
  }, [floorFields, selectedNodeId]);

  const activeSelectedMember = useMemo(() => {
    if (!selectedMemberId) return null;
    return framework.memberById.get(selectedMemberId) ?? null;
  }, [framework, selectedMemberId]);

  const activeSelectedInboundAsset = useMemo(() => {
    if (!selectedInboundAssetId) return null;
    return inboundOperations.assetById.get(selectedInboundAssetId) ?? null;
  }, [inboundOperations, selectedInboundAssetId]);

  const activeSelectedReserveBlock = useMemo(() => {
    if (!selectedReserveBlockId) return null;
    return reserveStorage.blockById[selectedReserveBlockId] ?? null;
  }, [reserveStorage, selectedReserveBlockId]);

  const activeSelectedOutboundAsset = useMemo(() => {
    if (!selectedOutboundAssetId) return null;
    return outboundOperations.assetById.get(selectedOutboundAssetId) ?? null;
  }, [outboundOperations, selectedOutboundAssetId]);

  const activeSelectedVerticalAsset = useMemo(() => {
    if (!selectedVerticalAssetId) return null;
    return verticalTransport.assetById.get(selectedVerticalAssetId) ?? null;
  }, [verticalTransport, selectedVerticalAssetId]);

  const handleSelectColumn = useCallback((columnId: string | null) => {
    setSelectedColumnId(columnId);
    if (columnId !== null) {
      setSelectedNodeId(null);
      setSelectedMemberId(null);
      setSelectedInboundAssetId(null);
      setSelectedReserveBlockId(null);
      setSelectedOutboundAssetId(null);
      setSelectedVerticalAssetId(null);
    }
  }, []);

  const handleSelectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    if (nodeId !== null) {
      setSelectedColumnId(null);
      setSelectedMemberId(null);
      setSelectedInboundAssetId(null);
      setSelectedReserveBlockId(null);
      setSelectedOutboundAssetId(null);
      setSelectedVerticalAssetId(null);
    }
  }, []);

  const handleSelectMember = useCallback((memberId: string | null) => {
    setSelectedMemberId(memberId);
    if (memberId !== null) {
      setSelectedColumnId(null);
      setSelectedNodeId(null);
      setSelectedInboundAssetId(null);
      setSelectedReserveBlockId(null);
      setSelectedOutboundAssetId(null);
      setSelectedVerticalAssetId(null);
    }
  }, []);

  const handleSelectInboundAsset = useCallback((assetId: string | null) => {
    setSelectedInboundAssetId(assetId);
    if (assetId !== null) {
      setSelectedColumnId(null);
      setSelectedNodeId(null);
      setSelectedMemberId(null);
      setSelectedReserveBlockId(null);
      setSelectedOutboundAssetId(null);
      setSelectedVerticalAssetId(null);
    }
  }, []);

  const handleFocusInboundAsset = useCallback((assetId: string) => {
    setFocusRequest((prev) => ({
      kind: 'inbound_asset',
      id: assetId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleSelectReserveBlock = useCallback((blockId: string | null) => {
    setSelectedReserveBlockId(blockId);
    if (blockId !== null) {
      setSelectedColumnId(null);
      setSelectedNodeId(null);
      setSelectedMemberId(null);
      setSelectedInboundAssetId(null);
      setSelectedOutboundAssetId(null);
      setSelectedVerticalAssetId(null);
    }
  }, []);

  const handleFocusReserveBlock = useCallback((blockId: string) => {
    setFocusRequest((prev) => ({
      kind: 'reserve_block',
      id: blockId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleSelectOutboundAsset = useCallback((assetId: string | null) => {
    setSelectedOutboundAssetId(assetId);
    if (assetId !== null) {
      setSelectedColumnId(null);
      setSelectedNodeId(null);
      setSelectedMemberId(null);
      setSelectedInboundAssetId(null);
      setSelectedReserveBlockId(null);
      setSelectedVerticalAssetId(null);
    }
  }, []);

  const handleFocusOutboundAsset = useCallback((assetId: string) => {
    setFocusRequest((prev) => ({
      kind: 'outbound_asset',
      id: assetId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleSelectVerticalAsset = useCallback((assetId: string | null) => {
    setSelectedVerticalAssetId(assetId);
    if (assetId !== null) {
      setSelectedColumnId(null);
      setSelectedNodeId(null);
      setSelectedMemberId(null);
      setSelectedInboundAssetId(null);
      setSelectedReserveBlockId(null);
      setSelectedOutboundAssetId(null);
    }
  }, []);

  const handleFocusVerticalAsset = useCallback((assetId: string) => {
    setFocusRequest((prev) => ({
      kind: 'vertical_asset',
      id: assetId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleSelectFloor = useCallback((floor: SelectedFloor) => {
    setSelectedFloor(floor);
    setFitScope('section');
    setViewPreset((prev) => (prev === 'exploded' ? 'isometric' : prev));
    setFitCounter((c) => c + 1);
  }, []);

  const handleSelectViewPreset = useCallback((preset: ViewPreset) => {
    setViewPreset(preset);
    if (preset === 'perspective' || preset === 'walkthrough' || preset === 'equipment') {
      setProjectionMode('perspective');
    } else if (
      preset === 'isometric' ||
      preset === 'top' ||
      preset === 'front' ||
      preset === 'side'
    ) {
      setProjectionMode('orthographic');
    }
    setFitCounter((c) => c + 1);
  }, []);

  const handleFitSection = useCallback(() => {
    setFitScope('section');
    setViewPreset((prev) => (prev === 'exploded' || prev === 'walkthrough' ? 'isometric' : prev));
    setFitCounter((c) => c + 1);
  }, []);

  const handleFitFacility = useCallback(() => {
    setSelectedMacroZone('ALL_FACILITY');
    setFitScope('facility');
    setSelectedFloor('ALL');
    setSectionSelection({ mode: 'entire', selectedSections: [], selectedBayId: null });
    setViewPreset((prev) => (prev === 'exploded' || prev === 'walkthrough' ? 'isometric' : prev));
    setFitCounter((c) => c + 1);
  }, []);

  const handleSelectMacroZone = useCallback((zone: MacroZoneSelection) => {
    setSelectedMacroZone(zone);
    setFitScope('facility');
    if (zone !== 'ALL_FACILITY') {
      setZoneVisibility((prev) => (prev[zone] ? prev : { ...prev, [zone]: true }));
    }
    setViewPreset((prev) => (prev === 'exploded' || prev === 'walkthrough' ? 'isometric' : prev));
    setFitCounter((c) => c + 1);
  }, []);

  const handleToggleZoneVisibility = useCallback((zoneId: PrimaryZoneId) => {
    setZoneVisibility((prev) => ({ ...prev, [zoneId]: !prev[zoneId] }));
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedMacroZone('ALL_FACILITY');
    setFitScope('facility');
    setSelectedFloor('ALL');
    setSectionSelection({ mode: 'entire', selectedSections: [], selectedBayId: null });
    setClipping({
      x: { enabled: false, positionFt: 0, flip: false },
      y: { enabled: false, positionFt: 30, flip: false },
      z: { enabled: false, positionFt: 0, flip: false },
    });
    setSlabControls((prev) => ({ ...prev, floorSeparationFt: 0, activeBarcodeFloor: 'all' }));
    setViewPreset('isometric');
    setProjectionMode('orthographic');
    setSelectedColumnId(null);
    setSelectedNodeId(null);
    setSelectedMemberId(null);
    setFitCounter((c) => c + 1);
  }, []);

  const handleRunBenchmark = useCallback(async () => {
    if (benchmarkRunning) return;

    const prevFloor = selectedFloor;
    const prevSection = sectionSelection;
    const prevPreset = viewPreset;
    const prevProj = projectionMode;
    const prevGraphics = graphics;

    setBenchmarkRunning(true);
    setBenchmarkResults([]);

    const waitMs = (ms: number) =>
      new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    const runScenario = async (
      id: BenchmarkScenarioId,
      label: string,
      notes: string,
      setup: () => void,
    ): Promise<BenchmarkScenarioResult> => {
      setBenchmarkProgressLabel(label);
      setup();
      await waitMs(450);
      await waitMs(900);
      const s = telemetryLiveRef.current;
      return {
        id,
        label,
        provenance: 'measured',
        avgFps: s.fps,
        avgFrameMs: s.frameTimeMs,
        p95FrameMs: s.p95FrameTimeMs,
        drawCalls: s.drawCalls,
        triangles: s.triangles,
        visibleInstances: s.visibleInstances,
        geometries: s.geometries,
        textures: s.textures,
        lodTier: s.activeLodTier,
        activeChunks: s.activeChunks,
        frustumCulledChunks: s.frustumCulledChunks,
        notes,
      };
    };

    const results: BenchmarkScenarioResult[] = [];
    try {
      setGraphics({ ...prevGraphics, renderMode: 'continuous' });

      results.push(
        await runScenario(
          'all_floors',
          'All 3 Floors',
          'L00+L01+L02 Isometric overview',
          () => {
            setSelectedFloor('ALL');
            setSectionSelection({ mode: 'entire', selectedSections: [], selectedBayId: null });
            setViewPreset('isometric');
            setProjectionMode('orthographic');
            setFitCounter((c) => c + 1);
          },
        ),
      );

      results.push(
        await runScenario(
          'floor_isolation',
          'L00 Isolation',
          'Single-floor L00 with L01/L02 culled',
          () => {
            setSelectedFloor('L00');
            setSectionSelection({ mode: 'entire', selectedSections: [], selectedBayId: null });
            setViewPreset('isometric');
            setFitCounter((c) => c + 1);
          },
        ),
      );

      results.push(
        await runScenario(
          'top_down',
          'Top-Down Nav',
          'L00 orthographic plan view',
          () => {
            setSelectedFloor('L00');
            setSectionSelection({ mode: 'entire', selectedSections: [], selectedBayId: null });
            setViewPreset('top');
            setFitCounter((c) => c + 1);
          },
        ),
      );

      results.push(
        await runScenario(
          'exploded',
          'Exploded View',
          'Cross-section cutaway detail',
          () => {
            setViewPreset('exploded');
          },
        ),
      );

      results.push(
        await runScenario(
          'closeup_barcode',
          'Close-Up Barcode',
          'M01 bay close-up LOD inspection',
          () => {
            setSelectedFloor('L00');
            setViewPreset('isometric');
            setSectionSelection({ mode: 'bay', selectedSections: [], selectedBayId: 'M01' });
            setFocusRequest((p) => ({
              kind: 'node',
              id: 'L00-M01-ST-0001',
              nonce: (p?.nonce ?? 0) + 1,
            }));
          },
        ),
      );

      results.push(
        await runScenario(
          'rapid_camera',
          'Rapid Camera',
          'Continuous 3-floor orbital sweep',
          () => {
            setSelectedFloor('ALL');
            setSectionSelection({ mode: 'entire', selectedSections: [], selectedBayId: null });
            setViewPreset('perspective');
            setProjectionMode('perspective');
            setFitCounter((c) => c + 1);
            benchmarkSweepRef.current.active = true;
          },
        ),
      );
    } finally {
      benchmarkSweepRef.current.active = false;
      setSelectedFloor(prevFloor);
      setSectionSelection(prevSection);
      setViewPreset(prevPreset);
      setProjectionMode(prevProj);
      setGraphics(prevGraphics);
      setFitCounter((c) => c + 1);
      setBenchmarkResults(results);
      setBenchmarkRunning(false);
      setBenchmarkProgressLabel(null);
    }
  }, [benchmarkRunning, selectedFloor, sectionSelection, viewPreset, projectionMode, graphics]);

  const handleChangeFramingMode = useCallback((mode: FramingDisplayMode) => {
    setConfig((prev) => ({
      ...prev,
      framework: { ...prev.framework, framingMode: mode },
    }));
    setVisibility((prev) => ({
      ...prev,
      primaryGirders: true,
      trusses: true,
    }));
  }, []);

  const handleToggleVisibility = useCallback((key: keyof VisibilityState) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleFocusColumn = useCallback((columnId: string) => {
    setFocusRequest((prev) => ({
      kind: 'column',
      id: columnId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleFocusNode = useCallback((nodeId: string) => {
    setFocusRequest((prev) => ({
      kind: 'node',
      id: nodeId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleFocusMember = useCallback((memberId: string) => {
    setFocusRequest((prev) => ({
      kind: 'member',
      id: memberId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleFocusModule = useCallback((moduleId: string) => {
    setSectionSelection({ mode: 'bay', selectedSections: [], selectedBayId: moduleId });
    setViewPreset((prev) => (prev === 'exploded' ? 'isometric' : prev));
    setFitCounter((c) => c + 1);
  }, []);

  const handleAssignModuleOperation = useCallback(
    (moduleId: string, operation: ModuleOperationType) => {
      setModuleAssignments((prev) => {
        if (operation === 'storage') {
          const next = { ...prev };
          delete next[moduleId];
          return next;
        }
        return { ...prev, [moduleId]: operation };
      });
    },
    [],
  );

  const handleLookupId = useCallback(
    (id: string) => {
      if (model.columnById.has(id)) {
        handleSelectColumn(id);
        setVisibility((prev) => (prev.columns ? prev : { ...prev, columns: true }));
        handleFocusColumn(id);
        return true;
      }
      if (framework.memberById.has(id)) {
        handleSelectMember(id);
        handleFocusMember(id);
        return true;
      }
      for (const ff of floorFields) {
        if (ff.nodeById.has(id)) {
          handleSelectNode(id);
          setVisibility((prev) =>
            prev.automationGrid ? prev : { ...prev, automationGrid: true },
          );
          handleFocusNode(id);
          return true;
        }
      }
      return false;
    },
    [
      model,
      floorFields,
      framework,
      handleSelectColumn,
      handleSelectNode,
      handleSelectMember,
      handleFocusColumn,
      handleFocusNode,
      handleFocusMember,
    ],
  );

  const handleResetDefaults = useCallback(() => {
    setConfig(cloneDefaultConfig());
    setModuleAssignments({});
    setSelectedFloor('ALL');
    setSectionSelection({ mode: 'entire', selectedSections: [], selectedBayId: null });
    setClipping({
      x: { enabled: false, positionFt: 0, flip: false },
      y: { enabled: false, positionFt: 30, flip: false },
      z: { enabled: false, positionFt: 0, flip: false },
    });
    setSlabControls({
      showGroundSlab: true,
      showFirstFloorSlab: true,
      showSecondFloorSlab: true,
      showSteelDecking: true,
      slabOpacity: 0.88,
      activeBarcodeFloor: 'all',
      explodeFactor: 0.85,
      floorSeparationFt: 0,
    });
    setFitCounter((c) => c + 1);
  }, []);

  const handleSelectZone = useCallback((zoneId: string, floorId: FloorLevelId) => {
    setSelectedZoneId(zoneId);
    setLayoutFloorId(floorId);
  }, []);

  const togglePanelPin = useCallback(
    (panel: 'explorer' | 'inspector' | 'equipmentLibrary' | 'framing' | 'modules' | 'config') => {
      setPinnedPanels((prev) => ({ ...prev, [panel]: !prev[panel] }));
    },
    [],
  );

  const openSecondaryTool = useCallback((tool: 'framing' | 'modules' | 'config') => {
    if (tool === 'framing') {
      setFramingOpen((prev) => {
        const next = !prev;
        if (next) {
          setModulesOpen((m) => (pinnedPanels.modules ? m : false));
          setConfigOpen((c) => (pinnedPanels.config ? c : false));
        }
        return next;
      });
    } else if (tool === 'modules') {
      setModulesOpen((prev) => {
        const next = !prev;
        if (next) {
          setFramingOpen((f) => (pinnedPanels.framing ? f : false));
          setConfigOpen((c) => (pinnedPanels.config ? c : false));
        }
        return next;
      });
    } else {
      setConfigOpen((prev) => {
        const next = !prev;
        if (next) {
          setFramingOpen((f) => (pinnedPanels.framing ? f : false));
          setModulesOpen((m) => (pinnedPanels.modules ? m : false));
        }
        return next;
      });
    }
  }, [pinnedPanels.config, pinnedPanels.framing, pinnedPanels.modules]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (fullscreenViewport) {
          setFullscreenViewport(false);
          return;
        }
        setSelectedColumnId(null);
        setSelectedNodeId(null);
        setSelectedMemberId(null);
        setSelectedInboundAssetId(null);
        setSelectedReserveBlockId(null);
        setSelectedOutboundAssetId(null);
        setSelectedVerticalAssetId(null);
        if (!pinnedPanels.explorer) setExplorerOpen(false);
        if (!pinnedPanels.framing) setFramingOpen(false);
        if (!pinnedPanels.modules) setModulesOpen(false);
        if (!pinnedPanels.config) setConfigOpen(false);
        if (!pinnedPanels.inspector) setRightSidebarOpen(false);
        if (viewPreset === 'walkthrough') {
          handleSelectViewPreset('isometric');
        }
      } else if (viewPreset !== 'walkthrough') {
        if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          setFullscreenViewport((prev) => !prev);
        } else if (e.key === '1') handleSelectViewPreset('isometric');
        else if (e.key === '2') handleSelectViewPreset('top');
        else if (e.key === '3') handleSelectViewPreset('front');
        else if (e.key === '4') handleSelectViewPreset('side');
        else if (e.key === '5') handleSelectViewPreset('perspective');
        else if (e.key === '6') handleSelectViewPreset('walkthrough');
        else if (e.key === '7') handleSelectViewPreset('exploded');
        else if (e.key === '8') {
          setEquipmentLibOpen(true);
          handleSelectViewPreset('equipment');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenViewport, handleSelectViewPreset, pinnedPanels, viewPreset]);

  const inspectorSideOffsetPx =
    rightSidebarOpen && !rightSidebarCollapsed ? rightSidebarWidthPx + 20 : 10;

  return (
    <main className={`app-shell ${fullscreenViewport ? 'is-fullscreen' : ''}`}>
      <div className="viewport-canvas-wrap">
        <TridentScene
          model={model}
          masterFacility={masterFacility}
          zoneVisibility={zoneVisibility}
          selectedMacroZone={selectedMacroZone}
          fitScope={fitScope}
          onSelectMacroZone={handleSelectMacroZone}
          inboundOperations={inboundOperations}
          selectedInboundAssetId={selectedInboundAssetId}
          onSelectInboundAsset={handleSelectInboundAsset}
          reserveStorage={reserveStorage}
          selectedReserveBlockId={selectedReserveBlockId}
          onSelectReserveBlock={handleSelectReserveBlock}
          outboundOperations={outboundOperations}
          selectedOutboundAssetId={selectedOutboundAssetId}
          onSelectOutboundAsset={handleSelectOutboundAsset}
          verticalTransport={verticalTransport}
          selectedVerticalAssetId={selectedVerticalAssetId}
          onSelectVerticalAsset={handleSelectVerticalAsset}
          floorFields={floorFields}
          framework={framework}
          explorerSelection={explorerSelection}
          floorOffsets={floorOffsets}
          viewPreset={viewPreset}
          projectionMode={projectionMode}
          clipping={clipping}
          slabControls={slabControls}
          visibility={visibility}
          graphics={graphics}
          equipmentViewer={equipmentViewerState}
          facilityDeployment={facilityDeployment}
          zoningConfig={zoningConfig}
          selectedZoneId={selectedZoneId}
          showZoneBoundaries={showZoneBoundaries}
          showZoneNames={showZoneNames}
          onSelectZone={handleSelectZone}
          lastRebuildMs={lastRebuildMs}
          workerEnabled={workerEnabled}
          telemetryLiveRef={telemetryLiveRef}
          onTelemetryUpdate={setTelemetry}
          benchmarkSweepRef={benchmarkSweepRef}
          selectedColumnId={activeSelectedColumn?.id ?? null}
          selectedNodeId={activeSelectedNode?.node.id ?? null}
          selectedMemberId={activeSelectedMember?.id ?? null}
          onSelectColumn={handleSelectColumn}
          onSelectNode={handleSelectNode}
          onSelectMember={handleSelectMember}
          fitCounter={fitCounter}
          focusRequest={focusRequest}
        />
      </div>

      {fullscreenViewport ? (
        <button
          type="button"
          className="bim-panel cad-fullscreen-exit"
          onClick={() => setFullscreenViewport(false)}
          title="Restore CAD workspace chrome (Esc or F)"
        >
          Exit Fullscreen (Esc)
        </button>
      ) : (
        <>
          <ViewportToolbar
            projectBar={<HeaderOverlay model={model} framework={framework} />}
            viewPreset={viewPreset}
            selectedFloor={selectedFloor}
            selectedMacroZone={selectedMacroZone}
            zoneVisibility={zoneVisibility}
            framingMode={config.framework.framingMode}
            navigationLayoutMode={config.navigation.layoutMode}
            deploymentScope={deploymentConfig.scope}
            showLoadedRacks={deploymentConfig.showLoadedRacks}
            visibility={visibility}
            slabOpacity={slabControls.slabOpacity}
            showZoneBoundaries={showZoneBoundaries}
            showZoneNames={showZoneNames}
            legendOpen={legendOpen}
            fullscreenViewport={fullscreenViewport}
            explorerOpen={explorerOpen}
            explorerPinned={pinnedPanels.explorer}
            inspectorOpen={rightSidebarOpen && !rightSidebarCollapsed}
            inspectorPinned={pinnedPanels.inspector}
            framingOpen={framingOpen}
            modulesOpen={modulesOpen}
            configOpen={configOpen}
            layoutEditorOpen={layoutEditorOpen}
            onSelectViewPreset={(preset) => {
              if (preset === 'equipment') {
                setEquipmentLibOpen(true);
              }
              handleSelectViewPreset(preset);
            }}
            onSelectFloor={handleSelectFloor}
            onSelectMacroZone={handleSelectMacroZone}
            onToggleZoneVisibility={handleToggleZoneVisibility}
            onFitFacility={handleFitFacility}
            onFitSection={handleFitSection}
            onResetView={handleResetView}
            onChangeFramingMode={handleChangeFramingMode}
            onChangeNavigationLayoutMode={handleChangeLayoutMode}
            onChangeDeploymentScope={(scope) =>
              setDeploymentConfig((prev) => ({ ...prev, scope }))
            }
            onToggleLoadedRacks={() =>
              setDeploymentConfig((prev) => ({
                ...prev,
                showLoadedRacks: !prev.showLoadedRacks,
              }))
            }
            onToggleVisibility={handleToggleVisibility}
            onChangeSlabOpacity={(opacity) =>
              setSlabControls((prev) => ({ ...prev, slabOpacity: opacity }))
            }
            onToggleZoneBoundaries={() => setShowZoneBoundaries((v) => !v)}
            onToggleZoneNames={() => setShowZoneNames((v) => !v)}
            onToggleLegend={() => setLegendOpen((prev) => !prev)}
            onToggleFullscreen={() => setFullscreenViewport((prev) => !prev)}
            onToggleExplorer={() => setExplorerOpen((prev) => !prev)}
            onToggleFraming={() => openSecondaryTool('framing')}
            onToggleModules={() => openSecondaryTool('modules')}
            onToggleConfig={() => openSecondaryTool('config')}
            onTogglePerf={() => {
              if (
                rightSidebarOpen &&
                !rightSidebarCollapsed &&
                rightSidebarTab === 'performance'
              ) {
                setRightSidebarOpen(false);
              } else {
                setRightSidebarOpen(true);
                setRightSidebarCollapsed(false);
                setRightSidebarTab('performance');
              }
            }}
            onToggleEquipMgr={() => {
              if (
                rightSidebarOpen &&
                !rightSidebarCollapsed &&
                rightSidebarTab === 'equipment'
              ) {
                setRightSidebarOpen(false);
              } else {
                setRightSidebarOpen(true);
                setRightSidebarCollapsed(false);
                setRightSidebarTab('equipment');
              }
            }}
            onOpenEngineeringTab={() => {
              setRightSidebarOpen(true);
              setRightSidebarCollapsed(false);
              setRightSidebarTab('engineering');
            }}
            onToggleInspector={() => {
              if (rightSidebarOpen && !rightSidebarCollapsed) {
                setRightSidebarOpen(false);
              } else {
                setRightSidebarOpen(true);
                setRightSidebarCollapsed(false);
              }
            }}
            onToggleLayoutEditor={() => setLayoutEditorOpen((prev) => !prev)}
          />

          {viewPreset === 'equipment' ? (
            <PanelFlyout
              open={equipmentLibOpen}
              side="left"
              eyebrow="STAGE 04 · EQUIPMENT LAB"
              title="Parametric Equipment Viewer"
              ariaLabel="Equipment & Station Inspection Library"
              widthPx={356}
              pinned={pinnedPanels.equipmentLibrary}
              onTogglePin={() => togglePanelPin('equipmentLibrary')}
              onClose={() => setEquipmentLibOpen(false)}
            >
              <EquipmentLibraryPanel
                embedded={true}
            subMode={inspectionSubMode}
            chargingMaintKey={chargingMaintKey}
            chargingMaintModel={activeChargingMaintModel}
            chargingDemoPhase={chargingDemoPhase}
            chargingDemoPlaying={chargingDemoPlaying}
            chargingShowSpareRobots={chargingShowSpareRobots}
            chargingShowHighwayZone={chargingShowHighwayZone}
            outboundKey={outboundKey}
            outboundStation={activeOutboundStation}
            outboundSequencePhase={outboundSequencePhase}
            outboundSequencePlaying={outboundSequencePlaying}
            outboundShowSeparationZone={outboundShowSeparationZone}
            inductionKey={inductionKey}
            inductionStation={activeInductionStation}
            inductionSequencePhase={inductionSequencePhase}
            inductionSequencePlaying={inductionSequencePlaying}
            inductionShowBufferRacks={inductionShowBufferRacks}
            inductionShowSeparationZone={inductionShowSeparationZone}
            amrModelKey={amrModelKey}
            amrRobot={activeAmrRobot}
            amrPairedRackFamily={amrPairedRackFamily}
            amrPairedRack={amrPairedRackModel}
            amrCompatibilityReport={amrCompatibilityReport}
            amrShowPairedRack={amrShowPairedRack}
            amrAnimationDemo={amrAnimationDemo}
            amrAnimationPlaying={amrAnimationPlaying}
            amrManualLiftFraction={amrManualLiftFraction}
            amrStatusMode={amrStatusMode}
            rackFamily={rackFamily}
            rackModel={activeRackModel}
            isRackInspectionMode={isRackInspectionMode}
            showLoadedInventory={showLoadedInventory}
            showDimensions={showRackDimensions}
            showBarcodeCellPad={showBarcodeCellPad}
            gridValidation={rackGridValidation}
            selectedId={selectedEquipmentId}
            equipment={activeEquipment}
            lodPreview={equipmentLodPreview}
            rotationDeg={equipmentRotationDeg}
            showFootprint={showEqFootprint}
            showTurningEnvelope={showEqTurning}
            showDockingInterfaces={showEqDocking}
            showCellGrid={showEqCellGrid}
            pairTestActive={pairTestActive}
            pairRobotId={pairRobotId}
            pairRackId={pairRackId}
            pairDocked={pairDocked}
            compatibilityReport={equipmentCompatibilityReport}
            onSelectChargingMaintKey={(key) => {
              setChargingMaintKey(key);
              setInspectionSubMode('charging_maint');
              setIsRackInspectionMode(false);
            }}
            onUpdateChargingMaintParams={(key, params) =>
              setChargingMaintParamOverrides((prev) => ({
                ...prev,
                [key]: { ...prev[key], ...params },
              }))
            }
            onResetChargingMaintParams={(key) =>
              setChargingMaintParamOverrides((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
              })
            }
            onChangeChargingDemoPhase={(phase) => {
              setChargingDemoPhase(phase);
              setChargingDemoPlaying(phase !== 'static');
            }}
            onToggleChargingDemoPlaying={() => setChargingDemoPlaying((v) => !v)}
            onToggleChargingSpareRobots={() => setChargingShowSpareRobots((v) => !v)}
            onToggleChargingHighwayZone={() => setChargingShowHighwayZone((v) => !v)}
            onSelectOutboundKey={(key) => {
              setOutboundKey(key);
              setInspectionSubMode('outbound');
              setIsRackInspectionMode(false);
            }}
            onUpdateOutboundParams={(key, params) =>
              setOutboundParamOverrides((prev) => ({
                ...prev,
                [key]: { ...prev[key], ...params },
              }))
            }
            onResetOutboundParams={(key) =>
              setOutboundParamOverrides((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
              })
            }
            onChangeOutboundSequencePhase={(phase) => {
              setOutboundSequencePhase(phase);
              setOutboundSequencePlaying(phase !== 'static');
            }}
            onToggleOutboundSequencePlaying={() => setOutboundSequencePlaying((v) => !v)}
            onToggleOutboundSeparationZone={() => setOutboundShowSeparationZone((v) => !v)}
            onSelectInductionKey={(key) => {
              setInductionKey(key);
              setInspectionSubMode('induction');
              setIsRackInspectionMode(false);
            }}
            onUpdateInductionParams={(key, params) =>
              setInductionParamOverrides((prev) => ({
                ...prev,
                [key]: { ...prev[key], ...params },
              }))
            }
            onResetInductionParams={(key) =>
              setInductionParamOverrides((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
              })
            }
            onChangeInductionSequencePhase={(phase) => {
              setInductionSequencePhase(phase);
              setInductionSequencePlaying(phase !== 'static');
            }}
            onToggleInductionSequencePlaying={() => setInductionSequencePlaying((v) => !v)}
            onToggleInductionBufferRacks={() => setInductionShowBufferRacks((v) => !v)}
            onToggleInductionSeparationZone={() => setInductionShowSeparationZone((v) => !v)}
            onSelectAmrModel={(key) => {
              setAmrModelKey(key);
              setInspectionSubMode('robots');
              setIsRackInspectionMode(false);
              setAmrPairedRackFamily(key === 'heavy_pallet_amr' ? 'mpu' : 'mcu');
            }}
            onUpdateAmrParams={(key, params) =>
              setAmrParamOverrides((prev) => ({
                ...prev,
                [key]: { ...prev[key], ...params },
              }))
            }
            onResetAmrParams={(key) =>
              setAmrParamOverrides((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
              })
            }
            onChangeAmrPairedRackFamily={setAmrPairedRackFamily}
            onToggleAmrPairedRack={() => setAmrShowPairedRack((v) => !v)}
            onChangeAmrAnimationDemo={(demo) => {
              setAmrAnimationDemo(demo);
              setAmrAnimationPlaying(demo !== 'static');
              if (demo === 'rack_pickup' || demo === 'rack_lower') {
                setAmrShowPairedRack(true);
              }
              if (demo === 'wheel_spin' || demo === 'robot_rotate') {
                setAmrStatusMode('traveling');
              } else if (demo === 'lift_cycle' || demo === 'rack_pickup' || demo === 'rack_lower') {
                setAmrStatusMode('lifting');
              } else if (demo === 'static') {
                setAmrStatusMode('idle');
              }
            }}
            onToggleAmrAnimationPlaying={() => setAmrAnimationPlaying((v) => !v)}
            onChangeAmrManualLift={(fraction) => {
              setAmrAnimationDemo('static');
              setAmrAnimationPlaying(false);
              setAmrManualLiftFraction(fraction);
            }}
            onChangeAmrStatusMode={setAmrStatusMode}
            onSelectRackFamily={(fam) => {
              setRackFamily(fam);
              setInspectionSubMode('racks');
              setIsRackInspectionMode(true);
              setPairTestActive(false);
            }}
            onUpdateRackParams={(fam, params) =>
              setRackParamOverrides((prev) => ({
                ...prev,
                [fam]: { ...prev[fam], ...params },
              }))
            }
            onResetRackParams={(fam) =>
              setRackParamOverrides((prev) => {
                const next = { ...prev };
                delete next[fam];
                return next;
              })
            }
            onToggleLoadedInventory={setShowLoadedInventory}
            onToggleDimensions={() => setShowRackDimensions((v) => !v)}
            onToggleBarcodeCellPad={() => setShowBarcodeCellPad((v) => !v)}
            onSelectEquipment={(id) => {
              setSelectedEquipmentId(id);
              setInspectionSubMode('other');
              setIsRackInspectionMode(false);
              setPairTestActive(false);
            }}
            onUpdateDimensions={(id, dims) =>
              setEquipmentDimOverrides((prev) => ({
                ...prev,
                [id]: { ...prev[id], ...dims },
              }))
            }
            onResetDimensions={(id) =>
              setEquipmentDimOverrides((prev) => {
                const next = { ...prev };
                delete next[id];
                return next;
              })
            }
            onChangeLodPreview={setEquipmentLodPreview}
            onChangeRotationDeg={setEquipmentRotationDeg}
            onToggleFootprint={() => setShowEqFootprint((v) => !v)}
            onToggleTurningEnvelope={() => setShowEqTurning((v) => !v)}
            onToggleDockingInterfaces={() => setShowEqDocking((v) => !v)}
            onToggleCellGrid={() => setShowEqCellGrid((v) => !v)}
            onTogglePairTest={() => setPairTestActive((v) => !v)}
            onChangePairRobot={setPairRobotId}
            onChangePairRack={setPairRackId}
            onTogglePairDocked={() => setPairDocked((v) => !v)}
            onCloseToFacility={() => handleSelectViewPreset('isometric')}
          />
        </PanelFlyout>
      ) : (
        <FloorSectionExplorerPanel
          open={explorerOpen}
          pinned={pinnedPanels.explorer}
          onTogglePin={() => togglePanelPin('explorer')}
          structuralModel={model}
          groundField={groundField}
          sections={inspectionSections}
          selectedFloor={selectedFloor}
          sectionSelection={sectionSelection}
          explorerSelection={explorerSelection}
          clipping={clipping}
          slabControls={slabControls}
          isExplodedDetail={viewPreset === 'exploded'}
          onSelectFloor={handleSelectFloor}
          onUpdateSectionSelection={(updater) => {
            setFitScope('section');
            setSectionSelection(updater);
          }}
          onUpdateClipping={setClipping}
          onUpdateSlabControls={setSlabControls}
          onFitSection={handleFitSection}
          onOpenExplodedDetail={() => handleSelectViewPreset('exploded')}
          onClose={() => setExplorerOpen(false)}
        />
      )}

      <RightInspectorSidebar
        open={rightSidebarOpen}
        collapsed={rightSidebarCollapsed}
        pinned={pinnedPanels.inspector}
        activeTab={rightSidebarTab}
        widthPx={rightSidebarWidthPx}
        onChangeTab={setRightSidebarTab}
        onChangeWidthPx={setRightSidebarWidthPx}
        onToggleCollapsed={() => setRightSidebarCollapsed((prev) => !prev)}
        onTogglePin={() => togglePanelPin('inspector')}
        onClose={() => setRightSidebarOpen(false)}
        deployment={facilityDeployment}
        structuralRegister={structuralRegister}
        zoningAnalysis={zoningAnalysis}
        masterFacility={masterFacility}
        onUpdateMasterAssumptions={handleUpdateMasterAssumptions}
        onResetMasterAssumptions={handleResetMasterAssumptions}
        inboundOperations={inboundOperations}
        onUpdateInboundConfig={handleUpdateInboundConfig}
        onResetInboundConfig={handleResetInboundConfig}
        reserveStorage={reserveStorage}
        onUpdateReserveConfig={handleUpdateReserveConfig}
        onResetReserveConfig={handleResetReserveConfig}
        outboundOperations={outboundOperations}
        onUpdateOutboundConfig={handleUpdateOutboundConfig}
        onResetOutboundConfig={handleResetOutboundConfig}
        verticalTransport={verticalTransport}
        onUpdateVerticalConfig={handleUpdateVerticalConfig}
        onResetVerticalConfig={handleResetVerticalConfig}
        onOpenLayoutEditor={() => setLayoutEditorOpen(true)}
        onChangeScope={(scope) => setDeploymentConfig((prev) => ({ ...prev, scope }))}
        onToggleLoadedRacks={() =>
          setDeploymentConfig((prev) => ({
            ...prev,
            showLoadedRacks: !prev.showLoadedRacks,
          }))
        }
        onUpdateFloorParams={handleUpdateFloorDeployment}
        onResetDeployment={() => setDeploymentConfig(DEFAULT_FACILITY_DEPLOYMENT_CONFIG)}
        onFocusPilotBay={handleFocusPilotBay}
        telemetry={telemetry}
        graphics={graphics}
        onChangeGraphics={setGraphics}
        benchmarkResults={benchmarkResults}
        benchmarkRunning={benchmarkRunning}
        benchmarkProgressLabel={benchmarkProgressLabel}
        onRunBenchmark={handleRunBenchmark}
      />

      <div
        className="secondary-right-stack"
        style={{ right: `${inspectorSideOffsetPx}px` }}
      >
        {activeSelectedColumn && (
          <ColumnInspector
            column={activeSelectedColumn}
            materialLabel={config.column.materialLabel}
            connectedMemberIds={
              framework.columnConnectedMembers.get(activeSelectedColumn.id) ?? []
            }
            onSelectMember={(mid) => {
              handleSelectMember(mid);
              handleFocusMember(mid);
            }}
            onFocusColumn={handleFocusColumn}
            onClose={() => setSelectedColumnId(null)}
          />
        )}

        {activeSelectedMember && (
          <StructuralInspector
            member={activeSelectedMember}
            onSelectMember={(mid) => {
              handleSelectMember(mid);
              handleFocusMember(mid);
            }}
            onSelectColumn={(cid) => {
              handleSelectColumn(cid);
              handleFocusColumn(cid);
            }}
            onFocusMember={handleFocusMember}
            onClose={() => setSelectedMemberId(null)}
          />
        )}

        {activeSelectedNode && (
          <NodeInspector
            node={activeSelectedNode.node}
            moduleData={activeSelectedNode.field.moduleById.get(
              activeSelectedNode.node.moduleId,
            )}
            onSelectNode={(id) => {
              handleSelectNode(id);
              handleFocusNode(id);
            }}
            onFocusNode={handleFocusNode}
            onClose={() => setSelectedNodeId(null)}
          />
        )}

        {activeSelectedInboundAsset && (
          <InboundAssetInspector
            asset={activeSelectedInboundAsset}
            onSelectAsset={(id) => {
              handleSelectInboundAsset(id);
              handleFocusInboundAsset(id);
            }}
            onFocusAsset={handleFocusInboundAsset}
            onClose={() => setSelectedInboundAssetId(null)}
          />
        )}

        {activeSelectedReserveBlock && (
          <ReserveAssetInspector
            block={activeSelectedReserveBlock}
            onFocusBlock={handleFocusReserveBlock}
            onClose={() => setSelectedReserveBlockId(null)}
          />
        )}

        {activeSelectedOutboundAsset && (
          <OutboundAssetInspector
            asset={activeSelectedOutboundAsset}
            outboundOperations={outboundOperations}
            onSelectAsset={(id) => {
              handleSelectOutboundAsset(id);
              handleFocusOutboundAsset(id);
            }}
            onFocusAsset={handleFocusOutboundAsset}
            onClose={() => setSelectedOutboundAssetId(null)}
          />
        )}

        {activeSelectedVerticalAsset && (
          <VerticalTransportInspector
            asset={activeSelectedVerticalAsset}
            onFocusAsset={handleFocusVerticalAsset}
            onClose={() => setSelectedVerticalAssetId(null)}
          />
        )}
      </div>

      <PanelFlyout
        open={framingOpen}
        side="right"
        offsetPx={inspectorSideOffsetPx}
        widthPx={334}
        eyebrow="COMPOSITE FLOORS & FRAMING"
        title="Slabs, Framing & Cutaway"
        ariaLabel="Slabs, Framing & Cutaway"
        pinned={pinnedPanels.framing}
        onTogglePin={() => togglePanelPin('framing')}
        onClose={() => setFramingOpen(false)}
      >
        <FramingComparisonPanel
          embedded={true}
          framework={framework}
          slabControls={slabControls}
          isExplodedView={viewPreset === 'exploded'}
          onChangeFramingMode={handleChangeFramingMode}
          onUpdateSlabControls={setSlabControls}
          onOpenExplodedView={() => handleSelectViewPreset('exploded')}
          onClose={() => setFramingOpen(false)}
        />
      </PanelFlyout>

      <PanelFlyout
        open={modulesOpen}
        side="right"
        offsetPx={inspectorSideOffsetPx}
        widthPx={336}
        eyebrow="MODULAR AUTOMATION FIELD · STAGE 02.4"
        title={`${groundField.modules.length}-Bay Single-Lane Assignment`}
        ariaLabel="Module Field Assignment"
        pinned={pinnedPanels.modules}
        onTogglePin={() => togglePanelPin('modules')}
        onClose={() => setModulesOpen(false)}
      >
        <ModuleManagerPanel
          embedded={true}
          field={groundField}
          layoutMode={config.navigation.layoutMode}
          comparison={navigationComparison}
          selectedModuleId={selectedModuleId}
          onChangeLayoutMode={handleChangeLayoutMode}
          onSelectModule={setSelectedModuleId}
          onAssignModuleOperation={handleAssignModuleOperation}
          onFocusModule={handleFocusModule}
          onResetAllModules={() => setModuleAssignments({})}
          onClose={() => setModulesOpen(false)}
        />
      </PanelFlyout>

      <PanelFlyout
        open={configOpen}
        side="right"
        offsetPx={inspectorSideOffsetPx}
        widthPx={336}
        eyebrow="CENTRALIZED CONFIGURATION"
        title="Structure, Nav & L01 Framework"
        ariaLabel="Parametric Configuration"
        pinned={pinnedPanels.config}
        onTogglePin={() => togglePanelPin('config')}
        onClose={() => setConfigOpen(false)}
      >
        <ConfigPanel
          embedded={true}
          config={config}
          model={model}
          field={groundField}
          onUpdateConfig={setConfig}
          onResetDefaults={handleResetDefaults}
          onLookupId={handleLookupId}
          onClose={() => setConfigOpen(false)}
        />
      </PanelFlyout>

      {legendOpen && <AxisLegend viewPreset={viewPreset} />}

      <WorkspaceStatusBar
        framework={framework}
        explorerSelection={explorerSelection}
        viewPreset={viewPreset}
        projectionMode={projectionMode}
        deployment={facilityDeployment}
        zoningAnalysis={zoningAnalysis}
        masterFacility={masterFacility}
        selectedMacroZone={selectedMacroZone}
        telemetry={telemetry}
        inspectorOpen={rightSidebarOpen && !rightSidebarCollapsed}
        onOpenPerformanceTab={() => {
          setRightSidebarOpen(true);
          setRightSidebarCollapsed(false);
          setRightSidebarTab('performance');
        }}
        onOpenEngineeringTab={() => {
          setRightSidebarOpen(true);
          setRightSidebarCollapsed(false);
          setRightSidebarTab('engineering');
        }}
      />

      <FacilityLayoutEditor
        open={layoutEditorOpen}
        zoningConfig={zoningConfig}
        zoningAnalysis={zoningAnalysis}
        activeFloorId={layoutFloorId}
        selectedZoneId={selectedZoneId}
        showZoneBoundaries={showZoneBoundaries}
        showZoneNames={showZoneNames}
        show3DOverlay={visibility.facilityZones}
        savedPresets={savedZoningPresets}
        onChangeFloor={(fid) => {
          setLayoutFloorId(fid);
          setSelectedFloor(fid);
          setSelectedZoneId(null);
        }}
        onSelectZone={setSelectedZoneId}
        onUpdateConfig={setZoningConfig}
        onResetDefaults={() => {
          setZoningConfig(createDefaultMasterZoningConfig());
          setSelectedZoneId(null);
        }}
        onToggleBoundaries={() => setShowZoneBoundaries((v) => !v)}
        onToggleNames={() => setShowZoneNames((v) => !v)}
        onToggle3DOverlay={() =>
          setVisibility((prev) => ({ ...prev, facilityZones: !prev.facilityZones }))
        }
        onSavePreset={handleSaveZoningPreset}
        onRestorePreset={handleRestoreZoningPreset}
        onDeletePreset={handleDeleteZoningPreset}
        onClose={() => setLayoutEditorOpen(false)}
      />
        </>
      )}
    </main>
  );
}

export default App;
