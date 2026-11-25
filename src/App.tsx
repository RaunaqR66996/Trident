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
import type { FocusTargetRequest } from './components/scene/CameraRig';
import { TridentScene } from './components/scene/TridentScene';
import { HeaderOverlay } from './components/ui/HeaderOverlay';
import { ViewportToolbar } from './components/ui/ViewportToolbar';
import { FloorSectionExplorerPanel } from './components/ui/FloorSectionExplorerPanel';
import { ColumnInspector } from './components/ui/ColumnInspector';
import { NodeInspector } from './components/ui/NodeInspector';
import { StructuralInspector } from './components/ui/StructuralInspector';
import { FramingComparisonPanel } from './components/ui/FramingComparisonPanel';
import { ModuleManagerPanel } from './components/ui/ModuleManagerPanel';
import { ConfigPanel } from './components/ui/ConfigPanel';
import { PerformanceMonitorPanel } from './components/ui/PerformanceMonitorPanel';
import { AxisLegend } from './components/ui/AxisLegend';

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
  });

  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const [explorerOpen, setExplorerOpen] = useState(true);
  const [framingOpen, setFramingOpen] = useState(false);
  const [modulesOpen, setModulesOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [perfOpen, setPerfOpen] = useState(true);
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

  const floorFields = useMemo(
    () => [groundField, l01Field, l02Field] as const,
    [groundField, l01Field, l02Field],
  );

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

  const handleSelectColumn = useCallback((columnId: string | null) => {
    setSelectedColumnId(columnId);
    if (columnId !== null) {
      setSelectedNodeId(null);
      setSelectedMemberId(null);
    }
  }, []);

  const handleSelectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    if (nodeId !== null) {
      setSelectedColumnId(null);
      setSelectedMemberId(null);
    }
  }, []);

  const handleSelectMember = useCallback((memberId: string | null) => {
    setSelectedMemberId(memberId);
    if (memberId !== null) {
      setSelectedColumnId(null);
      setSelectedNodeId(null);
    }
  }, []);

  const handleSelectFloor = useCallback((floor: SelectedFloor) => {
    setSelectedFloor(floor);
    setViewPreset((prev) => (prev === 'exploded' ? 'isometric' : prev));
    setFitCounter((c) => c + 1);
  }, []);

  const handleSelectViewPreset = useCallback((preset: ViewPreset) => {
    setViewPreset(preset);
    if (preset === 'perspective' || preset === 'walkthrough') {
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
    setViewPreset((prev) => (prev === 'exploded' || prev === 'walkthrough' ? 'isometric' : prev));
    setFitCounter((c) => c + 1);
  }, []);

  const handleResetView = useCallback(() => {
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
        setSelectedColumnId(null);
        setSelectedNodeId(null);
        setSelectedMemberId(null);
        if (viewPreset === 'walkthrough') {
          handleSelectViewPreset('isometric');
        }
      } else if (viewPreset !== 'walkthrough') {
        if (e.key === '1') handleSelectViewPreset('isometric');
        else if (e.key === '2') handleSelectViewPreset('top');
        else if (e.key === '3') handleSelectViewPreset('front');
        else if (e.key === '4') handleSelectViewPreset('side');
        else if (e.key === '5') handleSelectViewPreset('perspective');
        else if (e.key === '6') handleSelectViewPreset('walkthrough');
        else if (e.key === '7') handleSelectViewPreset('exploded');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectViewPreset, viewPreset]);

  return (
    <main className="app-shell">
      <div className="viewport-canvas-wrap">
        <TridentScene
          model={model}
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

      <HeaderOverlay
        model={model}
        framework={framework}
        explorerSelection={explorerSelection}
      />

      {explorerOpen && (
        <div className="left-stack">
          <FloorSectionExplorerPanel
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
            onUpdateSectionSelection={setSectionSelection}
            onUpdateClipping={setClipping}
            onUpdateSlabControls={setSlabControls}
            onFitSection={handleFitSection}
            onOpenExplodedDetail={() => handleSelectViewPreset('exploded')}
            onClose={() => setExplorerOpen(false)}
          />
        </div>
      )}

      <div className="right-stack">
        {perfOpen && (
          <PerformanceMonitorPanel
            telemetry={telemetry}
            graphics={graphics}
            onChangeGraphics={setGraphics}
            benchmarkResults={benchmarkResults}
            benchmarkRunning={benchmarkRunning}
            benchmarkProgressLabel={benchmarkProgressLabel}
            onRunBenchmark={handleRunBenchmark}
            onClose={() => setPerfOpen(false)}
          />
        )}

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

        {framingOpen && (
          <FramingComparisonPanel
            framework={framework}
            slabControls={slabControls}
            isExplodedView={viewPreset === 'exploded'}
            onChangeFramingMode={handleChangeFramingMode}
            onUpdateSlabControls={setSlabControls}
            onOpenExplodedView={() => handleSelectViewPreset('exploded')}
            onClose={() => setFramingOpen(false)}
          />
        )}

        {modulesOpen && (
          <ModuleManagerPanel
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
        )}

        {configOpen && (
          <ConfigPanel
            config={config}
            model={model}
            field={groundField}
            onUpdateConfig={setConfig}
            onResetDefaults={handleResetDefaults}
            onLookupId={handleLookupId}
            onClose={() => setConfigOpen(false)}
          />
        )}
      </div>

      <AxisLegend viewPreset={viewPreset} />

      <ViewportToolbar
        viewPreset={viewPreset}
        framingMode={config.framework.framingMode}
        visibility={visibility}
        slabOpacity={slabControls.slabOpacity}
        explorerOpen={explorerOpen}
        framingOpen={framingOpen}
        modulesOpen={modulesOpen}
        configOpen={configOpen}
        perfOpen={perfOpen}
        onSelectViewPreset={handleSelectViewPreset}
        onFitSection={handleFitSection}
        onResetView={handleResetView}
        onChangeFramingMode={handleChangeFramingMode}
        onToggleVisibility={handleToggleVisibility}
        onChangeSlabOpacity={(opacity) =>
          setSlabControls((prev) => ({ ...prev, slabOpacity: opacity }))
        }
        onToggleExplorer={() => setExplorerOpen((prev) => !prev)}
        onToggleFraming={() => setFramingOpen((prev) => !prev)}
        onToggleModules={() => setModulesOpen((prev) => !prev)}
        onToggleConfig={() => setConfigOpen((prev) => !prev)}
        onTogglePerf={() => setPerfOpen((prev) => !prev)}
      />
    </main>
  );
}

export default App;
