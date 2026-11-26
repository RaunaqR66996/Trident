import {
  MODULE_OPERATION_META,
  type ModuleOperationType,
  type NavigationLayoutMode,
} from '../../config/buildingConfig';
import type {
  AutomationFieldData,
  NavigationOptimizationComparison,
} from '../../model/automationField';

interface ModuleManagerPanelProps {
  field: AutomationFieldData;
  layoutMode: NavigationLayoutMode;
  comparison: NavigationOptimizationComparison;
  selectedModuleId: string;
  embedded?: boolean;
  onChangeLayoutMode: (mode: NavigationLayoutMode) => void;
  onSelectModule: (moduleId: string) => void;
  onAssignModuleOperation: (moduleId: string, operation: ModuleOperationType) => void;
  onFocusModule: (moduleId: string) => void;
  onResetAllModules: () => void;
  onClose: () => void;
}

const OPERATION_LIST = Object.values(MODULE_OPERATION_META);

export function ModuleManagerPanel({
  field,
  layoutMode,
  comparison,
  selectedModuleId,
  embedded = false,
  onChangeLayoutMode,
  onSelectModule,
  onAssignModuleOperation,
  onFocusModule,
  onResetAllModules,
  onClose,
}: ModuleManagerPanelProps) {
  const activeMod = field.moduleById.get(selectedModuleId) ?? field.modules[0];
  const { validation } = field;
  const { beforeTotal, afterTotal, delta } = comparison;

  const inner = (
    <>
      <div className="config-section">
        <div className="mode-pill-grid">
          <button
            type="button"
            className={`tool-btn ${layoutMode === 'single_lane_optimized' ? 'is-active' : ''}`}
            onClick={() => onChangeLayoutMode('single_lane_optimized')}
          >
            Single-Lane (Opt)
          </button>
          <button
            type="button"
            className={`tool-btn ${layoutMode === 'legacy_dual_lane' ? 'is-active' : ''}`}
            onClick={() => onChangeLayoutMode('legacy_dual_lane')}
          >
            Legacy (Dual-Lane)
          </button>
        </div>
      </div>

      <div className="validation-grid">
        <div className={`val-pill ${validation.zeroDuplicateParallelLanes ? 'ok' : 'warn'}`}>
          Dup Lanes: {validation.duplicateParallelLaneBlocks}
        </div>
        <div className={`val-pill ${validation.singleNodeIntersections ? 'ok' : 'warn'}`}>
          Intersections: {validation.singleNodeIntersections ? '1-NODE' : 'MULTI'}
        </div>
        <div className={`val-pill ${validation.crossModuleHighwayContinuity ? 'ok' : 'warn'}`}>
          HW Seams: {validation.boundarySeamsConnected}/{validation.boundarySeamsChecked}
        </div>
        <div className={`val-pill ${validation.allRackPositionsAccessibleGlobal ? 'ok' : 'warn'}`}>
          Rack Access: {validation.allRackPositionsAccessibleGlobal ? '100%' : 'CHECK'}
        </div>
        <div className={`val-pill ${validation.zeroPillarZoneViolations ? 'ok' : 'warn'}`}>
          Pillar Zones: {validation.zeroPillarZoneViolations ? '0 VIOLATIONS' : 'VIOLATION'}
        </div>
        <div className={`val-pill ${validation.alternateRoutesPreserved ? 'ok' : 'warn'}`}>
          Alt Routes: {validation.alternateRoutesPreserved ? 'CYCLIC OK' : 'CHECK'}
        </div>
      </div>

      <div className="config-section">
        <h3 className="section-heading">Before vs After Optimization (L00–L02)</h3>
        <table className="opt-table mono">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Before</th>
              <th>After</th>
              <th>Delta</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Storage Barcodes</td>
              <td>{beforeTotal.storageBarcodes.toLocaleString()}</td>
              <td>{afterTotal.storageBarcodes.toLocaleString()}</td>
              <td className="opt-delta-pos">
                +{delta.storageBarcodesDelta.toLocaleString()} (+{delta.storageBarcodesPct}%)
              </td>
            </tr>
            <tr>
              <td>Travel Barcodes</td>
              <td>{beforeTotal.travelBarcodes.toLocaleString()}</td>
              <td>{afterTotal.travelBarcodes.toLocaleString()}</td>
              <td className="opt-delta-neg">
                {delta.travelBarcodesDelta.toLocaleString()} ({delta.travelBarcodesPct}%)
              </td>
            </tr>
            <tr>
              <td>Highway Nodes</td>
              <td>{beforeTotal.highwayNodes.toLocaleString()}</td>
              <td>{afterTotal.highwayNodes.toLocaleString()}</td>
              <td className="opt-delta-neg">
                {delta.highwayNodesDelta.toLocaleString()} ({delta.highwayNodesPct}%)
              </td>
            </tr>
            <tr>
              <td>Dup Lane Blocks</td>
              <td>{beforeTotal.duplicateParallelLaneBlocks.toLocaleString()}</td>
              <td>{afterTotal.duplicateParallelLaneBlocks.toLocaleString()}</td>
              <td className="opt-delta-pos">-{delta.eliminatedDuplicateBlocks.toLocaleString()}</td>
            </tr>
            <tr>
              <td>Storage Area</td>
              <td>{Math.round(beforeTotal.storageAreaSqFt).toLocaleString()}</td>
              <td>{Math.round(afterTotal.storageAreaSqFt).toLocaleString()}</td>
              <td className="opt-delta-pos">
                +{Math.round(delta.recoveredStorageAreaSqFt).toLocaleString()} ft²
              </td>
            </tr>
            <tr>
              <td>Utilization %</td>
              <td>{beforeTotal.storageUtilizationPct}%</td>
              <td>{afterTotal.storageUtilizationPct}%</td>
              <td className="opt-delta-pos">+{delta.utilizationGainPctPoints}%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="config-section">
        <h3 className="section-heading">
          Bay Matrix ({field.bayCols} × {field.bayRows})
        </h3>
        <div
          className="module-matrix"
          style={{ gridTemplateColumns: `repeat(${field.bayCols}, minmax(0, 1fr))` }}
        >
          {field.modules.map((mod) => {
            const meta = MODULE_OPERATION_META[mod.operationType];
            const isSelected = mod.moduleId === activeMod?.moduleId;
            return (
              <button
                key={mod.moduleId}
                type="button"
                className={`matrix-cell ${isSelected ? 'is-selected' : ''}`}
                style={{
                  borderColor: meta.accentColor,
                  backgroundColor: meta.tintColor,
                }}
                onClick={() => onSelectModule(mod.moduleId)}
                title={`${mod.moduleId} (${mod.gridBoundsLabel}) — ${meta.label}`}
              >
                <span className="matrix-id">{mod.moduleId}</span>
                <span className="matrix-code" style={{ color: meta.accentColor }}>
                  {meta.shortCode}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeMod && (
        <div className="config-section">
          <div className="module-detail-head">
            <div>
              <h3 className="section-heading" style={{ marginBottom: 2 }}>
                {activeMod.moduleId} · Grid {activeMod.gridBoundsLabel}
              </h3>
              <span className="disclaimer-note">
                {activeMod.spanXFt} × {activeMod.spanZFt} ft · {activeMod.cols} ×{' '}
                {activeMod.rows} cells ({activeMod.counts.total} nodes)
              </span>
            </div>
            <button
              type="button"
              className="mini-btn"
              onClick={() => onFocusModule(activeMod.moduleId)}
            >
              Focus
            </button>
          </div>

          <div className="node-count-strip mono">
            <span>ST:{activeMod.counts.ST}</span>
            <span>TR:{activeMod.counts.TR}</span>
            <span>HW:{activeMod.counts.HW}</span>
            <span>BF:{activeMod.counts.BF}</span>
            <span>RS:{activeMod.counts.RS}</span>
          </div>

          <label className="field-label" htmlFor="module-role-select" style={{ marginTop: 8 }}>
            Assign Operational Role
          </label>
          <select
            id="module-role-select"
            className="text-input"
            value={activeMod.operationType}
            onChange={(e) =>
              onAssignModuleOperation(
                activeMod.moduleId,
                e.target.value as ModuleOperationType,
              )
            }
          >
            {OPERATION_LIST.map((op) => (
              <option key={op.id} value={op.id}>
                {op.label} ({op.shortCode})
              </option>
            ))}
          </select>
          <p className="disclaimer-note" style={{ marginTop: 5, marginBottom: 0 }}>
            {MODULE_OPERATION_META[activeMod.operationType].description}
          </p>
        </div>
      )}

      <div className="drawer-footer">
        <button type="button" className="mini-btn" onClick={onResetAllModules}>
          Reset All Bays to Storage
        </button>
      </div>
    </>
  );

  if (embedded) {
    return <div className="rs-tab-pane">{inner}</div>;
  }

  return (
    <aside className="bim-panel config-drawer" aria-label="Module Field Assignment">
      <div className="panel-header">
        <div>
          <span className="eyebrow">MODULAR AUTOMATION FIELD · STAGE 02.4</span>
          <h2 className="drawer-title">
            {field.modules.length}-Bay Single-Lane Assignment
          </h2>
        </div>
        <button type="button" className="mini-btn" onClick={onClose}>
          Hide
        </button>
      </div>
      {inner}
    </aside>
  );
}
