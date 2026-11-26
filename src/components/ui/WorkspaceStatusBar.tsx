import { FRAMING_SYSTEM_META } from '../../config/buildingConfig';
import type { FacilityDeploymentData } from '../../equipment/facilityDeploymentTypes';
import type { ExplorerSelectionResult } from '../../model/explorerModel';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { RendererTelemetrySnapshot } from '../../types/rendering';
import type { ProjectionMode, ViewPreset } from '../../types/viewport';
import type { MasterZoningAnalysis } from '../../zoning/facilityZoningTypes';

interface WorkspaceStatusBarProps {
  framework: StructuralFrameworkData;
  explorerSelection: ExplorerSelectionResult;
  viewPreset: ViewPreset;
  projectionMode: ProjectionMode;
  deployment: FacilityDeploymentData;
  zoningAnalysis: MasterZoningAnalysis;
  telemetry: RendererTelemetrySnapshot;
  inspectorOpen: boolean;
  onOpenPerformanceTab: () => void;
  onOpenEngineeringTab: () => void;
}

const VIEW_LABELS: Record<ViewPreset, string> = {
  isometric: 'ISO',
  top: 'TOP',
  front: 'FRONT',
  side: 'SIDE',
  perspective: 'PERSP',
  walkthrough: 'WALK',
  exploded: 'CUTAWAY',
  equipment: 'EQUIP LIB',
};

/** Thin bottom engineering status bar displaying live model, zoning, and GPU metrics. */
export function WorkspaceStatusBar({
  framework,
  explorerSelection,
  viewPreset,
  projectionMode,
  deployment,
  zoningAnalysis,
  telemetry,
  inspectorOpen,
  onOpenPerformanceTab,
  onOpenEngineeringTab,
}: WorkspaceStatusBarProps) {
  const { metrics } = explorerSelection;
  const framingLabel =
    framework.framingMode === 'compare'
      ? '3-System'
      : FRAMING_SYSTEM_META[framework.framingMode].shortCode;

  return (
    <footer
      className="cad-statusbar"
      data-workspace-statusbar="true"
      aria-label="Live Engineering Status Bar"
    >
      <div className="cad-status-left">
        <span className="cad-status-seg" title="Active Floor and Section">
          <span className="cad-status-k">Floor</span>
          <strong className="mono">
            {metrics.floorTitle} · {metrics.selectionLabel}
          </strong>
        </span>

        <span className="cad-status-sep" aria-hidden="true" />

        <span className="cad-status-seg" title="Visible Area, Bays, and Columns">
          <span className="cad-status-k">Scope</span>
          <strong className="mono">
            {metrics.grossAreaSqFt.toLocaleString()} sq ft · {metrics.bayCount} Bays ·{' '}
            {metrics.columnCount} Cols
          </strong>
        </span>

        <span className="cad-status-sep" aria-hidden="true" />

        <span className="cad-status-seg" title="Active Navigation Nodes">
          <span className="cad-status-k">Grid</span>
          <strong className="mono">{metrics.totalNodeCount.toLocaleString()} Nodes</strong>
        </span>

        <span className="cad-status-sep" aria-hidden="true" />

        <span className="cad-status-seg" title="Active Framing Mode">
          <span className="cad-status-k">Frame</span>
          <strong className="mono">{framingLabel}</strong>
        </span>

        <span className="cad-status-sep" aria-hidden="true" />

        <button
          type="button"
          className="cad-status-btn"
          onClick={onOpenEngineeringTab}
          title="Open Engineering & Zoning tab in Inspector"
        >
          <span
            className={`cad-status-dot ${zoningAnalysis.allFloorsValid ? 'ok' : 'warn'}`}
            aria-hidden="true"
          />
          <span className="mono">
            {zoningAnalysis.totalAvailableRackPositions.toLocaleString()} zoned ·{' '}
            {deployment.summary.racksByType.total.toLocaleString()} racks
          </span>
        </button>
      </div>

      <div className="cad-status-right">
        <span className="cad-status-seg mono cad-status-hide-sm" title="Camera Mode">
          {VIEW_LABELS[viewPreset]} · {projectionMode === 'orthographic' ? 'ORTHO' : 'PERSP'}
        </span>

        <button
          type="button"
          className={`cad-status-btn ${inspectorOpen ? 'is-active' : ''}`}
          onClick={onOpenPerformanceTab}
          title="Open Performance diagnostics in Inspector"
        >
          <span
            className={`perf-dot ${telemetry.isIdle ? 'idle' : 'active'}`}
            aria-hidden="true"
          />
          <span className="mono">
            {telemetry.isIdle
              ? 'IDLE'
              : `${telemetry.fps} FPS · ${telemetry.frameTimeMs}ms`}
          </span>
          <span className="perf-tag">{telemetry.activeLodTier.toUpperCase()}</span>
        </button>

        <span className="cad-status-hint mono cad-status-hide-md">
          1-7 Views · F Fullscreen · Esc
        </span>
      </div>
    </footer>
  );
}
