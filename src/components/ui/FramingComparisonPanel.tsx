import type { FramingDisplayMode } from '../../config/buildingConfig';
import type { StructuralFrameworkData } from '../../model/structuralFramework';
import type { FloorLevelId, SlabControlState } from '../../types/viewport';

interface FramingComparisonPanelProps {
  framework: StructuralFrameworkData;
  slabControls: SlabControlState;
  isExplodedView: boolean;
  embedded?: boolean;
  onChangeFramingMode: (mode: FramingDisplayMode) => void;
  onUpdateSlabControls: (updater: (prev: SlabControlState) => SlabControlState) => void;
  onOpenExplodedView: () => void;
  onClose: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{ id: FramingDisplayMode; label: string }> = [
  { id: 'deep_steel_girder', label: 'Deep Steel' },
  { id: 'long_span_truss', label: 'Steel Truss' },
  { id: 'hybrid_steel_concrete', label: 'Hybrid' },
  { id: 'compare', label: 'Compare All 3' },
];

const BARCODE_FLOOR_OPTIONS: ReadonlyArray<{ id: 'all' | FloorLevelId; label: string }> = [
  { id: 'all', label: 'All Floors' },
  { id: 'L00', label: 'L00' },
  { id: 'L01', label: 'L01' },
  { id: 'L02', label: 'L02' },
];

export function FramingComparisonPanel({
  framework,
  slabControls,
  isExplodedView,
  embedded = false,
  onChangeFramingMode,
  onUpdateSlabControls,
  onOpenExplodedView,
  onClose,
}: FramingComparisonPanelProps) {
  const { validation, comparison, floorSlabs } = framework;

  const inner = (
    <>
      <div className="validation-grid">
        <div className={`val-pill ${validation.envelopeClearanceSatisfied ? 'ok' : 'warn'}`}>
          L00/L01 Clear: {validation.clearanceMarginFt >= 0 ? '+' : ''}
          {validation.clearanceMarginFt.toFixed(1)} ft
        </div>
        <div className={`val-pill ${validation.noExposedBeamsAboveSlabs ? 'ok' : 'warn'}`}>
          Exposed Beams: {validation.noExposedBeamsAboveSlabs ? 'NONE' : 'CHECK'}
        </div>
        <div className={`val-pill ${validation.shaftsClearOfBeams ? 'ok' : 'warn'}`}>
          Shafts ({validation.shaftCount}): {validation.shaftsClearOfBeams ? 'CLEAR' : 'CLASH'}
        </div>
        <div className={`val-pill ${validation.verticalLoadPathContinuous ? 'ok' : 'warn'}`}>
          Load Path: {validation.verticalLoadPathContinuous ? 'CONTINUOUS' : 'CHECK'}
        </div>
      </div>

      <div className="config-section">
        <h3 className="section-heading">Concrete Slabs &amp; Transparency</h3>
        <label className="param-field">
          <span>Slab Opacity: {Math.round(slabControls.slabOpacity * 100)}%</span>
          <input
            type="range"
            min={0.15}
            max={1.0}
            step={0.05}
            value={slabControls.slabOpacity}
            onChange={(e) => {
              const opacity = Number(e.target.value);
              onUpdateSlabControls((prev) => ({ ...prev, slabOpacity: opacity }));
            }}
          />
        </label>

        <div className="mode-pill-grid" style={{ marginTop: 6 }}>
          <button
            type="button"
            className={`mini-btn ${slabControls.showGroundSlab ? 'primary' : ''}`}
            onClick={() =>
              onUpdateSlabControls((prev) => ({
                ...prev,
                showGroundSlab: !prev.showGroundSlab,
              }))
            }
          >
            L00 Slab ({floorSlabs[0]?.concreteThicknessFt.toFixed(2)} ft)
          </button>
          <button
            type="button"
            className={`mini-btn ${slabControls.showFirstFloorSlab ? 'primary' : ''}`}
            onClick={() =>
              onUpdateSlabControls((prev) => ({
                ...prev,
                showFirstFloorSlab: !prev.showFirstFloorSlab,
              }))
            }
          >
            L01 Slab ({floorSlabs[1]?.concreteThicknessFt.toFixed(2)} ft)
          </button>
          <button
            type="button"
            className={`mini-btn ${slabControls.showSecondFloorSlab ? 'primary' : ''}`}
            onClick={() =>
              onUpdateSlabControls((prev) => ({
                ...prev,
                showSecondFloorSlab: !prev.showSecondFloorSlab,
              }))
            }
          >
            L02 Slab ({floorSlabs[2]?.concreteThicknessFt.toFixed(2)} ft)
          </button>
          <button
            type="button"
            className={`mini-btn ${slabControls.showSteelDecking ? 'primary' : ''}`}
            onClick={() =>
              onUpdateSlabControls((prev) => ({
                ...prev,
                showSteelDecking: !prev.showSteelDecking,
              }))
            }
          >
            Steel Deck ({floorSlabs[1]?.deckThicknessFt.toFixed(2)} ft)
          </button>
        </div>

        <label className="field-label" style={{ marginTop: 8 }}>
          Surface Barcode Floors
        </label>
        <div className="mode-pill-grid">
          {BARCODE_FLOOR_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`mini-btn ${slabControls.activeBarcodeFloor === opt.id ? 'primary' : ''}`}
              onClick={() =>
                onUpdateSlabControls((prev) => ({ ...prev, activeBarcodeFloor: opt.id }))
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="config-section">
        <div className="module-detail-head">
          <h3 className="section-heading">Composite Slab Cutaway Detail</h3>
          <button
            type="button"
            className={`mini-btn ${isExplodedView ? 'primary' : ''}`}
            onClick={onOpenExplodedView}
          >
            {isExplodedView ? 'Cutaway Active' : 'Open Cutaway'}
          </button>
        </div>
        <label className="param-field" style={{ marginTop: 4 }}>
          <span>Cutaway Separation: {Math.round(slabControls.explodeFactor * 100)}%</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={slabControls.explodeFactor}
            onChange={(e) => {
              const factor = Number(e.target.value);
              onUpdateSlabControls((prev) => ({ ...prev, explodeFactor: factor }));
              if (!isExplodedView) onOpenExplodedView();
            }}
          />
        </label>
      </div>

      <div className="config-section">
        <h3 className="section-heading">Framing System Selection</h3>
        <div className="mode-pill-grid">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`mini-btn ${framework.framingMode === opt.id ? 'primary' : ''}`}
              onClick={() => onChangeFramingMode(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="config-section">
        <h3 className="section-heading">3-System Conceptual Comparison</h3>
        <div className="comparison-list">
          {comparison.map((c) => {
            const isActive =
              framework.framingMode === c.system || framework.framingMode === 'compare';
            return (
              <div
                key={c.system}
                className={`comparison-card ${isActive ? 'is-active' : ''}`}
              >
                <div className="comparison-card-top">
                  <strong>
                    {c.shortCode} · {c.label}
                  </strong>
                  <span className={`val-pill ${c.envelopeClear ? 'ok' : 'warn'}`}>
                    {c.envelopeClear ? `CLR +${c.clearanceMarginFt} ft` : `CLASH ${c.clearanceMarginFt} ft`}
                  </span>
                </div>
                <div className="comparison-metrics mono">
                  <span>D:{c.primaryDepthFt.toFixed(1)}ft</span>
                  <span>L/d:{c.spanToDepthRatio}</span>
                  <span>Soffit:EL.+{c.soffitElevationFt}ft</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="disclaimer-note" style={{ margin: 0 }}>
        Conceptual placeholder slab thicknesses &amp; member sizes only — not validated for a
        fully loaded warehouse.
      </p>
    </>
  );

  if (embedded) {
    return <div className="rs-tab-pane">{inner}</div>;
  }

  return (
    <aside className="bim-panel config-drawer" aria-label="Slabs, Framing & Cutaway">
      <div className="panel-header">
        <div>
          <span className="eyebrow">COMPOSITE FLOORS &amp; FRAMING</span>
          <h2 className="drawer-title">Slabs, Framing &amp; Cutaway</h2>
        </div>
        <button type="button" className="mini-btn" onClick={onClose}>
          Hide
        </button>
      </div>
      {inner}
    </aside>
  );
}
