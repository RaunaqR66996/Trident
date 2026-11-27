import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type {
  DeploymentScope,
  FacilityDeploymentData,
  FloorDeploymentParams,
} from '../../equipment/facilityDeploymentTypes';
import type { StructuralValidationRegister } from '../../model/structuralValidationRegister';
import type {
  BenchmarkScenarioResult,
  GraphicsSettings,
  RendererTelemetrySnapshot,
} from '../../types/rendering';
import type {
  MasterFacilityAssumptionsConfig,
  MasterFacilityData,
} from '../../facility/masterFacilityTypes';
import type {
  InboundOperationsConfig,
  InboundOperationsData,
} from '../../inbound/inboundOperationsTypes';
import type {
  ReserveStorageConfig,
  ReserveStorageModel,
} from '../../reserve/reserveStorageTypes';
import type {
  OutboundOperationsConfig,
  OutboundOperationsData,
} from '../../outbound/outboundOperationsTypes';
import type {
  VerticalTransportConfig,
  VerticalTransportModel,
} from '../../vertical/verticalTransportTypes';
import type { FloorLevelId } from '../../types/viewport';
import type { MasterZoningAnalysis } from '../../zoning/facilityZoningTypes';
import { EngineeringInspectorTab } from './EngineeringInspectorTab';
import { EquipmentManagerPanel } from './EquipmentManagerPanel';
import { PerformanceMonitorPanel } from './PerformanceMonitorPanel';
import {
  clampSidebarWidth,
  RIGHT_SIDEBAR_DEFAULT_WIDTH,
  RIGHT_SIDEBAR_MAX_WIDTH,
  RIGHT_SIDEBAR_MIN_WIDTH,
} from './SidebarPrimitives';

export type RightSidebarTabId = 'equipment' | 'performance' | 'engineering';

interface RightInspectorSidebarProps {
  open: boolean;
  collapsed: boolean;
  pinned?: boolean;
  activeTab: RightSidebarTabId;
  widthPx: number;
  onChangeTab: (tab: RightSidebarTabId) => void;
  onChangeWidthPx: (width: number) => void;
  onToggleCollapsed: () => void;
  onTogglePin?: () => void;
  onClose: () => void;
  deployment: FacilityDeploymentData;
  structuralRegister: StructuralValidationRegister;
  zoningAnalysis?: MasterZoningAnalysis;
  masterFacility?: MasterFacilityData;
  onUpdateMasterAssumptions?: (patch: Partial<MasterFacilityAssumptionsConfig>) => void;
  onResetMasterAssumptions?: () => void;
  inboundOperations?: InboundOperationsData;
  onUpdateInboundConfig?: (patch: Partial<InboundOperationsConfig>) => void;
  onResetInboundConfig?: () => void;
  reserveStorage?: ReserveStorageModel;
  onUpdateReserveConfig?: (patch: Partial<ReserveStorageConfig>) => void;
  onResetReserveConfig?: () => void;
  outboundOperations?: OutboundOperationsData;
  onUpdateOutboundConfig?: (patch: Partial<OutboundOperationsConfig>) => void;
  onResetOutboundConfig?: () => void;
  verticalTransport?: VerticalTransportModel;
  onUpdateVerticalConfig?: (patch: Partial<VerticalTransportConfig>) => void;
  onResetVerticalConfig?: () => void;
  onOpenLayoutEditor?: () => void;
  onChangeScope: (scope: DeploymentScope) => void;
  onToggleLoadedRacks: () => void;
  onUpdateFloorParams: (floorId: FloorLevelId, patch: Partial<FloorDeploymentParams>) => void;
  onResetDeployment: () => void;
  onFocusPilotBay: (floorId: FloorLevelId, moduleId: string) => void;
  telemetry: RendererTelemetrySnapshot;
  graphics: GraphicsSettings;
  onChangeGraphics: (next: GraphicsSettings) => void;
  benchmarkResults: readonly BenchmarkScenarioResult[];
  benchmarkRunning: boolean;
  benchmarkProgressLabel: string | null;
  onRunBenchmark: () => void;
}

const SIDEBAR_TABS: ReadonlyArray<{ id: RightSidebarTabId; label: string }> = [
  { id: 'equipment', label: 'Equipment' },
  { id: 'performance', label: 'Performance' },
  { id: 'engineering', label: 'Engineering' },
];

export function RightInspectorSidebar({
  open,
  collapsed,
  pinned = true,
  activeTab,
  widthPx,
  onChangeTab,
  onChangeWidthPx,
  onToggleCollapsed,
  onTogglePin,
  onClose,
  deployment,
  structuralRegister,
  zoningAnalysis,
  masterFacility,
  onUpdateMasterAssumptions,
  onResetMasterAssumptions,
  inboundOperations,
  onUpdateInboundConfig,
  onResetInboundConfig,
  reserveStorage,
  onUpdateReserveConfig,
  onResetReserveConfig,
  outboundOperations,
  onUpdateOutboundConfig,
  onResetOutboundConfig,
  verticalTransport,
  onUpdateVerticalConfig,
  onResetVerticalConfig,
  onOpenLayoutEditor,
  onChangeScope,
  onToggleLoadedRacks,
  onUpdateFloorParams,
  onResetDeployment,
  onFocusPilotBay,
  telemetry,
  graphics,
  onChangeGraphics,
  benchmarkResults,
  benchmarkRunning,
  benchmarkProgressLabel,
  onRunBenchmark,
}: RightInspectorSidebarProps) {
  const dockRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || collapsed || pinned) return;

    const handlePointerDown = (ev: PointerEvent) => {
      const targetEl = ev.target as HTMLElement | null;
      if (!targetEl) return;
      if (dockRef.current?.contains(targetEl)) return;
      if (
        targetEl.closest('[data-workspace-bar="true"]') ||
        targetEl.closest('[data-workspace-statusbar="true"]') ||
        targetEl.closest('.layout-editor-backdrop')
      ) {
        return;
      }
      onClose();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open, collapsed, pinned, onClose]);

  if (!open) {
    return null;
  }

  const safeWidth = clampSidebarWidth(widthPx);

  if (collapsed) {
    return (
      <div className="bim-panel perf-pill-bar" aria-label="Right Inspector Summary">
        <span className={`perf-dot ${telemetry.isIdle ? 'idle' : 'active'}`} />
        <span className="mono">
          {telemetry.isIdle
            ? 'IDLE (Demand)'
            : `${telemetry.fps} FPS · ${telemetry.frameTimeMs} ms`}
        </span>
        <span className="mono">
          {deployment.summary.racksByType.total.toLocaleString()} racks
        </span>
        <span className="perf-tag">{telemetry.activeLodTier.toUpperCase()}</span>
        <button type="button" className="mini-btn" onClick={onToggleCollapsed}>
          Expand
        </button>
      </div>
    );
  }

  const handleResizePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = safeWidth;

    const handleMove = (ev: PointerEvent) => {
      const deltaX = startX - ev.clientX;
      onChangeWidthPx(clampSidebarWidth(startWidth + deltaX));
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <aside
      ref={dockRef}
      className="bim-panel right-inspector-dock"
      style={{ width: `${safeWidth}px` }}
      aria-label="Unified Right Inspector"
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize right inspector sidebar"
        aria-valuemin={RIGHT_SIDEBAR_MIN_WIDTH}
        aria-valuemax={RIGHT_SIDEBAR_MAX_WIDTH}
        aria-valuenow={safeWidth}
        tabIndex={0}
        className="right-inspector-resizer"
        title="Drag to resize sidebar (double-click to reset)"
        onPointerDown={handleResizePointerDown}
        onDoubleClick={() => onChangeWidthPx(RIGHT_SIDEBAR_DEFAULT_WIDTH)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onChangeWidthPx(clampSidebarWidth(safeWidth + 20));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onChangeWidthPx(clampSidebarWidth(safeWidth - 20));
          }
        }}
      >
        <span className="resizer-grip" aria-hidden="true" />
      </div>

      <div className="right-inspector-top">
        <div className="right-inspector-header">
          <div className="right-inspector-title-block">
            <span className="eyebrow">PHASE 02 · WORKSPACE INSPECTOR</span>
            <h2 className="drawer-title">Trident Docked Inspector</h2>
          </div>
          <div className="right-inspector-actions">
            <span className="rs-width-pill mono" title="Current sidebar width">
              {safeWidth}px
            </span>
            {onTogglePin && (
              <button
                type="button"
                className={`mini-btn cad-pin-btn ${pinned ? 'primary' : ''}`}
                aria-pressed={pinned}
                title={pinned ? 'Unpin inspector (click outside to auto-hide)' : 'Pin inspector open'}
                onClick={onTogglePin}
              >
                {pinned ? 'Pinned' : 'Pin'}
              </button>
            )}
            <button type="button" className="mini-btn" onClick={onToggleCollapsed}>
              Collapse
            </button>
            <button type="button" className="mini-btn" onClick={onClose}>
              Hide
            </button>
          </div>
        </div>

        <div className="right-inspector-tabs" role="tablist" aria-label="Inspector Tabs">
          {SIDEBAR_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`rs-tab-btn ${isActive ? 'is-active' : ''}`}
                onClick={() => onChangeTab(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="right-inspector-scroll" role="tabpanel" aria-label={`${activeTab} tab content`}>
        {activeTab === 'equipment' ? (
          <EquipmentManagerPanel
            embedded={true}
            deployment={deployment}
            onChangeScope={onChangeScope}
            onToggleLoadedRacks={onToggleLoadedRacks}
            onUpdateFloorParams={onUpdateFloorParams}
            onResetDeployment={onResetDeployment}
            onFocusPilotBay={onFocusPilotBay}
          />
        ) : activeTab === 'performance' ? (
          <PerformanceMonitorPanel
            embedded={true}
            telemetry={telemetry}
            graphics={graphics}
            onChangeGraphics={onChangeGraphics}
            benchmarkResults={benchmarkResults}
            benchmarkRunning={benchmarkRunning}
            benchmarkProgressLabel={benchmarkProgressLabel}
            onRunBenchmark={onRunBenchmark}
          />
        ) : (
          <EngineeringInspectorTab
            deployment={deployment}
            structuralRegister={structuralRegister}
            zoningAnalysis={zoningAnalysis}
            masterFacility={masterFacility}
            onUpdateMasterAssumptions={onUpdateMasterAssumptions}
            onResetMasterAssumptions={onResetMasterAssumptions}
            inboundOperations={inboundOperations}
            onUpdateInboundConfig={onUpdateInboundConfig}
            onResetInboundConfig={onResetInboundConfig}
            reserveStorage={reserveStorage}
            onUpdateReserveConfig={onUpdateReserveConfig}
            onResetReserveConfig={onResetReserveConfig}
            outboundOperations={outboundOperations}
            onUpdateOutboundConfig={onUpdateOutboundConfig}
            onResetOutboundConfig={onResetOutboundConfig}
            verticalTransport={verticalTransport}
            onUpdateVerticalConfig={onUpdateVerticalConfig}
            onResetVerticalConfig={onResetVerticalConfig}
            onOpenLayoutEditor={onOpenLayoutEditor}
          />
        )}
      </div>
    </aside>
  );
}
