import { useState } from 'react';
import type {
  WalkCameraPose,
  WalkTourDefinition,
  WalkTourWaypoint,
} from '../../walk/tridentWalkTypes';

interface WalkGuidedTourPanelProps {
  tours: readonly WalkTourDefinition[];
  activeTourId: string;
  activeWaypointIndex: number;
  playing: boolean;
  speedMultiplier: number;
  pose: WalkCameraPose;
  onSelectTour: (tourId: string) => void;
  onTogglePlay: () => void;
  onStepWaypoint: (delta: -1 | 1) => void;
  onChangeSpeed: (speed: number) => void;
  onSaveCustomTour: (tour: WalkTourDefinition) => void;
  onDeleteCustomTour: (tourId: string) => void;
  onExitTour: () => void;
}

/**
 * Compact bottom Tour Controller supporting all 9 predefined operational journeys
 * plus interactive creation/editing of custom waypoint tours.
 */
export function WalkGuidedTourPanel({
  tours,
  activeTourId,
  activeWaypointIndex,
  playing,
  speedMultiplier,
  pose,
  onSelectTour,
  onTogglePlay,
  onStepWaypoint,
  onChangeSpeed,
  onSaveCustomTour,
  onDeleteCustomTour,
  onExitTour,
}: WalkGuidedTourPanelProps) {
  const [editingCustom, setEditingCustom] = useState(false);
  const [draftTitle, setDraftTitle] = useState('Custom Engineering Review');
  const [draftCaption, setDraftCaption] = useState('Field observation checkpoint');
  const [draftWaypoints, setDraftWaypoints] = useState<WalkTourWaypoint[]>([]);

  const activeTour = tours.find((t) => t.id === activeTourId) ?? tours[0];
  const currentWp =
    activeTour?.waypoints[
      Math.max(0, Math.min(activeWaypointIndex, (activeTour?.waypoints.length ?? 1) - 1))
    ];

  const handleCaptureStop = () => {
    const idx = draftWaypoints.length + 1;
    setDraftWaypoints((prev) => [
      ...prev,
      {
        id: `custom-wp-${Date.now()}-${idx}`,
        title: `Stop ${idx}: ${pose.locationLabel}`,
        caption: draftCaption || pose.locationLabel,
        worldPos: [pose.x, pose.y, pose.z],
        floorId: pose.floorId,
        nodeId: pose.activeNodeId,
        yawRad: pose.yawRad,
        pitchRad: pose.pitchRad,
        dwellSec: 5,
        highlightSearchId: null,
      },
    ]);
  };

  const handleCommitCustom = () => {
    if (draftWaypoints.length === 0) return;
    const customTour: WalkTourDefinition = {
      id: `custom-${Date.now()}`,
      title: draftTitle.trim() || 'Custom Facility Tour',
      description: `User-authored ${draftWaypoints.length}-stop route across TRIDENT zones.`,
      isCustom: true,
      recommendedMode: 'guided_tour',
      estimatedDurationSec: draftWaypoints.reduce((s, w) => s + w.dwellSec + 3, 0),
      waypoints: draftWaypoints,
    };
    onSaveCustomTour(customTour);
    setDraftWaypoints([]);
    setEditingCustom(false);
    onSelectTour(customTour.id);
  };

  return (
    <div className="bim-panel tw-tour-bar" aria-label="Guided Facility Tour Controls">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <select
          aria-label="Select Guided Tour"
          value={activeTour?.id ?? ''}
          onChange={(e) => onSelectTour(e.target.value)}
          style={{ fontSize: 11, fontWeight: 600, padding: '3px 6px', borderRadius: 5 }}
        >
          {tours.map((t) => (
            <option key={t.id} value={t.id}>
              {t.isCustom ? `[Custom] ${t.title}` : t.title} (~{t.estimatedDurationSec}s)
            </option>
          ))}
        </select>

        <button type="button" className="mini-btn" onClick={() => onStepWaypoint(-1)}>
          Prev
        </button>
        <button
          type="button"
          className={`mini-btn ${playing ? 'is-active' : ''}`}
          onClick={onTogglePlay}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="mini-btn" onClick={() => onStepWaypoint(1)}>
          Next
        </button>

        <select
          aria-label="Tour Speed"
          value={speedMultiplier}
          onChange={(e) => onChangeSpeed(Number(e.target.value))}
          style={{ fontSize: 10.5, padding: '2px 5px', borderRadius: 5 }}
        >
          <option value={0.5}>0.5×</option>
          <option value={1}>1.0×</option>
          <option value={1.5}>1.5×</option>
          <option value={2.5}>2.5×</option>
        </select>

        <button
          type="button"
          className="mini-btn"
          onClick={() => setEditingCustom((v) => !v)}
        >
          {editingCustom ? 'Cancel Custom' : '+ Custom Tour'}
        </button>

        {activeTour?.isCustom && (
          <button
            type="button"
            className="mini-btn"
            onClick={() => onDeleteCustomTour(activeTour.id)}
          >
            Delete
          </button>
        )}

        <button type="button" className="mini-btn" onClick={onExitTour}>
          Exit Tour
        </button>
      </div>

      {currentWp && !editingCustom && (
        <div style={{ marginTop: 6, fontSize: 11, color: '#1e293b' }}>
          <strong>
            Stop {activeWaypointIndex + 1}/{activeTour?.waypoints.length ?? 1} ({currentWp.floorId}):{' '}
            {currentWp.title}
          </strong>{' '}
          — <span style={{ color: '#475569' }}>{currentWp.caption}</span>
        </div>
      )}

      {editingCustom && (
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Tour Title"
              style={{ fontSize: 11, padding: '3px 6px', flex: '1 1 140px' }}
            />
            <input
              type="text"
              value={draftCaption}
              onChange={(e) => setDraftCaption(e.target.value)}
              placeholder="Stop Caption"
              style={{ fontSize: 11, padding: '3px 6px', flex: '1 1 180px' }}
            />
            <button type="button" className="mini-btn" onClick={handleCaptureStop}>
              + Capture Stop ({draftWaypoints.length})
            </button>
            <button
              type="button"
              className="mini-btn"
              disabled={draftWaypoints.length === 0}
              onClick={handleCommitCustom}
            >
              Save Tour
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
