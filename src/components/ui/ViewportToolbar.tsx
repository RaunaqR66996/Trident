import { useState } from 'react';
import type { FramingDisplayMode } from '../../config/buildingConfig';
import type { ViewPreset, VisibilityState } from '../../types/viewport';

interface ViewportToolbarProps {
  viewPreset: ViewPreset;
  framingMode: FramingDisplayMode;
  visibility: VisibilityState;
  slabOpacity: number;
  explorerOpen: boolean;
  framingOpen: boolean;
  modulesOpen: boolean;
  configOpen: boolean;
  perfOpen: boolean;
  onSelectViewPreset: (preset: ViewPreset) => void;
  onFitSection: () => void;
  onResetView: () => void;
  onChangeFramingMode: (mode: FramingDisplayMode) => void;
  onToggleVisibility: (key: keyof VisibilityState) => void;
  onChangeSlabOpacity: (opacity: number) => void;
  onToggleExplorer: () => void;
  onToggleFraming: () => void;
  onToggleModules: () => void;
  onToggleConfig: () => void;
  onTogglePerf: () => void;
}

const VIEW_OPTIONS: ReadonlyArray<{ id: ViewPreset; label: string; keyHint: string }> = [
  { id: 'isometric', label: 'Isometric', keyHint: '1' },
  { id: 'top', label: 'Top', keyHint: '2' },
  { id: 'front', label: 'Front', keyHint: '3' },
  { id: 'side', label: 'Side', keyHint: '4' },
  { id: 'perspective', label: 'Perspective', keyHint: '5' },
  { id: 'walkthrough', label: 'Walkthrough', keyHint: '6' },
  { id: 'exploded', label: 'Cutaway', keyHint: '7' },
];

const FRAMING_QUICK_OPTIONS: ReadonlyArray<{ id: FramingDisplayMode; label: string }> = [
  { id: 'deep_steel_girder', label: 'Steel Girder' },
  { id: 'long_span_truss', label: 'Truss' },
  { id: 'hybrid_steel_concrete', label: 'Hybrid' },
  { id: 'compare', label: 'Compare 3' },
];

const REQUIRED_LAYER_TOGGLES: ReadonlyArray<{
  key: keyof VisibilityState;
  label: string;
  dotColor: string;
}> = [
  { key: 'concreteSlabs', label: 'Slabs', dotColor: '#94a3b8' },
  { key: 'columns', label: 'Columns', dotColor: '#3f454d' },
  { key: 'primaryGirders', label: 'Primary Girders', dotColor: '#2d3b4e' },
  { key: 'secondaryBeams', label: 'Secondary Beams', dotColor: '#526071' },
  { key: 'steelDecking', label: 'Steel Deck', dotColor: '#64748b' },
  { key: 'storageBarcodes', label: 'Storage BC', dotColor: '#15803d' },
  { key: 'travelBarcodes', label: 'Travel BC', dotColor: '#312e81' },
  { key: 'primaryHighways', label: 'Primary HW', dotColor: '#2563eb' },
  { key: 'secondaryHighways', label: 'Secondary HW', dotColor: '#0ea5e9' },
  { key: 'restrictedLocations', label: 'Restricted', dotColor: '#dc2626' },
  { key: 'shaftReservations', label: 'Shafts', dotColor: '#7c3aed' },
  { key: 'dimensions', label: 'Dims', dotColor: '#0f172a' },
];

const EXTRA_LAYER_TOGGLES: ReadonlyArray<{
  key: keyof VisibilityState;
  label: string;
  dotColor: string;
}> = [
  { key: 'trusses', label: 'Trusses', dotColor: '#0f766e' },
  { key: 'structuralConnections', label: 'Connections', dotColor: '#1e293b' },
  { key: 'loadPaths', label: 'Load Paths', dotColor: '#ea580c' },
  { key: 'grid', label: 'Grid', dotColor: '#475569' },
  { key: 'moduleBoundaries', label: 'Module Borders', dotColor: '#0f766e' },
  { key: 'intersections', label: 'Intersections', dotColor: '#0284c7' },
  { key: 'automationGrid', label: 'All Nav Layers', dotColor: '#2563eb' },
];

export function ViewportToolbar({
  viewPreset,
  framingMode,
  visibility,
  slabOpacity,
  explorerOpen,
  framingOpen,
  modulesOpen,
  configOpen,
  perfOpen,
  onSelectViewPreset,
  onFitSection,
  onResetView,
  onChangeFramingMode,
  onToggleVisibility,
  onChangeSlabOpacity,
  onToggleExplorer,
  onToggleFraming,
  onToggleModules,
  onToggleConfig,
  onTogglePerf,
}: ViewportToolbarProps) {
  const [moreLayersOpen, setMoreLayersOpen] = useState(false);

  return (
    <nav className="bim-panel viewport-toolbar" aria-label="Viewport Controls">
      <div className="toolbar-row">
        <div className="toolbar-group">
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`toolbar-btn ${viewPreset === opt.id ? 'is-active' : ''}`}
              onClick={() => onSelectViewPreset(opt.id)}
              title={`${opt.label} (Key ${opt.keyHint})`}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            className="toolbar-btn"
            onClick={onFitSection}
            title="Fit active floor/section in viewport"
          >
            Fit Section
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={onResetView}
            title="Reset all floors, sections, clipping, and camera view"
          >
            Reset View
          </button>
        </div>

        <div className="toolbar-sep" />

        <div className="toolbar-group" role="group" aria-label="Framing System">
          {FRAMING_QUICK_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`toolbar-btn ${framingMode === opt.id ? 'is-active' : ''}`}
              onClick={() => onChangeFramingMode(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="toolbar-sep" />

        <div className="toolbar-group">
          <button
            type="button"
            className={`toolbar-btn ${explorerOpen ? 'is-active' : ''}`}
            onClick={onToggleExplorer}
            aria-expanded={explorerOpen}
          >
            Explorer
          </button>
          <button
            type="button"
            className={`toolbar-btn ${framingOpen ? 'is-active' : ''}`}
            onClick={onToggleFraming}
            aria-expanded={framingOpen}
          >
            Slabs / Framing
          </button>
          <button
            type="button"
            className={`toolbar-btn ${modulesOpen ? 'is-active' : ''}`}
            onClick={onToggleModules}
            aria-expanded={modulesOpen}
          >
            Modules
          </button>
          <button
            type="button"
            className={`toolbar-btn ${configOpen ? 'is-active' : ''}`}
            onClick={onToggleConfig}
            aria-expanded={configOpen}
          >
            Parameters
          </button>
          <button
            type="button"
            className={`toolbar-btn ${perfOpen ? 'is-active' : ''}`}
            onClick={onTogglePerf}
            aria-expanded={perfOpen}
          >
            Perf / GPU
          </button>
        </div>
      </div>

      <div className="toolbar-row toolbar-row-layers">
        {REQUIRED_LAYER_TOGGLES.map((item) => {
          const isOn = visibility[item.key];
          return (
            <button
              key={item.key}
              type="button"
              className={`toolbar-btn toggle-btn ${isOn ? 'is-on' : ''}`}
              onClick={() => onToggleVisibility(item.key)}
              aria-pressed={isOn}
            >
              <span
                className="dot"
                style={{ backgroundColor: isOn ? item.dotColor : '#cbd5e1' }}
              />
              {item.label}
            </button>
          );
        })}

        <label className="opacity-inline" title="Adjust Concrete Slab Transparency">
          <span>Slab {Math.round(slabOpacity * 100)}%</span>
          <input
            type="range"
            min={0.15}
            max={1}
            step={0.05}
            value={slabOpacity}
            onChange={(e) => onChangeSlabOpacity(Number(e.target.value))}
          />
        </label>

        <button
          type="button"
          className={`toolbar-btn ${moreLayersOpen ? 'is-active' : ''}`}
          onClick={() => setMoreLayersOpen((prev) => !prev)}
        >
          More {moreLayersOpen ? '▾' : '▸'}
        </button>
      </div>

      {moreLayersOpen && (
        <div className="toolbar-row toolbar-row-layers">
          {EXTRA_LAYER_TOGGLES.map((item) => {
            const isOn = visibility[item.key];
            return (
              <button
                key={item.key}
                type="button"
                className={`toolbar-btn toggle-btn ${isOn ? 'is-on' : ''}`}
                onClick={() => onToggleVisibility(item.key)}
                aria-pressed={isOn}
              >
                <span
                  className="dot"
                  style={{ backgroundColor: isOn ? item.dotColor : '#cbd5e1' }}
                />
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </nav>
  );
}
