import { useState, type FormEvent } from 'react';
import {
  PARAM_LIMITS,
  clampParam,
  type TridentStructuralConfig,
} from '../../config/buildingConfig';
import type { AutomationFieldData } from '../../model/automationField';
import type { StructuralModelData } from '../../model/structuralModel';

interface ConfigPanelProps {
  config: TridentStructuralConfig;
  model: StructuralModelData;
  field: AutomationFieldData;
  embedded?: boolean;
  onUpdateConfig: (updater: (prev: TridentStructuralConfig) => TridentStructuralConfig) => void;
  onResetDefaults: () => void;
  onLookupId: (id: string) => boolean;
  onClose: () => void;
}

export function ConfigPanel({
  config,
  model,
  field,
  embedded = false,
  onUpdateConfig,
  onResetDefaults,
  onLookupId,
  onClose,
}: ConfigPanelProps) {
  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = lookupInput.trim().toUpperCase();
    if (!trimmed) return;
    const found = onLookupId(trimmed);
    if (!found) {
      setLookupError(
        `ID "${trimmed}" not found (try Column A-01..${model.yLines[model.yLines.length - 1]?.label}-${String(model.xLines.length).padStart(2, '0')}, Node L00-M01-HW-0001, or Member L01-PG-A-01-02).`,
      );
    } else {
      setLookupError(null);
    }
  };

  const inner = (
    <>
      <form className="lookup-form" onSubmit={handleLookupSubmit}>
        <label className="field-label" htmlFor="entity-lookup-input">
          Locate Column, Node, or L01 Member ID
        </label>
        <div className="lookup-row">
          <input
            id="entity-lookup-input"
            type="text"
            className="text-input mono"
            placeholder="e.g. L01-PG-A-01-02 or A-01"
            value={lookupInput}
            onChange={(e) => {
              setLookupInput(e.target.value);
              if (lookupError) setLookupError(null);
            }}
          />
          <button type="submit" className="mini-btn primary">
            Locate
          </button>
        </div>
        {lookupError && <p className="field-error">{lookupError}</p>}
      </form>

      <div className="config-section">
        <h3 className="section-heading">Concrete Slabs &amp; Steel Deck (ft)</h3>
        <div className="field-grid">
          <label className="param-field">
            <span>L00 Slab (SOG)</span>
            <input
              type="number"
              min={PARAM_LIMITS.slabThicknessFt.min}
              max={PARAM_LIMITS.slabThicknessFt.max}
              step={PARAM_LIMITS.slabThicknessFt.step}
              value={config.foundation.slabThicknessFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.slabThicknessFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  foundation: { ...prev.foundation, slabThicknessFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>L01 Slab</span>
            <input
              type="number"
              min={PARAM_LIMITS.firstFloorSlabThicknessFt.min}
              max={PARAM_LIMITS.firstFloorSlabThicknessFt.max}
              step={PARAM_LIMITS.firstFloorSlabThicknessFt.step}
              value={config.framework.firstFloorSlabThicknessFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.firstFloorSlabThicknessFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, firstFloorSlabThicknessFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>L02 Slab</span>
            <input
              type="number"
              min={PARAM_LIMITS.secondFloorSlabThicknessFt.min}
              max={PARAM_LIMITS.secondFloorSlabThicknessFt.max}
              step={PARAM_LIMITS.secondFloorSlabThicknessFt.step}
              value={config.framework.secondFloorSlabThicknessFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.secondFloorSlabThicknessFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, secondFloorSlabThicknessFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Steel Deck</span>
            <input
              type="number"
              min={PARAM_LIMITS.steelDeckThicknessFt.min}
              max={PARAM_LIMITS.steelDeckThicknessFt.max}
              step={PARAM_LIMITS.steelDeckThicknessFt.step}
              value={config.framework.steelDeckThicknessFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.steelDeckThicknessFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, steelDeckThicknessFt: next },
                }));
              }}
            />
          </label>
        </div>
      </div>

      <div className="config-section">
        <h3 className="section-heading">Elevated Structural Framework (ft)</h3>
        <div className="field-grid three-col">
          <label className="param-field">
            <span>L01 Steel El</span>
            <input
              type="number"
              min={PARAM_LIMITS.firstFloorElevationFt.min}
              max={PARAM_LIMITS.firstFloorElevationFt.max}
              step={PARAM_LIMITS.firstFloorElevationFt.step}
              value={config.framework.firstFloorElevationFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.firstFloorElevationFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, firstFloorElevationFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>L02 Steel El</span>
            <input
              type="number"
              min={PARAM_LIMITS.secondFloorElevationFt.min}
              max={PARAM_LIMITS.secondFloorElevationFt.max}
              step={PARAM_LIMITS.secondFloorElevationFt.step}
              value={config.framework.secondFloorElevationFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.secondFloorElevationFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, secondFloorElevationFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Auto Clear</span>
            <input
              type="number"
              min={PARAM_LIMITS.automationClearHeightFt.min}
              max={PARAM_LIMITS.automationClearHeightFt.max}
              step={PARAM_LIMITS.automationClearHeightFt.step}
              value={config.framework.automationClearHeightFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.automationClearHeightFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, automationClearHeightFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Beam Gap</span>
            <input
              type="number"
              min={PARAM_LIMITS.secondaryBeamSpacingFt.min}
              max={PARAM_LIMITS.secondaryBeamSpacingFt.max}
              step={PARAM_LIMITS.secondaryBeamSpacingFt.step}
              value={config.framework.secondaryBeamSpacingFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.secondaryBeamSpacingFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, secondaryBeamSpacingFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Girder D</span>
            <input
              type="number"
              min={PARAM_LIMITS.deepGirderDepthFt.min}
              max={PARAM_LIMITS.deepGirderDepthFt.max}
              step={PARAM_LIMITS.deepGirderDepthFt.step}
              value={config.framework.deepGirderDepthFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.deepGirderDepthFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, deepGirderDepthFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Truss D</span>
            <input
              type="number"
              min={PARAM_LIMITS.trussDepthFt.min}
              max={PARAM_LIMITS.trussDepthFt.max}
              step={PARAM_LIMITS.trussDepthFt.step}
              value={config.framework.trussDepthFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.trussDepthFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, trussDepthFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Hybrid D</span>
            <input
              type="number"
              min={PARAM_LIMITS.hybridGirderDepthFt.min}
              max={PARAM_LIMITS.hybridGirderDepthFt.max}
              step={PARAM_LIMITS.hybridGirderDepthFt.step}
              value={config.framework.hybridGirderDepthFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.hybridGirderDepthFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, hybridGirderDepthFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Sec Beam D</span>
            <input
              type="number"
              min={PARAM_LIMITS.secondaryBeamDepthFt.min}
              max={PARAM_LIMITS.secondaryBeamDepthFt.max}
              step={PARAM_LIMITS.secondaryBeamDepthFt.step}
              value={config.framework.secondaryBeamDepthFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.secondaryBeamDepthFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  framework: { ...prev.framework, secondaryBeamDepthFt: next },
                }));
              }}
            />
          </label>
        </div>
      </div>

      <div className="config-section">
        <h3 className="section-heading">Building Footprint &amp; Bay Grid (ft)</h3>
        <div className="field-grid">
          <label className="param-field">
            <span>Length (X)</span>
            <input
              type="number"
              min={PARAM_LIMITS.lengthFt.min}
              max={PARAM_LIMITS.lengthFt.max}
              step={PARAM_LIMITS.lengthFt.step}
              value={config.building.lengthFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.lengthFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  building: { ...prev.building, lengthFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Width (Y)</span>
            <input
              type="number"
              min={PARAM_LIMITS.widthFt.min}
              max={PARAM_LIMITS.widthFt.max}
              step={PARAM_LIMITS.widthFt.step}
              value={config.building.widthFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.widthFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  building: { ...prev.building, widthFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>X Bay Spacing</span>
            <input
              type="number"
              min={PARAM_LIMITS.spacingXFt.min}
              max={PARAM_LIMITS.spacingXFt.max}
              step={PARAM_LIMITS.spacingXFt.step}
              value={config.grid.spacingXFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.spacingXFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  grid: { ...prev.grid, spacingXFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Y Bay Spacing</span>
            <input
              type="number"
              min={PARAM_LIMITS.spacingYFt.min}
              max={PARAM_LIMITS.spacingYFt.max}
              step={PARAM_LIMITS.spacingYFt.step}
              value={config.grid.spacingYFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.spacingYFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  grid: { ...prev.grid, spacingYFt: next },
                }));
              }}
            />
          </label>
        </div>
      </div>

      <div className="config-section">
        <h3 className="section-heading">
          Navigation Grid (ft) · Pitch {field.metrics.cellPitchXFt}×{field.metrics.cellPitchZFt}
        </h3>
        <div className="field-grid three-col">
          <label className="param-field">
            <span>Rack X</span>
            <input
              type="number"
              min={PARAM_LIMITS.rackLengthXFt.min}
              max={PARAM_LIMITS.rackLengthXFt.max}
              step={PARAM_LIMITS.rackLengthXFt.step}
              value={config.navigation.rackLengthXFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.rackLengthXFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  navigation: { ...prev.navigation, rackLengthXFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Rack Z</span>
            <input
              type="number"
              min={PARAM_LIMITS.rackDepthZFt.min}
              max={PARAM_LIMITS.rackDepthZFt.max}
              step={PARAM_LIMITS.rackDepthZFt.step}
              value={config.navigation.rackDepthZFt}
              onChange={(e) => {
                const next = clampParam(Number(e.target.value), PARAM_LIMITS.rackDepthZFt);
                onUpdateConfig((prev) => ({
                  ...prev,
                  navigation: { ...prev.navigation, rackDepthZFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Pillar Buf</span>
            <input
              type="number"
              min={PARAM_LIMITS.pillarClearanceBufferFt.min}
              max={PARAM_LIMITS.pillarClearanceBufferFt.max}
              step={PARAM_LIMITS.pillarClearanceBufferFt.step}
              value={config.navigation.pillarClearanceBufferFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.pillarClearanceBufferFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  navigation: { ...prev.navigation, pillarClearanceBufferFt: next },
                }));
              }}
            />
          </label>
          <label className="param-field">
            <span>Lane Width</span>
            <input
              type="number"
              min={PARAM_LIMITS.corridorLaneWidthFt.min}
              max={PARAM_LIMITS.corridorLaneWidthFt.max}
              step={PARAM_LIMITS.corridorLaneWidthFt.step}
              value={config.navigation.corridorLaneWidthFt}
              onChange={(e) => {
                const next = clampParam(
                  Number(e.target.value),
                  PARAM_LIMITS.corridorLaneWidthFt,
                );
                onUpdateConfig((prev) => ({
                  ...prev,
                  navigation: { ...prev.navigation, corridorLaneWidthFt: next },
                }));
              }}
            />
          </label>
        </div>
      </div>

      <div className="drawer-footer">
        <button type="button" className="mini-btn" onClick={onResetDefaults}>
          Reset Defaults
        </button>
        <span className="disclaimer-note">
          All member sizes are conceptual placeholders — not certified structural engineering specs.
        </span>
      </div>
    </>
  );

  if (embedded) {
    return <div className="rs-tab-pane">{inner}</div>;
  }

  return (
    <aside className="bim-panel config-drawer" aria-label="Parametric Configuration">
      <div className="panel-header">
        <div>
          <span className="eyebrow">CENTRALIZED CONFIGURATION</span>
          <h2 className="drawer-title">Structure, Nav &amp; L01 Framework</h2>
        </div>
        <button type="button" className="mini-btn" onClick={onClose}>
          Hide
        </button>
      </div>
      {inner}
    </aside>
  );
}
