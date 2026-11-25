import { formatFeetInches, type ColumnInstanceData } from '../../model/structuralModel';

interface ColumnInspectorProps {
  column: ColumnInstanceData;
  materialLabel: string;
  connectedMemberIds: readonly string[];
  onSelectMember: (memberId: string) => void;
  onFocusColumn: (columnId: string) => void;
  onClose: () => void;
}

export function ColumnInspector({
  column,
  materialLabel,
  connectedMemberIds,
  onSelectMember,
  onFocusColumn,
  onClose,
}: ColumnInspectorProps) {
  return (
    <aside className="bim-panel column-inspector" aria-label="Column Inspector">
      <div className="panel-header">
        <div>
          <span className="eyebrow">COLUMN INSPECTOR</span>
          <div className="inspector-id-row">
            <h2 className="inspector-id">{column.id}</h2>
            <span className={`role-pill role-${column.role.toLowerCase()}`}>{column.role}</span>
          </div>
        </div>
        <div className="inspector-actions">
          <button
            type="button"
            className="mini-btn"
            onClick={() => onFocusColumn(column.id)}
            title="Center viewport on this column"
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
          <dt>Grid Intersection</dt>
          <dd className="mono">{column.gridIntersection}</dd>
        </div>
        <div className="inspector-row">
          <dt>Sequence Index</dt>
          <dd className="mono">#{column.sequenceIndex}</dd>
        </div>
        <div className="inspector-row">
          <dt>Plan Coordinates (X, Y)</dt>
          <dd className="mono">
            {column.planXFt.toFixed(2)} ft, {column.planYFt.toFixed(2)} ft
          </dd>
        </div>
        <div className="inspector-row">
          <dt>World Coordinates (X, Z)</dt>
          <dd className="mono">
            {column.worldX.toFixed(2)} ft, {column.worldZ.toFixed(2)} ft
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Dimensions (W × D × H)</dt>
          <dd className="mono">
            {column.widthXFt.toFixed(2)} × {column.depthYFt.toFixed(2)} ×{' '}
            {column.heightFt.toFixed(2)} ft
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Architectural Size</dt>
          <dd className="mono">
            {formatFeetInches(column.widthXFt)} × {formatFeetInches(column.depthYFt)} ×{' '}
            {formatFeetInches(column.heightFt)}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Base / Top Elevation</dt>
          <dd className="mono">
            {formatFeetInches(column.baseElevationFt, true)} /{' '}
            {formatFeetInches(column.topElevationFt, true)}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Tributary Footprint</dt>
          <dd className="mono">{column.tributaryAreaSqFt.toLocaleString()} sq ft</dd>
        </div>
      </dl>

      <p className="inspector-note">{materialLabel}</p>

      {connectedMemberIds.length > 0 && (
        <div className="neighbor-section">
          <span className="field-label">
            Connected L01 Framing ({connectedMemberIds.length})
          </span>
          <div className="neighbor-chips">
            {connectedMemberIds.map((mid) => (
              <button
                key={mid}
                type="button"
                className="neighbor-chip mono"
                onClick={() => onSelectMember(mid)}
              >
                {mid}
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
