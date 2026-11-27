import { useEffect, useRef } from 'react';
import type { FloorLevelId, SelectedFloor } from '../../types/viewport';
import type { WalkNavigationMode } from '../../walk/tridentWalkTypes';

interface ViewportContextMenuProps {
  position: { x: number; y: number } | null;
  walkMode: WalkNavigationMode;
  selectedFloor: SelectedFloor;
  walkFloorId: FloorLevelId;
  fullscreenViewport: boolean;
  onClose: () => void;
  // Engineering actions
  onFitFacility: () => void;
  onFitSection: () => void;
  onResetView: () => void;
  onSelectFloor: (floor: SelectedFloor) => void;
  onEnterWalk: (mode: WalkNavigationMode) => void;
  // Walk actions
  onWalkStepBack: () => void;
  onWalkResetOrientation: () => void;
  onWalkChangeMode: (mode: WalkNavigationMode) => void;
  onWalkSwitchFloor: (floor: FloorLevelId) => void;
  onWalkOpenSearch: () => void;
  onExitWalk: () => void;
  // Shared
  onOpenInspector: () => void;
  onToggleFullscreen: () => void;
}

/**
 * Contextual right-click viewport menu providing fast Engineering & TRIDENT Walk commands.
 */
export function ViewportContextMenu({
  position,
  walkMode,
  selectedFloor,
  walkFloorId,
  fullscreenViewport,
  onClose,
  onFitFacility,
  onFitSection,
  onResetView,
  onSelectFloor,
  onEnterWalk,
  onWalkStepBack,
  onWalkResetOrientation,
  onWalkChangeMode,
  onWalkSwitchFloor,
  onWalkOpenSearch,
  onExitWalk,
  onOpenInspector,
  onToggleFullscreen,
}: ViewportContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!position) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [position, onClose]);

  if (!position) return null;

  const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 760;
  const clampedLeft = Math.max(8, Math.min(position.x, winW - 236));
  const clampedTop = Math.max(8, Math.min(position.y, winH - 340));
  const isWalk = walkMode !== 'engineering';

  const run = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className="bim-panel tw-context-menu"
      style={{ left: clampedLeft, top: clampedTop }}
      role="menu"
      aria-label="Viewport Context Menu"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="cad-menu-heading">
        {isWalk ? 'TRIDENT WALK · QUICK ACTIONS' : 'ENGINEERING VIEWPORT'}
      </div>

      {!isWalk ? (
        <>
          <button type="button" className="cad-menu-item" onClick={() => run(onFitFacility)}>
            Fit Complete Facility (Z01–Z05)
          </button>
          <button type="button" className="cad-menu-item" onClick={() => run(onFitSection)}>
            Fit Active Floor / Section
          </button>
          <button type="button" className="cad-menu-item" onClick={() => run(onResetView)}>
            Reset View &amp; Clipping
          </button>
          <div className="cad-menu-divider" />
          <div className="cad-menu-heading">Switch Core Floor</div>
          <div style={{ display: 'flex', gap: 4, padding: '2px 4px 4px' }}>
            {(['ALL', 'L00', 'L01', 'L02'] as const).map((fid) => (
              <button
                key={fid}
                type="button"
                className={`mini-btn ${selectedFloor === fid ? 'is-active' : ''}`}
                onClick={() => run(() => onSelectFloor(fid))}
              >
                {fid}
              </button>
            ))}
          </div>
          <div className="cad-menu-divider" />
          <button
            type="button"
            className="cad-menu-item is-active"
            onClick={() => run(() => onEnterWalk('street_view'))}
          >
            Enter TRIDENT Walk (Street View)
          </button>
          <button
            type="button"
            className="cad-menu-item"
            onClick={() => run(() => onEnterWalk('walk'))}
          >
            Enter TRIDENT Walk (First-Person)
          </button>
        </>
      ) : (
        <>
          <button type="button" className="cad-menu-item" onClick={() => run(onWalkStepBack)}>
            Step Back to Previous Node
          </button>
          <button
            type="button"
            className="cad-menu-item"
            onClick={() => run(onWalkResetOrientation)}
          >
            Reset Camera Orientation
          </button>
          <button type="button" className="cad-menu-item" onClick={() => run(onWalkOpenSearch)}>
            Search Location / Equipment...
          </button>
          <div className="cad-menu-divider" />
          <div className="cad-menu-heading">Navigation Mode &amp; Floor</div>
          <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', padding: '2px 4px 4px' }}>
            {(
              [
                ['street_view', 'Street'],
                ['walk', 'Walk'],
                ['fly', 'Fly'],
                ['robot_pov', 'Robot'],
                ['guided_tour', 'Tour'],
              ] as const
            ).map(([mId, lbl]) => (
              <button
                key={mId}
                type="button"
                className={`mini-btn ${walkMode === mId ? 'is-active' : ''}`}
                onClick={() => run(() => onWalkChangeMode(mId))}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 4, padding: '0 4px 4px' }}>
            {(['L00', 'L01', 'L02'] as const).map((fid) => (
              <button
                key={fid}
                type="button"
                className={`mini-btn ${walkFloorId === fid ? 'is-active' : ''}`}
                onClick={() => run(() => onWalkSwitchFloor(fid))}
              >
                {fid}
              </button>
            ))}
          </div>
          <div className="cad-menu-divider" />
          <button type="button" className="cad-menu-item" onClick={() => run(onExitWalk)}>
            Exit TRIDENT Walk (Esc)
          </button>
        </>
      )}

      <div className="cad-menu-divider" />
      <button type="button" className="cad-menu-item" onClick={() => run(onOpenInspector)}>
        Open Docked Inspector
      </button>
      <button type="button" className="cad-menu-item" onClick={() => run(onToggleFullscreen)}>
        {fullscreenViewport ? 'Exit Fullscreen (F)' : 'Fullscreen Viewport (F)'}
      </button>
    </div>
  );
}
