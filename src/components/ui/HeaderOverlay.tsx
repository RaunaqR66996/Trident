import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { StructuralModelData } from '../../model/structuralModel';

interface HeaderOverlayProps {
  model: StructuralModelData;
  framework: StructuralFrameworkData;
}

/**
 * Compact inline project identity bar for the top CAD workspace bar.
 * Live telemetry and explorer metrics now reside in WorkspaceStatusBar.
 */
export function HeaderOverlay({ model, framework }: HeaderOverlayProps) {
  const { metadata } = model.config;
  const clearanceOk = framework.validation.envelopeClearanceSatisfied;

  return (
    <div className="cad-project-bar" aria-label="Project Summary">
      <span className="cad-project-mark mono" aria-hidden="true">
        T
      </span>
      <div className="cad-project-text">
        <span className="cad-project-name">{metadata.projectName}</span>
        <span className="cad-project-sub">
          {metadata.clientName} · {metadata.stage}
        </span>
      </div>
      <span
        className={`status-badge cad-project-status ${clearanceOk ? '' : 'is-warn'}`}
        title="Envelope vertical clearance margin beneath elevated girders"
      >
        {clearanceOk
          ? `CLR +${framework.validation.clearanceMarginFt.toFixed(1)} ft`
          : `CLASH ${framework.validation.clearanceMarginFt.toFixed(1)} ft`}
      </span>
    </div>
  );
}

export { HeaderOverlay as CompactProjectBar };
