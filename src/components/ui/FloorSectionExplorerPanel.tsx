import { useState, type Dispatch, type SetStateAction } from 'react';
import type { AutomationFieldData } from '../../model/automationField';
import {
  FLOOR_EXPLORER_META,
  SECTION_IDS,
  type ExplorerSelectionResult,
  type InspectionSectionDef,
} from '../../model/explorerModel';
import type { StructuralModelData } from '../../model/structuralModel';
import type {
  ClippingPlanesState,
  SectionId,
  SectionSelectionState,
  SelectedFloor,
  SlabControlState,
} from '../../types/viewport';
import {
  AccordionSection,
  PanelFlyout,
  ParameterSlider,
  ToggleGroup,
  type ToggleOption,
} from './WorkspacePrimitives';

interface FloorSectionExplorerPanelProps {
  open?: boolean;
  pinned?: boolean;
  onTogglePin?: () => void;
  structuralModel: StructuralModelData;
  groundField: AutomationFieldData;
  sections: readonly InspectionSectionDef[];
  selectedFloor: SelectedFloor;
  sectionSelection: SectionSelectionState;
  explorerSelection: ExplorerSelectionResult;
  clipping: ClippingPlanesState;
  slabControls: SlabControlState;
  isExplodedDetail: boolean;
  onSelectFloor: (floor: SelectedFloor) => void;
  onUpdateSectionSelection: Dispatch<SetStateAction<SectionSelectionState>>;
  onUpdateClipping: Dispatch<SetStateAction<ClippingPlanesState>>;
  onUpdateSlabControls: Dispatch<SetStateAction<SlabControlState>>;
  onFitSection: () => void;
  onOpenExplodedDetail: () => void;
  onClose: () => void;
}

const FLOOR_OPTIONS: readonly ToggleOption<SelectedFloor>[] = [
  { id: 'ALL', label: 'All Levels (L00 · L01 · L02)' },
  { id: 'L00', label: FLOOR_EXPLORER_META.L00.title },
  { id: 'L01', label: FLOOR_EXPLORER_META.L01.title },
  { id: 'L02', label: FLOOR_EXPLORER_META.L02.title },
];

export function FloorSectionExplorerPanel({
  open = true,
  pinned = true,
  onTogglePin,
  structuralModel,
  groundField,
  sections,
  selectedFloor,
  sectionSelection,
  explorerSelection,
  clipping,
  slabControls,
  isExplodedDetail,
  onSelectFloor,
  onUpdateSectionSelection,
  onUpdateClipping,
  onUpdateSlabControls,
  onFitSection,
  onOpenExplodedDetail,
  onClose,
}: FloorSectionExplorerPanelProps) {
  const [multiSelect, setMultiSelect] = useState(false);
  const { metrics } = explorerSelection;
  const { building } = structuralModel.config;

  const halfL = building.lengthFt / 2;
  const halfW = building.widthFt / 2;
  const maxYClip = Math.max(
    structuralModel.elevations.topOfColumnsFt,
    explorerSelection.bounds.maxY,
  );

  const handleClickSection = (secId: SectionId) => {
    onUpdateSectionSelection((prev) => {
      if (!multiSelect) {
        return { mode: 'sections', selectedSections: [secId], selectedBayId: null };
      }
      const baseList = prev.mode === 'sections' ? prev.selectedSections : [];
      const exists = baseList.includes(secId);
      const nextList = exists
        ? baseList.filter((id) => id !== secId)
        : [...baseList, secId];
      if (nextList.length === 0) {
        return { mode: 'entire', selectedSections: [], selectedBayId: null };
      }
      return { mode: 'sections', selectedSections: nextList, selectedBayId: null };
    });
  };

  const handleClickBay = (moduleId: string) => {
    onUpdateSectionSelection({
      mode: 'bay',
      selectedSections: [],
      selectedBayId: moduleId,
    });
  };

  const activeClipCount =
    (clipping.x.enabled ? 1 : 0) +
    (clipping.y.enabled ? 1 : 0) +
    (clipping.z.enabled ? 1 : 0);

  return (
    <PanelFlyout
      open={open}
      side="left"
      eyebrow="STAGE 02.3 · BIM EXPLORER"
      title="Floor & Section Explorer"
      ariaLabel="Floor and Section Explorer"
      widthPx={318}
      pinned={pinned}
      onTogglePin={onTogglePin}
      onClose={onClose}
    >
      <div className="rs-tab-pane">
        <AccordionSection
          title="1. Floor Explorer"
          badge={selectedFloor}
          defaultOpen={true}
        >
          <ToggleGroup<SelectedFloor>
            mode="single"
            columns={2}
            compact={true}
            ariaLabel="Floor Explorer Selection"
            options={FLOOR_OPTIONS}
            value={selectedFloor}
            onChange={onSelectFloor}
          />
        </AccordionSection>

        <AccordionSection
          title="2. Section Explorer (A–E)"
          badge={metrics.selectionLabel}
          defaultOpen={true}
        >
          <div className="module-detail-head">
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className={`mini-btn ${multiSelect ? 'primary' : ''}`}
                onClick={() => setMultiSelect((prev) => !prev)}
                title="Allow selecting multiple sections simultaneously"
              >
                Multi
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={onFitSection}
                title="Frame camera onto active floor/section"
              >
                Fit Camera
              </button>
            </div>
            <button
              type="button"
              className={`mini-btn ${sectionSelection.mode === 'entire' ? 'primary' : ''}`}
              onClick={() =>
                onUpdateSectionSelection({
                  mode: 'entire',
                  selectedSections: [],
                  selectedBayId: null,
                })
              }
            >
              Entire Floor
            </button>
          </div>

          <div className="section-btn-strip" style={{ marginTop: 6 }}>
            {SECTION_IDS.map((sid) => {
              const active =
                sectionSelection.mode === 'sections' &&
                sectionSelection.selectedSections.includes(sid);
              return (
                <button
                  key={sid}
                  type="button"
                  className={`mini-btn ${active ? 'primary' : ''}`}
                  onClick={() => handleClickSection(sid)}
                >
                  {sid}
                </button>
              );
            })}
          </div>

          <div className="mini-plan-wrap">
            <div className="mini-plan-headers">
              {sections.map((sec) => {
                const secActive =
                  sectionSelection.mode === 'entire' ||
                  (sectionSelection.mode === 'sections' &&
                    sectionSelection.selectedSections.includes(sec.id));
                return (
                  <button
                    key={sec.id}
                    type="button"
                    className={`mini-sec-head ${secActive ? 'is-active' : ''}`}
                    onClick={() => handleClickSection(sec.id)}
                    title={`${sec.label} (${sec.gridSpanLabel}) · ${sec.moduleIds.length} bays`}
                  >
                    Sec {sec.id}
                  </button>
                );
              })}
            </div>
            <div
              className="mini-plan-grid"
              style={{
                gridTemplateColumns: `repeat(${groundField.bayCols}, minmax(0, 1fr))`,
              }}
            >
              {groundField.modules.map((mod) => {
                const isActive = explorerSelection.activeModuleIds.has(mod.moduleId);
                const isExplicitBay =
                  sectionSelection.mode === 'bay' &&
                  sectionSelection.selectedBayId === mod.moduleId;
                return (
                  <button
                    key={mod.moduleId}
                    type="button"
                    className={`mini-bay ${isActive ? 'is-active' : ''} ${
                      isExplicitBay ? 'is-explicit' : ''
                    }`}
                    onClick={() => handleClickBay(mod.moduleId)}
                    title={`${mod.moduleId} (${mod.gridBoundsLabel})`}
                  >
                    {mod.moduleId.replace('M', '')}
                  </button>
                );
              })}
            </div>
          </div>
        </AccordionSection>

        <AccordionSection
          title="3. Exploded Floors"
          badge={`${slabControls.floorSeparationFt.toFixed(0)} ft`}
          defaultOpen={false}
        >
          <div className="module-detail-head">
            <span className="disclaimer-note">
              Engineering elevations (0&apos; / +27&apos; / +54&apos;) remain unchanged.
            </span>
            <button
              type="button"
              className={`mini-btn ${isExplodedDetail ? 'primary' : ''}`}
              onClick={onOpenExplodedDetail}
            >
              Slab Cutaway
            </button>
          </div>
          <ParameterSlider
            label={
              selectedFloor !== 'ALL'
                ? 'Separation (switches to All)'
                : 'Vertical Separation'
            }
            min={0}
            max={80}
            step={2}
            value={slabControls.floorSeparationFt}
            formattedValue={`${slabControls.floorSeparationFt.toFixed(0)} ft`}
            onChange={(val) => {
              if (val > 0 && selectedFloor !== 'ALL') {
                onSelectFloor('ALL');
              }
              onUpdateSlabControls((prev) => ({ ...prev, floorSeparationFt: val }));
            }}
          />
        </AccordionSection>

        <AccordionSection
          title="4. X / Y / Z Section Cutting"
          badge={activeClipCount > 0 ? `${activeClipCount} active` : 'Off'}
          defaultOpen={false}
        >
          <div className="module-detail-head">
            <span className="disclaimer-note">Toggle axis or drag plane offset</span>
            <button
              type="button"
              className="mini-btn"
              onClick={() =>
                onUpdateClipping({
                  x: { enabled: false, positionFt: 0, flip: false },
                  y: { enabled: false, positionFt: 30, flip: false },
                  z: { enabled: false, positionFt: 0, flip: false },
                })
              }
            >
              Clear Cuts
            </button>
          </div>

          {(
            [
              { axis: 'x' as const, label: 'X Cut', min: -halfL, max: halfL },
              { axis: 'y' as const, label: 'Y Cut', min: -6, max: Math.ceil(maxYClip) },
              { axis: 'z' as const, label: 'Z Cut', min: -halfW, max: halfW },
            ] as const
          ).map((cfg) => {
            const st = clipping[cfg.axis];
            return (
              <div key={cfg.axis} className="clip-row">
                <button
                  type="button"
                  className={`mini-btn ${st.enabled ? 'primary' : ''}`}
                  onClick={() =>
                    onUpdateClipping((prev) => ({
                      ...prev,
                      [cfg.axis]: { ...prev[cfg.axis], enabled: !prev[cfg.axis].enabled },
                    }))
                  }
                >
                  {cfg.label}
                </button>
                <input
                  type="range"
                  min={cfg.min}
                  max={cfg.max}
                  step={2}
                  value={st.positionFt}
                  onChange={(e) => {
                    const pos = Number(e.target.value);
                    onUpdateClipping((prev) => ({
                      ...prev,
                      [cfg.axis]: { ...prev[cfg.axis], enabled: true, positionFt: pos },
                    }));
                  }}
                />
                <span className="clip-val mono">{st.positionFt.toFixed(0)}&apos;</span>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() =>
                    onUpdateClipping((prev) => ({
                      ...prev,
                      [cfg.axis]: {
                        ...prev[cfg.axis],
                        enabled: true,
                        flip: !prev[cfg.axis].flip,
                      },
                    }))
                  }
                  title="Flip clipping direction"
                >
                  ⇄
                </button>
              </div>
            );
          })}
        </AccordionSection>

        <AccordionSection
          title="5. Inspection Metrics"
          badge={`${metrics.bayCount} Bays`}
          defaultOpen={false}
        >
          <dl className="inspector-grid" style={{ borderTop: 0, paddingTop: 0 }}>
            <div className="inspector-row">
              <dt>Floor ID</dt>
              <dd className="mono">{metrics.floorTitle}</dd>
            </div>
            <div className="inspector-row">
              <dt>Selection</dt>
              <dd className="mono">{metrics.selectionLabel}</dd>
            </div>
            <div className="inspector-row">
              <dt>Elevation (Eng.)</dt>
              <dd className="mono">{metrics.elevationSummary}</dd>
            </div>
            <div className="inspector-row">
              <dt>Gross Area</dt>
              <dd className="mono">{metrics.grossAreaSqFt.toLocaleString()} sq ft</dd>
            </div>
            <div className="inspector-row">
              <dt>Structural Bays</dt>
              <dd className="mono">{metrics.bayCount} Bays / flr</dd>
            </div>
            <div className="inspector-row">
              <dt>Column Count</dt>
              <dd className="mono">{metrics.columnCount} Columns</dd>
            </div>
            <div className="inspector-row">
              <dt>Storage Nodes (ST)</dt>
              <dd className="mono">{metrics.storageNodeCount.toLocaleString()}</dd>
            </div>
            <div className="inspector-row">
              <dt>Travel Nodes (TR)</dt>
              <dd className="mono">{metrics.travelNodeCount.toLocaleString()}</dd>
            </div>
            <div className="inspector-row">
              <dt>Highway Nodes (HW)</dt>
              <dd className="mono">{metrics.highwayNodeCount.toLocaleString()}</dd>
            </div>
            <div className="inspector-row">
              <dt>Buffer Nodes (BF)</dt>
              <dd className="mono">{metrics.bufferNodeCount.toLocaleString()}</dd>
            </div>
            <div className="inspector-row">
              <dt>Restricted Nodes (RS)</dt>
              <dd className="mono">{metrics.restrictedNodeCount.toLocaleString()}</dd>
            </div>
          </dl>
        </AccordionSection>
      </div>
    </PanelFlyout>
  );
}
