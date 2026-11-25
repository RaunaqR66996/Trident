import { MODULE_OPERATION_META } from '../../config/buildingConfig';
import type { AutomationModuleData, NavigationNode } from '../../model/automationField';

interface NodeInspectorProps {
  node: NavigationNode;
  moduleData: AutomationModuleData | undefined;
  onSelectNode: (nodeId: string) => void;
  onFocusNode: (nodeId: string) => void;
  onClose: () => void;
}

const CLASSIFICATION_LABELS: Record<NavigationNode['classification'], string> = {
  ST: 'Storage Node',
  TR: 'Travel Corridor',
  HW: 'Primary Highway',
  BF: 'Buffer Node',
  RS: 'Restricted Zone',
};

export function NodeInspector({
  node,
  moduleData,
  onSelectNode,
  onFocusNode,
  onClose,
}: NodeInspectorProps) {
  const opMeta = moduleData ? MODULE_OPERATION_META[moduleData.operationType] : null;

  return (
    <aside className="bim-panel column-inspector" aria-label="Navigation Node Inspector">
      <div className="panel-header">
        <div>
          <span className="eyebrow">NAVIGATION NODE INSPECTOR</span>
          <div className="inspector-id-row">
            <h2 className="inspector-id node-id-text">{node.id}</h2>
          </div>
          <div className="node-badge-row">
            <span className={`node-cls-pill cls-${node.classification.toLowerCase()}`}>
              {CLASSIFICATION_LABELS[node.classification]} ({node.classification})
            </span>
            {node.isIntersection && <span className="node-flag-pill">Intersection</span>}
            {node.isTurningLocation && <span className="node-flag-pill">Turning</span>}
            {node.isMaintenanceAccess && <span className="node-flag-pill">Maintenance</span>}
          </div>
        </div>
        <div className="inspector-actions">
          <button
            type="button"
            className="mini-btn"
            onClick={() => onFocusNode(node.id)}
            title="Center viewport on this navigation node"
          >
            Focus
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={onClose}
            title="Clear selection (Esc)"
          >
            Close
          </button>
        </div>
      </div>

      <dl className="inspector-grid">
        <div className="inspector-row">
          <dt>Floor / Module ID</dt>
          <dd className="mono">
            {node.floorId} / {node.moduleId}
            {opMeta ? ` (${opMeta.shortCode})` : ''}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>World Coordinates (X, Z)</dt>
          <dd className="mono">
            {node.worldX.toFixed(2)} ft, {node.worldZ.toFixed(2)} ft
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Plan / Local Cell</dt>
          <dd className="mono">
            ({node.planXFt.toFixed(1)}, {node.planYFt.toFixed(1)} ft) · C{node.localCol + 1}:R
            {node.localRow + 1}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Subtype / Barcode</dt>
          <dd className="mono">
            {node.subType} · {node.barcodeType}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Allowed Directions</dt>
          <dd className="mono">
            {node.allowedDirections.length > 0 ? node.allowedDirections.join(', ') : 'NONE'}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Obstruction Status</dt>
          <dd className="mono">{node.obstructed ? 'OBSTRUCTED' : 'CLEAR'}</dd>
        </div>
        <div className="inspector-row">
          <dt>Rack Eligibility</dt>
          <dd className="mono">{node.rackEligible ? 'ELIGIBLE' : 'NO'}</dd>
        </div>
        <div className="inspector-row">
          <dt>Traffic Policy</dt>
          <dd className="mono">{node.trafficFlowPolicy}</dd>
        </div>
        <div className="inspector-row">
          <dt>Physical Lane Width</dt>
          <dd className="mono">
            {node.laneWidthFt > 0 ? `${node.laneWidthFt.toFixed(2)} ft` : 'N/A (Dock/RS)'}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Reservation Zone</dt>
          <dd className="mono">{node.reservationZoneId ?? 'None'}</dd>
        </div>
        <div className="inspector-row">
          <dt>Collision Group</dt>
          <dd className="mono">{node.collisionGroupId}</dd>
        </div>
        <div className="inspector-row">
          <dt>Shared Seam Lane</dt>
          <dd className="mono">{node.isSharedBoundaryLane ? 'YES (Shared)' : 'NO'}</dd>
        </div>
      </dl>

      <div className="neighbor-section">
        <span className="field-label">
          Connected Neighbors ({node.neighbors.length})
        </span>
        {node.neighbors.length === 0 ? (
          <p className="inspector-note">
            No navigable edges (isolated inside restricted exclusion zone).
          </p>
        ) : (
          <div className="neighbor-chips">
            {node.neighbors.map((nbId) => (
              <button
                key={nbId}
                type="button"
                className="neighbor-chip mono"
                onClick={() => onSelectNode(nbId)}
              >
                {nbId}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
