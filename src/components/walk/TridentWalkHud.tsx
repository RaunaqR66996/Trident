import { useEffect, useState } from 'react';
import type { MasterFacilityData } from '../../facility/masterFacilityTypes';
import type { AutomationFieldData } from '../../model/automationField';
import type { RendererTelemetrySnapshot } from '../../types/rendering';
import type {
  FloorLevelId,
  ViewportMouseControls,
  WalkLeftClickAction,
  WalkRightClickAction,
} from '../../types/viewport';
import { DEFAULT_VIEWPORT_MOUSE_CONTROLS } from '../../types/viewport';
import type {
  WalkCameraPose,
  WalkFloorVisibilityMode,
  WalkLightingMode,
  WalkNavigationGraph,
  WalkNavigationMode,
  WalkRouteResult,
  WalkSearchItem,
  WalkSettingsState,
  WalkTourDefinition,
  WalkVisualPresetId,
} from '../../walk/tridentWalkTypes';
import { FacilityMinimap } from './FacilityMinimap';
import { FacilitySearchModal } from './FacilitySearchModal';
import { WalkEquipmentCard } from './WalkEquipmentCard';
import { WalkGuidedTourPanel } from './WalkGuidedTourPanel';

interface TridentWalkHudProps {
  walkMode: WalkNavigationMode;
  pose: WalkCameraPose;
  settings: WalkSettingsState;
  telemetry: RendererTelemetrySnapshot;
  masterFacility: MasterFacilityData;
  floorFields: readonly AutomationFieldData[];
  graph: WalkNavigationGraph;
  route: WalkRouteResult | null;
  destinationPos: readonly [number, number, number] | null;
  canStepBack: boolean;
  fullscreenViewport: boolean;
  searchItems: readonly WalkSearchItem[];
  inspectedItem: WalkSearchItem | null;
  tours: readonly WalkTourDefinition[];
  activeTourId: string;
  activeTourWaypointIndex: number;
  tourPlaying: boolean;
  tourSpeed: number;
  onChangeMode: (mode: WalkNavigationMode) => void;
  onSwitchFloor: (floorId: FloorLevelId) => void;
  onStepBack: () => void;
  onResetOrientation: () => void;
  onAdjustZoomFov: (deltaFov: number) => void;
  onUpdateSettings: (patch: Partial<WalkSettingsState>) => void;
  onClickMapNavigate: (worldX: number, worldZ: number, floorId: FloorLevelId) => void;
  onSearchNavigate: (item: WalkSearchItem) => void;
  onSearchShowOnMap: (item: WalkSearchItem) => void;
  onSearchInspect: (item: WalkSearchItem) => void;
  onSearchFitEngineering: (item: WalkSearchItem) => void;
  onIsolate3DItem: (item: WalkSearchItem) => void;
  onOpenDockedInspector: () => void;
  onCloseInspectedItem: () => void;
  onSelectTour: (tourId: string) => void;
  onToggleTourPlay: () => void;
  onStepTourWaypoint: (delta: -1 | 1) => void;
  onChangeTourSpeed: (speed: number) => void;
  onSaveCustomTour: (tour: WalkTourDefinition) => void;
  onDeleteCustomTour: (tourId: string) => void;
  onToggleFullscreen: () => void;
  onExitWalk: () => void;
  mouseControls?: ViewportMouseControls;
  onUpdateMouseControls?: (patch: Partial<ViewportMouseControls>) => void;
  externalSearchNonce?: number;
}

const MODE_OPTIONS: ReadonlyArray<{ id: WalkNavigationMode; label: string }> = [
  { id: 'street_view', label: 'Street View' },
  { id: 'walk', label: 'Walk Mode' },
  { id: 'fly', label: 'Fly Mode' },
  { id: 'robot_pov', label: 'Robot POV' },
  { id: 'guided_tour', label: 'Guided Tour' },
];

/**
 * Minimalist Stage 05.2.11 TRIDENT Walk Overlay HUD.
 * Shown only while TRIDENT Walk is active; exposes only essential mode, floor,
 * location, minimap, search, inspection, tour, and Exit Walk controls.
 */
export function TridentWalkHud({
  walkMode,
  pose,
  settings,
  telemetry,
  masterFacility,
  floorFields,
  graph,
  route,
  destinationPos,
  canStepBack,
  fullscreenViewport,
  searchItems,
  inspectedItem,
  tours,
  activeTourId,
  activeTourWaypointIndex,
  tourPlaying,
  tourSpeed,
  onChangeMode,
  onSwitchFloor,
  onStepBack,
  onResetOrientation,
  onAdjustZoomFov,
  onUpdateSettings,
  onClickMapNavigate,
  onSearchNavigate,
  onSearchShowOnMap,
  onSearchInspect,
  onSearchFitEngineering,
  onIsolate3DItem,
  onOpenDockedInspector,
  onCloseInspectedItem,
  onSelectTour,
  onToggleTourPlay,
  onStepTourWaypoint,
  onChangeTourSpeed,
  onSaveCustomTour,
  onDeleteCustomTour,
  onToggleFullscreen,
  onExitWalk,
  mouseControls = DEFAULT_VIEWPORT_MOUSE_CONTROLS,
  onUpdateMouseControls,
  externalSearchNonce = 0,
}: TridentWalkHudProps) {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (externalSearchNonce > 0) setSearchOpen(true);
  }, [externalSearchNonce]);
  const [mapCollapsed, setMapCollapsed] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const headingDeg =
    ((Math.round((-pose.yawRad * 180) / Math.PI) % 360) + 360) % 360;

  return (
    <>
      {/* Top Minimalist Walk Bar */}
      <header className="bim-panel tw-topbar" aria-label="TRIDENT Walk Controls">
        <div className="tw-topbar-group">
          <span className="cad-project-mark" aria-hidden="true">
            T
          </span>
          <strong style={{ fontSize: 11.5, letterSpacing: '0.04em' }}>
            TRIDENT WALK
          </strong>

          <select
            aria-label="TRIDENT Walk Mode"
            value={walkMode}
            onChange={(e) => onChangeMode(e.target.value as WalkNavigationMode)}
            className="tw-select"
          >
            {MODE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="tw-floor-pills" role="group" aria-label="Walk Floor Selector">
            {(['L00', 'L01', 'L02'] as const).map((fid) => (
              <button
                key={fid}
                type="button"
                className={`mini-btn ${pose.floorId === fid ? 'is-active' : ''}`}
                onClick={() => onSwitchFloor(fid)}
                title={`Switch to ${fid} via modeled personnel stair/elevator`}
              >
                {fid}
              </button>
            ))}
          </div>
        </div>

        <div className="tw-location-pill" title={pose.locationLabel}>
          <span>{pose.locationLabel}</span>
          <span className="mono" style={{ opacity: 0.72 }}>
            {' '}
            · HDG {headingDeg}° · FOV {Math.round(pose.fovDeg)}°
          </span>
        </div>

        <div className="tw-topbar-group">
          <button
            type="button"
            className="cad-bar-btn"
            onClick={() => setSearchOpen(true)}
          >
            Search
          </button>
          <button
            type="button"
            className="cad-bar-btn"
            onClick={onOpenDockedInspector}
          >
            Inspect
          </button>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className={`cad-bar-btn ${settingsOpen ? 'is-active' : ''}`}
              onClick={() => setSettingsOpen((v) => !v)}
            >
              Options
            </button>
            {settingsOpen && (
              <div className="bim-panel tw-settings-popover">
                <div className="cad-menu-heading">Visual Realism Preset</div>
                <select
                  aria-label="Visual Preset"
                  value={settings.visualPreset}
                  onChange={(e) =>
                    onUpdateSettings({
                      visualPreset: e.target.value as WalkVisualPresetId,
                    })
                  }
                  style={{ width: '100%', fontSize: 11, marginBottom: 6 }}
                >
                  <option value="engineering">Engineering (Crisp Linework)</option>
                  <option value="balanced">Balanced (Signage & Lanes)</option>
                  <option value="presentation">Presentation (Depth Fog & Warmth)</option>
                </select>

                <div className="cad-menu-heading">Lighting Mode</div>
                <select
                  aria-label="Lighting Mode"
                  value={settings.lightingMode}
                  onChange={(e) =>
                    onUpdateSettings({
                      lightingMode: e.target.value as WalkLightingMode,
                    })
                  }
                  style={{ width: '100%', fontSize: 11, marginBottom: 6 }}
                >
                  <option value="daylight">Daylight</option>
                  <option value="industrial_artificial">Industrial High-Bay Artificial</option>
                </select>

                <label style={{ fontSize: 10.5, display: 'block', marginBottom: 6 }}>
                  Eye Height: {settings.eyeHeightFt.toFixed(1)} ft
                  <input
                    type="range"
                    min={4.0}
                    max={8.0}
                    step={0.5}
                    value={settings.eyeHeightFt}
                    onChange={(e) =>
                      onUpdateSettings({ eyeHeightFt: Number(e.target.value) })
                    }
                    style={{ width: '100%' }}
                  />
                </label>

                <div className="cad-menu-heading">Floor Visibility Mode</div>
                <select
                  aria-label="Floor Visibility Mode"
                  value={settings.floorVisibilityMode}
                  onChange={(e) => {
                    const mode = e.target.value as WalkFloorVisibilityMode;
                    onUpdateSettings({
                      floorVisibilityMode: mode,
                      floorSpecificRendering: mode === 'current_floor_only',
                    });
                  }}
                  style={{ width: '100%', fontSize: 11, marginBottom: 6 }}
                >
                  <option value="full_facility">Full Facility (All Floors · Default)</option>
                  <option value="current_floor_only">Current Floor Only (Isolated)</option>
                  <option value="transparent_upper">Transparent Upper Floors</option>
                  <option value="structural_view">Structural View (Steel &amp; Slabs)</option>
                  <option value="cutaway_view">Cutaway View (Roof/Walls Open)</option>
                </select>

                <label style={{ fontSize: 10.5, display: 'flex', gap: 5, alignItems: 'center', marginBottom: 6 }}>
                  <input
                    type="checkbox"
                    checked={settings.adaptiveQuality}
                    onChange={(e) =>
                      onUpdateSettings({ adaptiveQuality: e.target.checked })
                    }
                  />
                  Adaptive Quality Optimization
                </label>

                {onUpdateMouseControls && (
                  <>
                    <div className="cad-menu-heading">Mouse Click Options</div>
                    <select
                      aria-label="Walk Left Click Action"
                      value={mouseControls.walkLeft}
                      onChange={(e) =>
                        onUpdateMouseControls({
                          walkLeft: e.target.value as WalkLeftClickAction,
                        })
                      }
                      style={{ width: '100%', fontSize: 10.5, marginBottom: 4 }}
                    >
                      <option value="drag_look">Left-Drag: 360° Look</option>
                      <option value="click_to_move">Left-Click Floor: Move / Jump</option>
                      <option value="inspect_select">Left-Click: Select / Inspect Only</option>
                    </select>
                    <select
                      aria-label="Walk Right Click Action"
                      value={mouseControls.walkRight}
                      onChange={(e) =>
                        onUpdateMouseControls({
                          walkRight: e.target.value as WalkRightClickAction,
                        })
                      }
                      style={{ width: '100%', fontSize: 10.5, marginBottom: 6 }}
                    >
                      <option value="context_menu">Right-Click: Context Menu</option>
                      <option value="drag_look">Right-Drag: 360° Look</option>
                      <option value="step_back">Right-Click: Step Back</option>
                    </select>
                  </>
                )}

                <div
                  className="mono"
                  style={{
                    fontSize: 9.5,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    padding: '4px 6px',
                    borderRadius: 4,
                    color: '#334155',
                  }}
                >
                  Live: {telemetry.fps} FPS ({telemetry.frameTimeMs.toFixed(1)} ms) ·{' '}
                  {telemetry.drawCalls} calls ·{' '}
                  {telemetry.jsHeapUsedMb !== null
                    ? `${telemetry.jsHeapUsedMb} MB`
                    : 'Heap N/A'}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            className="cad-bar-btn"
            onClick={onToggleFullscreen}
          >
            {fullscreenViewport ? 'Exit FS' : 'Fullscreen'}
          </button>
          <button
            type="button"
            className="cad-bar-btn tw-exit-btn"
            onClick={onExitWalk}
            title="Return to Engineering View (Esc)"
          >
            Exit Walk
          </button>
        </div>
      </header>

      {/* Route Unreachable Warning Toast (if triggered) */}
      {route && !route.reachable && route.unreachableReason && (
        <div className="bim-panel tw-route-alert" role="status">
          <strong>Route Unavailable:</strong> {route.unreachableReason}
        </div>
      )}

      {/* Bottom Controls: Street View / Walk Navigation Bar OR Guided Tour Panel */}
      {walkMode === 'guided_tour' ? (
        <WalkGuidedTourPanel
          tours={tours}
          activeTourId={activeTourId}
          activeWaypointIndex={activeTourWaypointIndex}
          playing={tourPlaying}
          speedMultiplier={tourSpeed}
          pose={pose}
          onSelectTour={onSelectTour}
          onTogglePlay={onToggleTourPlay}
          onStepWaypoint={onStepTourWaypoint}
          onChangeSpeed={onChangeTourSpeed}
          onSaveCustomTour={onSaveCustomTour}
          onDeleteCustomTour={onDeleteCustomTour}
          onExitTour={() => onChangeMode('street_view')}
        />
      ) : (
        <div className="bim-panel tw-nav-controls">
          <button
            type="button"
            className="mini-btn"
            disabled={!canStepBack}
            onClick={onStepBack}
          >
            Back
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={onResetOrientation}
          >
            Reset View
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={() => onAdjustZoomFov(-8)}
          >
            Zoom +
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={() => onAdjustZoomFov(8)}
          >
            Zoom -
          </button>
          <span className="tw-controls-hint">
            {walkMode === 'street_view'
              ? `${mouseControls.walkLeft === 'click_to_move' ? 'Left-Click Move' : 'Left-Drag 360°'} · ${mouseControls.walkRight === 'context_menu' ? 'Right-Click Menu' : mouseControls.walkRight === 'step_back' ? 'Right-Click Back' : 'Right-Drag 360°'} · Scroll FOV`
              : walkMode === 'fly'
                ? 'WASD Move · E/Q Altitude · Shift Fast · Drag Look · Right-Click Options'
                : `${mouseControls.walkLeft === 'click_to_move' ? 'WASD / Left-Click Move' : 'WASD Walk · Drag Look'} · Right-Click ${mouseControls.walkRight === 'step_back' ? 'Back' : 'Options'}`}
          </span>
        </div>
      )}

      {/* Interactive Collapsible Facility Minimap / Full Map */}
      <FacilityMinimap
        masterFacility={masterFacility}
        floorFields={floorFields}
        graph={graph}
        pose={pose}
        route={route}
        destinationPos={destinationPos}
        collapsed={mapCollapsed}
        expanded={mapExpanded}
        onToggleCollapsed={() => setMapCollapsed((v) => !v)}
        onToggleExpanded={() => setMapExpanded((v) => !v)}
        onClickMapNavigate={onClickMapNavigate}
      />

      {/* Contextual Equipment Card */}
      {inspectedItem && (
        <WalkEquipmentCard
          item={inspectedItem}
          onIsolate3D={onIsolate3DItem}
          onOpenDockedInspector={onOpenDockedInspector}
          onNavigateTo={onSearchNavigate}
          onClose={onCloseInspectedItem}
        />
      )}

      {/* Universal Facility Search Modal */}
      <FacilitySearchModal
        open={searchOpen}
        items={searchItems}
        onNavigateTo={(item) => {
          onSearchNavigate(item);
          setSearchOpen(false);
        }}
        onShowOnMap={(item) => {
          onSearchShowOnMap(item);
          setMapCollapsed(false);
          setMapExpanded(true);
          setSearchOpen(false);
        }}
        onInspectEquipment={(item) => {
          onSearchInspect(item);
          setSearchOpen(false);
        }}
        onFitInEngineering={(item) => {
          onSearchFitEngineering(item);
          setSearchOpen(false);
        }}
        onClose={() => setSearchOpen(false)}
      />
    </>
  );
}
