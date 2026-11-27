import { useState, type ReactNode } from 'react';
import type { FramingDisplayMode, NavigationLayoutMode } from '../../config/buildingConfig';
import type { DeploymentScope } from '../../equipment/facilityDeploymentTypes';
import { DEFAULT_ZONE_VISIBILITY } from '../../facility/masterFacilityModel';
import type {
  MacroZoneSelection,
  PrimaryZoneId,
  ZoneVisibilityMap,
} from '../../facility/masterFacilityTypes';
import type {
  SelectedFloor,
  ViewPreset,
  ViewportMouseControls,
  VisibilityState,
} from '../../types/viewport';
import { DEFAULT_VIEWPORT_MOUSE_CONTROLS } from '../../types/viewport';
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
  selectedMacroZone?: MacroZoneSelection;
  zoneVisibility?: ZoneVisibilityMap;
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
  onSelectMacroZone?: (zone: MacroZoneSelection) => void;
  onToggleZoneVisibility?: (zoneId: PrimaryZoneId) => void;
  onFitFacility?: () => void;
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
  onEnterTridentWalk?: () => void;
  onOpenShowcase?: () => void;
  mouseControls?: ViewportMouseControls;
  onUpdateMouseControls?: (patch: Partial<ViewportMouseControls>) => void;
  initialOpenMenu?: MenuId | null;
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

const MACRO_ZONE_SELECT_OPTIONS: readonly ToggleOption<MacroZoneSelection>[] = [
  { id: 'ALL_FACILITY', label: 'All DC (Z01–Z05)' },
  { id: 'Z01', label: 'Z01 North Inbound', dotColor: '#c2410c' },
  { id: 'Z02', label: 'Z02 Auto Core', dotColor: '#15803d' },
  { id: 'Z03', label: 'Z03 South Outbound', dotColor: '#0369a1' },
  { id: 'Z04', label: 'Z04 West Reserve', dotColor: '#4d7c0f' },
  { id: 'Z05', label: 'Z05 East Admin', dotColor: '#475569' },
];

const MACRO_ZONE_VIS_OPTIONS: readonly ToggleOption<PrimaryZoneId>[] = [
  { id: 'Z01', label: 'Z01 Inb', dotColor: '#c2410c' },
  { id: 'Z02', label: 'Z02 Core', dotColor: '#15803d' },
  { id: 'Z03', label: 'Z03 Out', dotColor: '#0369a1' },
  { id: 'Z04', label: 'Z04 Res', dotColor: '#4d7c0f' },
  { id: 'Z05', label: 'Z05 Adm', dotColor: '#475569' },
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

export const REFERENCE_LAYER_OPTIONS: readonly ToggleOption<keyof VisibilityState>[] = [
  { id: 'grid', label: 'Bay Grid', dotColor: '#475569' },
  { id: 'dimensions', label: 'Dimensions', dotColor: '#0f172a' },
  { id: 'moduleBoundaries', label: 'Bay Borders', dotColor: '#0f766e' },
  { id: 'facilityZones', label: 'Core Zones', dotColor: '#16a34a' },
  { id: 'zoneLabels', label: 'Zone Names', dotColor: '#0369a1' },
  { id: 'exteriorWalls', label: 'Ext Walls', dotColor: '#475569' },
  { id: 'internalPartitions', label: 'Internal Partitions', dotColor: '#d97706' },
  { id: 'roofs', label: 'Roof Planes', dotColor: '#64748b' },
  { id: 'orientationIndicator', label: 'North Rose', dotColor: '#0284c7' },
];

/**
 * Compact top CAD command bar preserving minimal UI chrome while hosting
 * grouped View, Structure, Equipment, Facility (Stage 05.2.1), and Display controls.
 */
export function ViewportToolbar({
  projectBar,
  viewPreset,
  selectedFloor,
  selectedMacroZone = 'ALL_FACILITY',
  zoneVisibility = DEFAULT_ZONE_VISIBILITY,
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
  onSelectMacroZone,
  onToggleZoneVisibility,
  onFitFacility,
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
  onEnterTridentWalk,
  onOpenShowcase,
  mouseControls = DEFAULT_VIEWPORT_MOUSE_CONTROLS,
  onUpdateMouseControls,
  initialOpenMenu = null,
}: ViewportToolbarProps) {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(initialOpenMenu);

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
          <DropdownSection title="Active Core Level">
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
          {onFitFacility && (
            <DropdownItem
              label="Fit Facility (Z01–Z05)"
              onClick={() => {
                onFitFacility();
                closeMenu();
              }}
            />
          )}
          <DropdownItem
            label="Fit Active Core Floor / Section"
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
          {onEnterTridentWalk && (
            <>
              <DropdownDivider />
              <DropdownItem
                label="TRIDENT Walk (Immersive Twin)"
                detail="Street View, Walk, Fly, Robot POV & Tours"
                onClick={() => {
                  onEnterTridentWalk();
                  closeMenu();
                }}
              />
            </>
          )}
          {onUpdateMouseControls && (
            <>
              <DropdownDivider />
              <DropdownSection title="Mouse Controls (Left / Right Click)">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: 10.5, fontWeight: 600 }}>
                    Left Click Action
                    <select
                      aria-label="Engineering Left Click Action"
                      value={mouseControls.engineeringLeft}
                      onChange={(e) =>
                        onUpdateMouseControls({
                          engineeringLeft: e.target.value as ViewportMouseControls['engineeringLeft'],
                        })
                      }
                      style={{ width: '100%', marginTop: 2, fontSize: 11 }}
                    >
                      <option value="orbit">Left-Drag Orbit / Rotate</option>
                      <option value="pan">Left-Drag Pan</option>
                    </select>
                  </label>
                  <label style={{ fontSize: 10.5, fontWeight: 600 }}>
                    Right Click Action
                    <select
                      aria-label="Engineering Right Click Action"
                      value={mouseControls.engineeringRight}
                      onChange={(e) =>
                        onUpdateMouseControls({
                          engineeringRight: e.target.value as ViewportMouseControls['engineeringRight'],
                        })
                      }
                      style={{ width: '100%', marginTop: 2, fontSize: 11 }}
                    >
                      <option value="pan_and_menu">Right-Drag Pan + Context Menu</option>
                      <option value="orbit_and_menu">Right-Drag Orbit + Context Menu</option>
                      <option value="context_menu">Context Menu Only</option>
                    </select>
                  </label>
                </div>
              </DropdownSection>
            </>
          )}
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
              onChange={onChangeFramingMode}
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
          widthPx={318}
          active={layoutEditorOpen || modulesOpen || selectedMacroZone !== 'ALL_FACILITY'}
          badge={selectedMacroZone !== 'ALL_FACILITY' ? selectedMacroZone : undefined}
        >
          {onSelectMacroZone && (
            <>
              <DropdownSection title="Primary Facility Zones (Z01–Z05)">
                <ToggleGroup<MacroZoneSelection>
                  mode="single"
                  columns={2}
                  compact={true}
                  ariaLabel="Primary Facility Zone Selection"
                  options={MACRO_ZONE_SELECT_OPTIONS}
                  value={selectedMacroZone}
                  onChange={(z) => {
                    onSelectMacroZone(z);
                  }}
                />
              </DropdownSection>
              <DropdownDivider />
            </>
          )}

          {onToggleZoneVisibility && (
            <>
              <DropdownSection title="Zone Visibility">
                <ToggleGroup<PrimaryZoneId>
                  mode="multiple"
                  columns={3}
                  compact={true}
                  ariaLabel="Primary Zone Visibility"
                  options={MACRO_ZONE_VIS_OPTIONS}
                  activeIds={zoneVisibility}
                  onToggle={onToggleZoneVisibility}
                />
              </DropdownSection>
              <DropdownDivider />
            </>
          )}

          <DropdownSection title="Envelope & Orientation">
            <DropdownItem
              label="Exterior Walls"
              checked={visibility.exteriorWalls}
              onClick={() => onToggleVisibility('exteriorWalls')}
            />
            <DropdownItem
              label="Internal Partitions (Comparison)"
              checked={visibility.internalPartitions}
              onClick={() => onToggleVisibility('internalPartitions')}
            />
            <DropdownItem
              label="Roof Planes"
              checked={visibility.roofs}
              onClick={() => onToggleVisibility('roofs')}
            />
            <DropdownItem
              label="Orientation Compass (True North)"
              checked={visibility.orientationIndicator}
              onClick={() => onToggleVisibility('orientationIndicator')}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Z01 Inbound Operations (Stage 05.2.2)">
            <DropdownItem
              label="Inbound Docks & Workstations"
              checked={visibility.inboundOperations}
              onClick={() => onToggleVisibility('inboundOperations')}
            />
            <DropdownItem
              label="Material Pathways (A->L00, B->L01, C->L02)"
              checked={visibility.inboundPathways}
              onClick={() => onToggleVisibility('inboundPathways')}
            />
            <DropdownItem
              label="Maintenance Access Envelopes"
              checked={visibility.inboundMaintenanceEnvelopes}
              onClick={() => onToggleVisibility('inboundMaintenanceEnvelopes')}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Z04 Reserve Storage (Stage 05.2.3)">
            <DropdownItem
              label="Reserve Racks, Bulk & Buffers"
              checked={visibility.reserveStorage}
              onClick={() => onToggleVisibility('reserveStorage')}
            />
            <DropdownItem
              label="Forklift / AMR / Pedestrian Lanes"
              checked={visibility.reserveTrafficLanes}
              onClick={() => onToggleVisibility('reserveTrafficLanes')}
            />
            <DropdownItem
              label="Replenishment Links (Z04->L00/L01/L02)"
              checked={visibility.reserveReplenishmentFlows}
              onClick={() => onToggleVisibility('reserveReplenishmentFlows')}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Z03 Outbound Operations (Stage 05.2.4)">
            <DropdownItem
              label="Outbound Streams & Shipping Docks"
              checked={visibility.outboundOperations}
              onClick={() => onToggleVisibility('outboundOperations')}
            />
            <DropdownItem
              label="Fulfillment Flow Lines (L00/L01/L02)"
              checked={visibility.outboundStreams}
              onClick={() => onToggleVisibility('outboundStreams')}
            />
            <DropdownItem
              label="Exception Diversion Pathways"
              checked={visibility.outboundExceptions}
              onClick={() => onToggleVisibility('outboundExceptions')}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Vertical Material Transport (Stage 05.2.5)">
            <DropdownItem
              label="Vertical Lifts, Shafts & Transfers"
              checked={visibility.verticalTransport}
              onClick={() => onToggleVisibility('verticalTransport')}
            />
            <DropdownItem
              label="Lift Maintenance Envelopes"
              checked={visibility.verticalMaintenanceEnvelopes}
              onClick={() => onToggleVisibility('verticalMaintenanceEnvelopes')}
            />
          </DropdownSection>
          <DropdownDivider />

          <DropdownSection title="Planning & Operations">
            {onFitFacility && (
              <DropdownItem
                label="Fit Complete Facility (Z01–Z05)"
                onClick={() => {
                  onFitFacility();
                  closeMenu();
                }}
              />
            )}
            <DropdownItem
              label="Master Facility Layout Editor"
              checked={layoutEditorOpen}
              detail="500k sq ft/floor Z02 zoning architect"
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
              label="Footprint Assumptions & Area Audit"
              detail="Open Inspector Engineering tab"
              onClick={() => {
                onOpenEngineeringTab();
                closeMenu();
              }}
            />
          </DropdownSection>
          <DropdownDivider />
          <DropdownSection title="Z02 Navigation & Zoning Overlay">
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
            <div style={{ marginTop: 6 }}>
              <DropdownItem
                label="Core 3D Zoning Overlay"
                checked={visibility.facilityZones}
                onClick={() => onToggleVisibility('facilityZones')}
              />
              <DropdownItem
                label="Core Zone Borders"
                checked={showZoneBoundaries}
                onClick={onToggleZoneBoundaries}
              />
              <DropdownItem
                label="Core Zone Labels"
                checked={showZoneNames && visibility.zoneLabels}
                onClick={() => {
                  if (!visibility.zoneLabels) {
                    onToggleVisibility('zoneLabels');
                  } else {
                    onToggleZoneNames();
                  }
                }}
              />
            </div>
          </DropdownSection>
        </DropdownMenu>

        <DropdownMenu
          label="Display"
          open={openMenu === 'display'}
          onToggle={() => toggleMenu('display')}
          onClose={closeMenu}
          align="right"
          widthPx={338}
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
          <DropdownSection title="Reference & Building Envelope">
            <ToggleGroup<keyof VisibilityState>
              mode="multiple"
              columns={3}
              compact={true}
              ariaLabel="Reference and Envelope Layer Visibility"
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
        {onOpenShowcase && (
          <button
            type="button"
            className="cad-bar-btn cad-bar-btn-showcase"
            onClick={() => {
              closeMenu();
              onOpenShowcase();
            }}
            title="Open Project TRIDENT Engineering Showcase & Presentation Mode"
          >
            <span>Showcase</span>
          </button>
        )}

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
