import type { ViewPreset } from '../../types/viewport';

interface AxisLegendProps {
  viewPreset: ViewPreset;
}

export function AxisLegend({ viewPreset }: AxisLegendProps) {
  return (
    <div className="bim-panel axis-legend">
      <div className="legend-row">
        <span className="swatch swatch-pg" />
        <span>Primary</span>
        <span className="swatch swatch-sb" />
        <span>Secondary</span>
        <span className="swatch swatch-sh" />
        <span>Shaft</span>
        <span className="swatch swatch-hw" />
        <span>Highway</span>
        <span className="swatch swatch-rs" />
        <span>Restricted</span>
      </div>
      <div className="hint-row">
        {viewPreset === 'walkthrough'
          ? 'Walkthrough: WASD/Arrows Move · Drag Look · Q/E Height · Shift Sprint · Esc Exit'
          : 'Click column/girder/node · Keys 1–7 Views · Esc Clear'}
      </div>
    </div>
  );
}
