import { FRAMING_SYSTEM_META } from '../../config/buildingConfig';
import type { ExplorerSelectionResult } from '../../model/explorerModel';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';

interface HeaderOverlayProps {
  model: StructuralModelData;
  framework: StructuralFrameworkData;
  explorerSelection: ExplorerSelectionResult;
}

export function HeaderOverlay({
  model,
  framework,
  explorerSelection,
}: HeaderOverlayProps) {
  const { metadata } = model.config;
  const { metrics } = explorerSelection;

  const framingLabel =
    framework.framingMode === 'compare'
      ? '3-System Comparison'
      : FRAMING_SYSTEM_META[framework.framingMode].label;

  return (
    <header className="bim-panel header-overlay">
      <div className="header-top">
        <div className="brand-block">
          <span className="eyebrow">
            {metadata.projectName} · {metadata.clientName}
          </span>
          <h1 className="title-line">
            {metadata.phase} <span className="divider">/</span> STAGE 02.3 — FLOOR &amp; SECTION
            EXPLORER
          </h1>
        </div>
        <span
          className={`status-badge ${
            framework.validation.envelopeClearanceSatisfied ? '' : 'is-warn'
          }`}
        >
          {framework.validation.envelopeClearanceSatisfied
            ? `CLEARANCE +${framework.validation.clearanceMarginFt.toFixed(1)} ft`
            : `ENVELOPE CLASH ${framework.validation.clearanceMarginFt.toFixed(1)} ft`}
        </span>
      </div>

      <div className="spec-strip">
        <div className="spec-cell">
          <span className="spec-label">Active Floor / Section</span>
          <span className="spec-value">
            {metrics.floorTitle} · {metrics.selectionLabel}
          </span>
        </div>
        <div className="spec-cell">
          <span className="spec-label">Visible Area / Bays / Cols</span>
          <span className="spec-value">
            {metrics.grossAreaSqFt.toLocaleString()} sq ft · {metrics.bayCount} Bays ·{' '}
            {metrics.columnCount} Cols
          </span>
        </div>
        <div className="spec-cell">
          <span className="spec-label">Active Nodes</span>
          <span className="spec-value">{metrics.totalNodeCount.toLocaleString()} Nodes</span>
        </div>
        <div className="spec-cell">
          <span className="spec-label">Framing</span>
          <span className="spec-value">{framingLabel}</span>
        </div>
      </div>
    </header>
  );
}
