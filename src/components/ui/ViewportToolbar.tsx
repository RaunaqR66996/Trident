import { useState, type ReactNode } from 'react';
import type { FramingDisplayMode, NavigationLayoutMode } from '../../config/buildingConfig';
import type { DeploymentScope } from '../../equipment/facilityDeploymentTypes';
import type { SelectedFloor, ViewPreset, VisibilityState } from '../../types/viewport';
import {
  DropdownDivider,
  DropdownItem,
  DropdownMenu,
  DropdownSection,
  ParameterSlider,
  ToggleGroup,
  type ToggleOption,
} from './WorkspacePrimitives';

type MenuId = 'view' | 'structure' | 'equipment' | 'facility' | 'display';

interface ViewportToolbarProps {
  projectBar?: ReactNode;
  viewPreset: ViewPreset;
  selectedFloor: SelectedFloor;
  framingMode: FramingDisplayMode;
  navigationLayoutMode: NavigationLayoutMode;
  deploymentScope: DeploymentScope;
  showLoadedRacks: boolean;
  visibility: VisibilityState;
  slabOpacity: number;
  showZoneBoundaries: boolean;
  showZoneNames: boolean;
  legendOpen: boolean;
  fullscreenViewport: boolean;
  explorerOpen: boolean;
  explorerPinned: boolean;
  inspectorOpen: boolean;
  inspectorPinned: boolean;
  framingOpen: boolean;
  modulesOpen: boolean;
  configOpen: boolean;
  layoutEditorOpen: boolean;
  onSelectViewPreset: (preset: ViewPreset) => void;
  onSelectFloor: (floor: SelectedFloor) => void;
  onFitSection: () => void;
  onResetView: () => void;
  onChangeFramingMode: (mode: FramingDisplayMode) => void;
  onChangeNavigationLayoutMode: (mode: NavigationLayoutMode) => void;
  onChangeDeploymentScope: (scope: DeploymentScope) => void;
  onToggleLoadedRacks: () => void;
  onToggleVisibility: (key: keyof VisibilityState) => void;
  onChangeSlabOpacity: (opacity: number) => void;
  onToggleZoneBoundaries: () => void;
  onToggleZoneNames: () => void;
  onToggleLegend: () => void;
  onToggleFullscreen: () => void;
  onToggleExplorer: () => void;
  onToggleFraming: () => void;
  onToggleModules: () => void;
  onToggleConfig: () => void;
  onTogglePerf: () => void;
  onToggleEquipMgr: () => void;
  onOpenEngineeringTab: () => void;
  onToggleInspector: () => void;
  onToggleLayoutEditor: () => void;
}

const VIEW_OPTIONS: readonly ToggleOption<ViewPreset>[] = [
  { id: 'isometric', label: 'Isometric', keyHint: '1' },
  { id: 'top', label: 'Top Plan', keyHint: '2' },
  { id: 'front', label: 'Front', keyHint: '3' },
  { id: 'side', label: 'Side', keyHint: '4' },
  { id: 'perspective', label: 'Perspective', keyHint: '5' },
  { id: 'walkthrough', label: 'Walkthrough', keyHint: '6' },
  { id: 'exploded', label: 'Cutaway', keyHint: '7' },
  { id: 'equipment', label: 'Equip Lab', keyHint: '8' },
];

const FLOOR_OPTIONS: readonly ToggleOption<SelectedFloor>[] = [
  { id: 'ALL', label: 'All Levels' },
  { id: 'L00', label: 'L00' },
  { id: 'L01', label: 'L01' },
  { id: 'L02', label: 'L02' },
];

const FRAMING_OPTIONS: readonly ToggleOption<FramingDisplayMode>[] = [
  { id: 'deep_steel_girder', label: 'Steel Girder' },
  { id: 'long_span_truss', label: 'Truss' },
  { id: 'hybrid_steel_concrete', label: 'Hybrid' },
  { id: 'compare', label: 'Compare 3' },
];

const EQUIPMENT_LAYER_OPTIONS: readonly ToggleOption<keyof VisibilityState>[] = [
  { id: 'deployedRacks', label: 'Racks', dotColor: '#ea580c' },
  { id: 'deployedRobots', label: 'AMRs', dotColor: '#0284c7' },
  { id: 'deployedStations', label: 'Stations', dotColor: '#065f46' },
  { id: 'deployedCharging', label: 'Charge/Mnt', dotColor: '#b91c1c' },
];

const STRUCTURE_LAYER_OPTIONS: readonly ToggleOption<keyof VisibilityState>[] = [
  { id: 'concreteSlabs', label: 'Slabs', dotColor: '#94a3b8' },
  { id: 'columns', label: 'Columns', dotColor: '#3f454d' },
  { id: 'primaryGirders', label: 'Primary Girders', dotColor: '#2d3b4e' },
  { id: 'secondaryBeams', label: 'Sec Beams', dotColor: '#526071' },
  { id: 'steelDecking', label: 'Steel Deck', dotColor: '#64748b' },
  { id: 'trusses', label: 'Trusses', dotColor: '#0f766e' },
  { id: 'structuralConnections', label: 'Connections', dotColor: '#1e293b' },
  { id: 'loadPaths', label: 'Load Paths', dotColor: '#ea580c' },
  { id: 'shaftReservations', label: 'Shafts', dotColor: '#7c3aed' },
];

const NAV_LAYER_OPTIONS: readonly ToggleOption<keyof VisibilityState>[] = [
  { id: 'automationGrid', label: 'Nav Grid', dotColor: '#2563eb' },
  { id: 'primaryHighways', label: 'Primary HW', dotColor: '#2563eb' },
  { id: 'secondaryHighways', label: 'Sec HW', dotColor: '#0ea5e9' },
  { id: 'intersections', label: 'Intersections', dotColor: '#0284c7' },
  { id: 'storageBarcodes', label: 'Storage BC', dotColor: '#15803d' },
  { id: 'travelBarcodes', label: 'Travel BC', dotColor: '#312e81' },
  { id: 'restrictedLocations', label: 'Restricted', dotColor: '#dc2626' },
];

const REFERENCE_LAYER_OPTIONS: readonly ToggleOption<keyof VisibilityState>[] = [
  { id: 'grid', label: 'Bay Grid', dotColor: '#475569' },
  { id: 'dimensions', label: 'Dimensions', dotColor: '#0f172a' },
  { id: 'moduleBoundaries', label: 'Bay Borders', dotColor: '#0f766e' },
  { id: 'facilityZones', label: 'Zones', dotColor: '#16a34a' },
  { id: 'zoneLabels', label: 'Zone Names', dotColor: '#0369a1' },
];

/**
 * Compact top CAD command bar replacing the oversized floating header and multi-row bottom bar.
 */
export function ViewportToolbar({
  projectBar,
  viewPreset,
  selectedFloor,
  framingMode,
  navigationLayoutMode,
  deploymentScope,
  showLoadedRacks,
  visibility,
  slabOpacity,
  showZoneBoundaries,
  showZoneNames,
  legendOpen,
  fullscreenViewport,
  explorerOpen,
  explorerPinned,
  inspectorOpen,
  inspectorPinned,
  framingOpen,
  modulesOpen,
  configOpen,
  layoutEditorOpen,
  onSelectViewPreset,
  onSelectFloor,
  onFitSection,
  onResetView,
  onChangeFramingMode,
  onChangeNavigationLayoutMode,
  onChangeDeploymentScope,
  onToggleLoadedRacks,
  onToggleVisibility,
  onChangeSlabOpacity,
  onToggleZoneBoundaries,
  onToggleZoneNames,
  onToggleLegend,
  onToggleFullscreen,
  onToggleExplorer,
  onToggleFraming,
  onToggleModules,
  onToggleConfig,
  onTogglePerf,
  onToggleEquipMgr,
  onOpenEngineeringTab,
  onToggleInspector,
  onToggleLayoutEditor,
}: ViewportToolbarProps) {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);

  const toggleMenu = (id: MenuId) => {
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  const closeMenu = () => setOpenMenu(null);

  return (
    <header
      className="bim-panel cad-topbar"
      data-workspace-bar="true"
      aria-label="Workspace Command Bar"
    >
      <div className="cad-topbar-left">{projectBar}</div>

      <nav className="cad-topbar-center" aria-label="Grouped Viewport Commands">
        <button
          type="button"
          className={`cad-bar-btn ${explorerOpen ? 'is-active' : ''}`}
          aria-expanded={explorerOpen}
          onClick={() => {
            closeMenu();
            onToggleExplorer();
          }}
          title="Toggle Floor & Section Explorer flyout"
        >
          <span>Explorer</span>
          {explorerPinned && <span className="cad-bar-pin-dot" title="Pinned" />}
        </button>

        <div className="cad-bar-sep" aria-hidden="true" />

        <DropdownMenu
          label="View"
          open={openMenu === 'view'}
          onToggle={() => toggleMenu('view')}
          onClose={closeMenu}
          widthPx={292}
          active={fullscreenViewport}
        >
          <DropdownSection title="Camera Preset">
            <ToggleGroup<ViewPreset>
              mode="single"
              columns={2}
              compact={true}
              ariaLabel="Camera View Presets"
              options={VIEW_OPTIONS}
              value={viewPreset}
              onChange={(preset) => {
                onSelectViewPreset(preset);
                closeMenu();
              }}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Active Level">
            <ToggleGroup<SelectedFloor>
              mode="single"
              columns={2}
              compact={true}
              ariaLabel="Active Level Filter"
              options={FLOOR_OPTIONS}
              value={selectedFloor}
              onChange={(fid) => {
                onSelectFloor(fid);
                closeMenu();
              }}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownItem
            label="Fit Active Floor / Section"
            onClick={() => {
              onFitSection();
              closeMenu();
            }}
          />
          <DropdownItem
            label="Reset View & Clipping"
            onClick={() => {
              onResetView();
              closeMenu();
            }}
          />
          <DropdownItem
            label="Floor & Section Explorer"
            checked={explorerOpen}
            onClick={() => {
              onToggleExplorer();
              closeMenu();
            }}
          />
          <DropdownItem
            label="Fullscreen Viewport"
            checked={fullscreenViewport}
            keyHint="F"
            onClick={() => {
              onToggleFullscreen();
              closeMenu();
            }}
          />
        </DropdownMenu>

        <DropdownMenu
          label="Structure"
          open={openMenu === 'structure'}
          onToggle={() => toggleMenu('structure')}
          onClose={closeMenu}
          widthPx={276}
          active={framingOpen || configOpen}
        >
          <DropdownSection title="Elevated Framing System">
            <ToggleGroup<FramingDisplayMode>
              mode="single"
              columns={2}
              compact={true}
              ariaLabel="Framing System"
              options={FRAMING_OPTIONS}
              value={framingMode}
              onChange={(m) => {
                onChangeFramingMode(m);
              }}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Slab Opacity">
            <ParameterSlider
              label="Concrete Slab"
              min={0.15}
              max={1}
              step={0.05}
              value={slabOpacity}
              formattedValue={`${Math.round(slabOpacity * 100)}%`}
              onChange={onChangeSlabOpacity}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownItem
            label="Slabs & Framing Panel"
            checked={framingOpen}
            onClick={() => {
              onToggleFraming();
              closeMenu();
            }}
          />
          <DropdownItem
            label="Structural Parameters & Lookup"
            checked={configOpen}
            onClick={() => {
              onToggleConfig();
              closeMenu();
            }}
          />
        </DropdownMenu>

        <DropdownMenu
          label="Equipment"
          open={openMenu === 'equipment'}
          onToggle={() => toggleMenu('equipment')}
          onClose={closeMenu}
          widthPx={284}
          active={viewPreset === 'equipment'}
        >
          <DropdownSection title="Equipment Workbenches">
            <DropdownItem
              label="Equipment Library Viewer"
              checked={viewPreset === 'equipment'}
              keyHint="8"
              detail="Isolated rack, AMR & station viewer"
              onClick={() => {
                onSelectViewPreset(viewPreset === 'equipment' ? 'isometric' : 'equipment');
                closeMenu();
              }}
            />
            <DropdownItem
              label="Equipment Deployment Manager"
              detail="Open in Docked Inspector"
              onClick={() => {
                onToggleEquipMgr();
                closeMenu();
              }}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Deployment Scope">
            <ToggleGroup<DeploymentScope>
              mode="single"
              columns={2}
              compact={true}
              ariaLabel="Equipment Deployment Scope"
              options={[
                { id: 'full_facility', label: 'Full Facility' },
                { id: 'pilot_only', label: 'Pilot Bay M12' },
              ]}
              value={deploymentScope}
              onChange={onChangeDeploymentScope}
            />
            <div style={{ marginTop: 6 }}>
              <DropdownItem
                label="Show Loaded Racks"
                checked={showLoadedRacks}
                onClick={onToggleLoadedRacks}
              />
            </div>
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Deployed Scene Layers">
            <ToggleGroup<keyof VisibilityState>
              mode="multiple"
              columns={2}
              compact={true}
              ariaLabel="Equipment Layer Visibility"
              options={EQUIPMENT_LAYER_OPTIONS}
              activeIds={visibility}
              onToggle={onToggleVisibility}
            />
          </DropdownSection>
        </DropdownMenu>

        <DropdownMenu
          label="Facility"
          open={openMenu === 'facility'}
          onToggle={() => toggleMenu('facility')}
          onClose={closeMenu}
          widthPx={286}
          active={layoutEditorOpen || modulesOpen}
        >
          <DropdownSection title="Planning & Operations">
            <DropdownItem
              label="Master Facility Layout Editor"
              checked={layoutEditorOpen}
              detail="500k sq ft/floor zone architect"
              onClick={() => {
                onToggleLayoutEditor();
                closeMenu();
              }}
            />
            <DropdownItem
              label="Automation Bay Modules (50 Bays)"
              checked={modulesOpen}
              onClick={() => {
                onToggleModules();
                closeMenu();
              }}
            />
            <DropdownItem
              label="Engineering & Zoning Audit"
              detail="Open Inspector Engineering tab"
              onClick={() => {
                onOpenEngineeringTab();
                closeMenu();
              }}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Navigation Layout Mode">
            <ToggleGroup<NavigationLayoutMode>
              mode="single"
              columns={2}
              compact={true}
              ariaLabel="Navigation Layout Mode"
              options={[
                { id: 'single_lane_optimized', label: 'Single-Lane' },
                { id: 'legacy_dual_lane', label: 'Legacy Dual' },
              ]}
              value={navigationLayoutMode}
              onChange={onChangeNavigationLayoutMode}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownItem
            label="3D Zoning Overlay"
            checked={visibility.facilityZones}
            onClick={() => onToggleVisibility('facilityZones')}
          />
          <DropdownItem
            label="Zone Borders"
            checked={showZoneBoundaries}
            onClick={onToggleZoneBoundaries}
          />
          <DropdownItem
            label="Zone Labels"
            checked={showZoneNames && visibility.zoneLabels}
            onClick={() => {
              if (!visibility.zoneLabels) {
                onToggleVisibility('zoneLabels');
              } else {
                onToggleZoneNames();
              }
            }}
          />
        </DropdownMenu>

        <DropdownMenu
          label="Display"
          open={openMenu === 'display'}
          onToggle={() => toggleMenu('display')}
          onClose={closeMenu}
          align="right"
          widthPx={330}
        >
          <DropdownSection title="Structural Layers">
            <ToggleGroup<keyof VisibilityState>
              mode="multiple"
              columns={3}
              compact={true}
              ariaLabel="Structural Layer Visibility"
              options={STRUCTURE_LAYER_OPTIONS}
              activeIds={visibility}
              onToggle={onToggleVisibility}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Navigation & Barcodes">
            <ToggleGroup<keyof VisibilityState>
              mode="multiple"
              columns={3}
              compact={true}
              ariaLabel="Navigation Layer Visibility"
              options={NAV_LAYER_OPTIONS}
              activeIds={visibility}
              onToggle={onToggleVisibility}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Reference & Overlays">
            <ToggleGroup<keyof VisibilityState>
              mode="multiple"
              columns={3}
              compact={true}
              ariaLabel="Reference Layer Visibility"
              options={REFERENCE_LAYER_OPTIONS}
              activeIds={visibility}
              onToggle={onToggleVisibility}
            />
            <div style={{ marginTop: 8 }}>
              <ParameterSlider
                label="Slab Opacity"
                min={0.15}
                max={1}
                step={0.05}
                value={slabOpacity}
                formattedValue={`${Math.round(slabOpacity * 100)}%`}
                onChange={onChangeSlabOpacity}
              />
            </div>
          </DropdownSection>
          <DropdownDivider />
          <DropdownItem
            label="Show Axis & Layer Legend"
            checked={legendOpen}
            onClick={onToggleLegend}
          />
          <DropdownItem
            label="GPU & Performance Settings"
            detail="Open Inspector Performance tab"
            onClick={() => {
              onTogglePerf();
              closeMenu();
            }}
          />
        </DropdownMenu>
      </nav>

      <div className="cad-topbar-right">
        <button
          type="button"
          className={`cad-bar-btn ${inspectorOpen ? 'is-active' : ''}`}
          aria-expanded={inspectorOpen}
          onClick={() => {
            closeMenu();
            onToggleInspector();
          }}
          title="Toggle Docked Right Inspector (Equipment / Performance / Engineering)"
        >
          <span>Inspector</span>
          {inspectorPinned && <span className="cad-bar-pin-dot" title="Pinned" />}
        </button>

        <button
          type="button"
          className={`cad-bar-btn ${fullscreenViewport ? 'is-active' : ''}`}
          aria-pressed={fullscreenViewport}
          onClick={() => {
            closeMenu();
            onToggleFullscreen();
          }}
          title="Distraction-free Fullscreen 3D Viewport (F)"
        >
          Full
        </button>
      </div>
    </header>
  );
}
