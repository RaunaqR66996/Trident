import { FRAMING_SYSTEM_META } from '../../config/buildingConfig';
import type { StructuralMemberData } from '../../model/structuralFramework';
import { formatFeetInches } from '../../model/structuralModel';

interface StructuralInspectorProps {
  member: StructuralMemberData;
  onSelectMember: (memberId: string) => void;
  onSelectColumn: (columnId: string) => void;
  onFocusMember: (memberId: string) => void;
  onClose: () => void;
}

const KIND_LABELS: Record<StructuralMemberData['kind'], string> = {
  primary_girder: 'Primary Girder',
  truss: 'Long-Span Truss',
  secondary_beam: 'Secondary Beam',
  connection: 'Structural Connection',
};

export function StructuralInspector({
  member,
  onSelectMember,
  onSelectColumn,
  onFocusMember,
  onClose,
}: StructuralInspectorProps) {
  const sysMeta = FRAMING_SYSTEM_META[member.framingSystem];

  return (
    <aside className="bim-panel column-inspector" aria-label="Structural Component Inspector">
      <div className="panel-header">
        <div>
          <span className="eyebrow">STRUCTURAL COMPONENT INSPECTOR</span>
          <div className="inspector-id-row">
            <h2 className="inspector-id node-id-text">{member.id}</h2>
          </div>
          <div className="node-badge-row">
            <span
              className="node-cls-pill"
              style={{
                backgroundColor: '#e0f2fe',
                color: '#0369a1',
              }}
            >
              {member.isShaftHeader ? 'Shaft Header Beam' : KIND_LABELS[member.kind]}
            </span>
            <span className="node-flag-pill">{sysMeta.shortCode}</span>
            {member.moduleId && <span className="node-flag-pill">{member.moduleId}</span>}
          </div>
        </div>
        <div className="inspector-actions">
          <button
            type="button"
            className="mini-btn"
            onClick={() => onFocusMember(member.id)}
            title="Center viewport on this structural component"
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
          <dt>Framing System</dt>
          <dd>{sysMeta.label}</dd>
        </div>
        <div className="inspector-row">
          <dt>Floor / Orientation</dt>
          <dd className="mono">
            {member.floorId} / {member.orientation}
          </dd>
        </div>
        {member.kind !== 'connection' && (
          <div className="inspector-row">
            <dt>Clear / C-to-C Span</dt>
            <dd className="mono">
              {member.clearSpanFt.toFixed(2)} ft / {member.centerToCenterSpanFt.toFixed(2)} ft
            </dd>
          </div>
        )}
        <div className="inspector-row">
          <dt>Section (D × W)</dt>
          <dd className="mono">
            {member.depthFt.toFixed(2)} × {member.widthFt.toFixed(2)} ft (
            {formatFeetInches(member.depthFt)} × {formatFeetInches(member.widthFt)})
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Top / Soffit Elevation</dt>
          <dd className="mono">
            {formatFeetInches(member.topElevationFt, true)} /{' '}
            {formatFeetInches(member.bottomElevationFt, true)}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Clear Height Below</dt>
          <dd className="mono">{member.clearHeightBelowFt.toFixed(2)} ft</dd>
        </div>
        <div className="inspector-row">
          <dt>Profile</dt>
          <dd className="mono">{member.profileLabel}</dd>
        </div>
      </dl>

      <p className="inspector-note">
        <strong>Material:</strong> {member.materialLabel}. Conceptual placeholder only — not
        certified for structural load-bearing design.
      </p>

      {member.connectedColumnIds.length > 0 && (
        <div className="neighbor-section">
          <span className="field-label">
            Connected Columns ({member.connectedColumnIds.length})
          </span>
          <div className="neighbor-chips">
            {member.connectedColumnIds.map((cid) => (
              <button
                key={cid}
                type="button"
                className="neighbor-chip mono"
                onClick={() => onSelectColumn(cid)}
              >
                Col {cid}
              </button>
            ))}
          </div>
        </div>
      )}

      {member.connectedMemberIds.length > 0 && (
        <div className="neighbor-section">
          <span className="field-label">
            Connected Structural Members ({member.connectedMemberIds.length})
          </span>
          <div className="neighbor-chips">
            {member.connectedMemberIds.slice(0, 12).map((mid) => (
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
