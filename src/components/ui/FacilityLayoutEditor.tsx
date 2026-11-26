import { useEffect, useState } from 'react';
import type { FloorLevelId } from '../../types/viewport';
import {
  FACILITY_ZONE_TYPE_META,
  getAllowedZoneTypesForFloor,
} from '../../zoning/facilityZoningDefaults';
import {
  combineAdjacentBaysIntoZone,
  deserializeZoningConfig,
  removeZone,
  serializeZoningConfig,
  subdivideZone,
  updateZoneDefinition,
} from '../../zoning/facilityZoningEngine';
import type {
  FacilityZoneType,
  MasterFacilityZoningConfig,
  MasterZoningAnalysis,
  SavedZoningPreset,
} from '../../zoning/facilityZoningTypes';
import { MetricCard, MetricGrid } from './SidebarPrimitives';

interface FacilityLayoutEditorProps {
  open: boolean;
  zoningConfig: MasterFacilityZoningConfig;
  zoningAnalysis: MasterZoningAnalysis;
  activeFloorId: FloorLevelId;
  selectedZoneId: string | null;
  showZoneBoundaries: boolean;
  showZoneNames: boolean;
  show3DOverlay: boolean;
  savedPresets: readonly SavedZoningPreset[];
  onChangeFloor: (floorId: FloorLevelId) => void;
  onSelectZone: (zoneId: string | null) => void;
  onUpdateConfig: (next: MasterFacilityZoningConfig) => void;
  onResetDefaults: () => void;
  onToggleBoundaries: () => void;
  onToggleNames: () => void;
  onToggle3DOverlay: () => void;
  onSavePreset: (name: string) => void;
  onRestorePreset: (presetId: string) => void;
  onDeletePreset: (presetId: string) => void;
  onClose: () => void;
}

const ALL_BAYS_50: readonly { id: string; col: number; row: number }[] = Array.from(
  { length: 50 },
  (_, idx) => ({
    id: `M${String(idx + 1).padStart(2, '0')}`,
    col: idx % 10,
    row: Math.floor(idx / 10),
  }),
);

const FLOOR_TITLES: Record<FloorLevelId, string> = {
  L00: 'L00 · Ground (Pallet + Docks)',
  L01: 'L01 · Level 01 (Case Fulfillment)',
  L02: 'L02 · Level 02 (Each Fulfillment)',
};

export function FacilityLayoutEditor({
  open,
  zoningConfig,
  zoningAnalysis,
  activeFloorId,
  selectedZoneId,
  showZoneBoundaries,
  showZoneNames,
  show3DOverlay,
  savedPresets,
  onChangeFloor,
  onSelectZone,
  onUpdateConfig,
  onResetDefaults,
  onToggleBoundaries,
  onToggleNames,
  onToggle3DOverlay,
  onSavePreset,
  onRestorePreset,
  onDeletePreset,
  onClose,
}: FacilityLayoutEditorProps) {
  const [editorMode, setEditorMode] = useState<'inspect' | 'bays'>('inspect');
  const [selectedBayIds, setSelectedBayIds] = useState<string[]>([]);
  const [assignType, setAssignType] = useState<FacilityZoneType>('automated_rack_storage');
  const [assignCustomName, setAssignCustomName] = useState('');
  const [subdivideAxis, setSubdivideAxis] = useState<'vertical' | 'horizontal'>('vertical');
  const [subdividePct, setSubdividePct] = useState(50);
  const [subdivideSecondType, setSubdivideSecondType] = useState<FacilityZoneType>('inbound_staging');
  const [presetNameInput, setPresetNameInput] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [showJsonBox, setShowJsonBox] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const floorPlan = zoningConfig.floors[activeFloorId];
  const floorAnalysis = zoningAnalysis.floors[activeFloorId];
  const allowedTypes = getAllowedZoneTypesForFloor(activeFloorId);
  const selectedZone =
    floorPlan.zones.find((z) => z.id === selectedZoneId) ?? floorPlan.zones[0] ?? null;
  const selectedImpact = selectedZone ? floorAnalysis.zoneImpactById.get(selectedZone.id) : undefined;

  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<FacilityZoneType>('automated_rack_storage');
  const [editX, setEditX] = useState(0);
  const [editY, setEditY] = useState(0);
  const [editW, setEditW] = useState(100);
  const [editD, setEditD] = useState(100);

  useEffect(() => {
    if (!selectedZone) return;
    setEditName(selectedZone.name);
    setEditType(selectedZone.zoneType);
    setEditX(selectedZone.rect.minX);
    setEditY(selectedZone.rect.minY);
    setEditW(selectedZone.rect.maxX - selectedZone.rect.minX);
    setEditD(selectedZone.rect.maxY - selectedZone.rect.minY);
  }, [selectedZone?.id, selectedZone?.name, selectedZone?.zoneType, selectedZone?.rect.minX, selectedZone?.rect.minY, selectedZone?.rect.maxX, selectedZone?.rect.maxY]);

  if (!open) {
    return null;
  }

  const toggleBaySelection = (bayId: string) => {
    setSelectedBayIds((prev) =>
      prev.includes(bayId) ? prev.filter((id) => id !== bayId) : [...prev, bayId],
    );
  };

  const handleApplyBayAssign = () => {
    const res = combineAdjacentBaysIntoZone(
      zoningConfig,
      activeFloorId,
      selectedBayIds,
      assignType,
      assignCustomName || undefined,
    );
    if (!res.ok) {
      setStatusMsg({ kind: 'err', text: res.error ?? 'Could not assign bay zone.' });
      return;
    }
    onUpdateConfig(res.config);
    if (res.createdOrUpdatedZoneId) {
      onSelectZone(res.createdOrUpdatedZoneId);
    }
    setSelectedBayIds([]);
    setAssignCustomName('');
    setStatusMsg({
      kind: 'ok',
      text: `Assigned ${selectedBayIds.length} bay(s) on ${activeFloorId} without overlap.`,
    });
  };

  const handleSaveZoneEdits = () => {
    if (!selectedZone) return;
    const res = updateZoneDefinition(zoningConfig, activeFloorId, selectedZone.id, {
      name: editName,
      zoneType: editType,
      rect: {
        minX: editX,
        minY: editY,
        maxX: editX + editW,
        maxY: editY + editD,
      },
    });
    if (!res.ok) {
      setStatusMsg({ kind: 'err', text: res.error ?? 'Zone update rejected.' });
      return;
    }
    onUpdateConfig(res.config);
    setStatusMsg({ kind: 'ok', text: `Updated "${editName || selectedZone.name}".` });
  };

  const handleSubdivideSelected = () => {
    if (!selectedZone) return;
    const res = subdivideZone(
      zoningConfig,
      activeFloorId,
      selectedZone.id,
      subdivideAxis,
      subdividePct,
      subdivideSecondType,
    );
    if (!res.ok) {
      setStatusMsg({ kind: 'err', text: res.error ?? 'Could not subdivide zone.' });
      return;
    }
    onUpdateConfig(res.config);
    if (res.createdOrUpdatedZoneId) {
      onSelectZone(res.createdOrUpdatedZoneId);
    }
    setStatusMsg({ kind: 'ok', text: `Subdivided zone along ${subdivideAxis} axis.` });
  };

  const handleDeleteSelected = () => {
    if (!selectedZone) return;
    const res = removeZone(zoningConfig, activeFloorId, selectedZone.id);
    if (res.ok) {
      onUpdateConfig(res.config);
      onSelectZone(null);
      setStatusMsg({
        kind: 'ok',
        text: `Removed "${selectedZone.name}" — area returned to Unallocated Floor Space.`,
      });
    }
  };

  const handleImportJson = () => {
    const res = deserializeZoningConfig(jsonText);
    if (!res.ok) {
      setStatusMsg({ kind: 'err', text: res.error ?? 'Invalid JSON layout.' });
      return;
    }
    onUpdateConfig(res.config);
    setShowJsonBox(false);
    setStatusMsg({ kind: 'ok', text: 'Restored 3-level zoning configuration from JSON.' });
  };

  return (
    <div className="layout-editor-backdrop" role="dialog" aria-modal="true" aria-label="Facility Layout Editor">
      <div className="bim-panel layout-editor-shell">
        <div className="layout-editor-topbar">
          <div>
            <span className="eyebrow">PHASE 02 · STAGE 05.0 MASTER FACILITY ZONING</span>
            <h2 className="drawer-title">Facility Layout Editor &amp; Engineering Area Schedule</h2>
          </div>

          <div className="layout-topbar-controls">
            <div className="layout-floor-pills" role="group" aria-label="Floor Selector">
              {(['L00', 'L01', 'L02'] as const).map((fid) => (
                <button
                  key={fid}
                  type="button"
                  className={`mini-btn ${activeFloorId === fid ? 'primary' : ''}`}
                  onClick={() => {
                    onChangeFloor(fid);
                    setSelectedBayIds([]);
                    setStatusMsg(null);
                  }}
                >
                  {FLOOR_TITLES[fid]}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`mini-btn ${showZoneBoundaries ? 'primary' : ''}`}
              onClick={onToggleBoundaries}
            >
              Boundaries
            </button>
            <button
              type="button"
              className={`mini-btn ${showZoneNames ? 'primary' : ''}`}
              onClick={onToggleNames}
            >
              Zone Names
            </button>
            <button
              type="button"
              className={`mini-btn ${show3DOverlay ? 'primary' : ''}`}
              onClick={onToggle3DOverlay}
            >
              3D Overlay
            </button>
            <button type="button" className="mini-btn" onClick={onResetDefaults}>
              Reset Defaults
            </button>
            <button type="button" className="mini-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="layout-editor-body">
          {/* Left Canvas Column: 2D Architectural Plan + Summary KPIs + Engineering Area Schedule */}
          <div className="layout-main-col">
            <div className="layout-plan-toolbar">
              <div className="layout-mode-pills">
                <button
                  type="button"
                  className={`mini-btn ${editorMode === 'inspect' ? 'primary' : ''}`}
                  onClick={() => setEditorMode('inspect')}
                >
                  Inspect / Edit Zones
                </button>
                <button
                  type="button"
                  className={`mini-btn ${editorMode === 'bays' ? 'primary' : ''}`}
                  onClick={() => setEditorMode('bays')}
                >
                  Select &amp; Combine Structural Bays
                </button>
              </div>
              <div className="layout-validation-strip">
                <span
                  className={`val-pill ${floorAnalysis.validation.areaExact500k ? 'ok' : 'warn'}`}
                >
                  Area: {floorAnalysis.totalScheduleAreaSqFt.toLocaleString()} / 500,000 sq ft
                </span>
                <span
                  className={`val-pill ${floorAnalysis.validation.robotHighwayContinuous ? 'ok' : 'warn'}`}
                >
                  Highways: {floorAnalysis.validation.robotHighwayContinuous ? 'Continuous' : 'Gap'}
                </span>
                <span
                  className={`val-pill ${floorAnalysis.validation.pedestrianRobotSeparated ? 'ok' : 'warn'}`}
                >
                  Ped/AMR Sep: {floorAnalysis.validation.pedestrianRobotSeparated ? 'Isolated' : 'Conflict'}
                </span>
              </div>
            </div>

            <div className="layout-svg-wrap">
              <svg
                viewBox="-22 -24 1044 548"
                className="layout-plan-svg"
                aria-label={`${activeFloorId} 1000 by 500 ft Master Floor Plan`}
              >
                <rect x="0" y="0" width="1000" height="500" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />

                {/* Zones */}
                {floorPlan.zones.map((zone) => {
                  const meta = FACILITY_ZONE_TYPE_META[zone.zoneType];
                  const w = zone.rect.maxX - zone.rect.minX;
                  const h = zone.rect.maxY - zone.rect.minY;
                  const cx = zone.rect.minX + w / 2;
                  const cy = zone.rect.minY + h / 2;
                  const isSelected = selectedZone?.id === zone.id;
                  const areaSqFt = Math.round(w * h);

                  return (
                    <g
                      key={zone.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setEditorMode('inspect');
                        onSelectZone(zone.id);
                      }}
                    >
                      <rect
                        x={zone.rect.minX}
                        y={zone.rect.minY}
                        width={w}
                        height={h}
                        fill={meta.fillColor}
                        fillOpacity={isSelected ? 0.92 : 0.72}
                        stroke={showZoneBoundaries || isSelected ? (isSelected ? '#0f172a' : meta.strokeColor) : 'none'}
                        strokeWidth={isSelected ? 3 : 1.2}
                      />
                      {showZoneNames && w >= 40 && h >= 18 && (
                        <>
                          <text
                            x={cx}
                            y={h >= 34 ? cy - 4 : cy + 3}
                            textAnchor="middle"
                            fontSize={w >= 110 && h >= 42 ? 10.5 : 8}
                            fontWeight="700"
                            fill="#0f172a"
                          >
                            {w >= 95 ? zone.name.slice(0, 26) : meta.shortCode}
                          </text>
                          {h >= 34 && (
                            <text
                              x={cx}
                              y={cy + 9}
                              textAnchor="middle"
                              fontSize="8"
                              fontWeight="600"
                              fill={meta.strokeColor}
                            >
                              {meta.shortCode} · {areaSqFt.toLocaleString()} sf
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                })}

                {/* 10×5 Structural Bay Overlay Grid */}
                {ALL_BAYS_50.map((bay) => {
                  const bx = bay.col * 100;
                  const by = bay.row * 100;
                  const baySelected = selectedBayIds.includes(bay.id);
                  return (
                    <g key={bay.id}>
                      <rect
                        x={bx}
                        y={by}
                        width={100}
                        height={100}
                        fill={baySelected ? '#0284c7' : 'transparent'}
                        fillOpacity={baySelected ? 0.24 : 0}
                        stroke={baySelected ? '#0284c7' : '#64748b'}
                        strokeWidth={baySelected ? 2.5 : 0.6}
                        strokeDasharray={baySelected ? undefined : '4 4'}
                        style={{ pointerEvents: editorMode === 'bays' ? 'all' : 'none', cursor: 'pointer' }}
                        onClick={() => toggleBaySelection(bay.id)}
                      />
                      <text
                        x={bx + 6}
                        y={by + 13}
                        fontSize="8.5"
                        fontWeight="700"
                        fill={baySelected ? '#0369a1' : '#475569'}
                        style={{ pointerEvents: 'none' }}
                      >
                        {bay.id}
                      </text>
                    </g>
                  );
                })}

                {/* 66 Structural Column Markers */}
                {Array.from({ length: 6 }, (_, r) =>
                  Array.from({ length: 11 }, (__, c) => (
                    <rect
                      key={`col-${r}-${c}`}
                      x={c * 100 - 2.5}
                      y={r * 100 - 2.5}
                      width="5"
                      height="5"
                      fill="#1e293b"
                      style={{ pointerEvents: 'none' }}
                    />
                  )),
                )}

                {/* Exterior Plan Dimension Annotations */}
                <text x="500" y="-8" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
                  NORTH PERIMETER — 1,000 ft (Sections A–E · 10 Bays × 100 ft)
                </text>
                <text x="500" y="518" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
                  SOUTH PERIMETER — 500 ft N-S Span · 50 Structural Bays ({activeFloorId})
                </text>
              </svg>
            </div>

            <MetricGrid>
              <MetricCard
                label={`${activeFloorId} Gross / Schedule Total`}
                value={`${floorAnalysis.totalScheduleAreaSqFt.toLocaleString()} sq ft`}
                description={`Allocated zones ${floorAnalysis.allocatedZoneAreaSqFt.toLocaleString()} · Cols ${floorAnalysis.structuralReservedSqFt.toLocaleString()} · Unallocated ${floorAnalysis.unallocatedAreaSqFt.toLocaleString()} sq ft`}
                tone={floorAnalysis.validation.areaExact500k ? 'ok' : 'warn'}
              />
              <MetricCard
                label="Recalculated Rack Positions"
                value={`${floorAnalysis.recalculatedAvailableRackPositions.toLocaleString()} slots`}
                description={`Inside ${floorAnalysis.storageZoneGrossSqFt.toLocaleString()} sq ft Automated Storage (post aisle/pillar/turning clearance)`}
              />
            </MetricGrid>

            <div className="layout-schedule-card">
              <div className="module-detail-head" style={{ marginBottom: 6 }}>
                <h3 className="section-heading" style={{ margin: 0 }}>
                  {activeFloorId} Engineering Area Schedule (Mutually Exclusive)
                </h3>
                <span className="disclaimer-note mono">Sum = 500,000 sq ft</span>
              </div>
              <table className="opt-table mono layout-schedule-table">
                <thead>
                  <tr>
                    <th>Code · Allocation Category</th>
                    <th>Zones</th>
                    <th>Gross Rect</th>
                    <th>Net Schedule</th>
                    <th>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {floorAnalysis.scheduleRows.map((row) => (
                    <tr key={row.key}>
                      <td>
                        <span
                          className="swatch"
                          style={{ backgroundColor: row.color, marginRight: 6 }}
                        />
                        {row.shortCode} · {row.label}
                      </td>
                      <td>{row.zoneCount || '—'}</td>
                      <td>{row.grossAreaSqFt.toLocaleString()} sf</td>
                      <td>{row.scheduleAreaSqFt.toLocaleString()} sf</td>
                      <td>{row.pctOfFloor.toFixed(2)}%</td>
                    </tr>
                  ))}
                  <tr className="layout-total-row">
                    <td>TOTAL FLOOR AREA ({activeFloorId})</td>
                    <td>{floorPlan.zones.length}</td>
                    <td>—</td>
                    <td>{floorAnalysis.totalScheduleAreaSqFt.toLocaleString()} sf</td>
                    <td>100.00%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Inspector & Editing Controls Column */}
          <div className="layout-side-col">
            {statusMsg && (
              <div className={`val-pill rs-status-banner ${statusMsg.kind === 'ok' ? 'ok' : 'warn'}`}>
                {statusMsg.text}
              </div>
            )}

            {floorAnalysis.validation.disconnectedRobotZones.length > 0 && (
              <div className="rs-disclaimer-box">
                <strong>Highway Warning:</strong>{' '}
                {floorAnalysis.validation.disconnectedRobotZones.join('; ')}
              </div>
            )}
            {floorAnalysis.validation.separationViolations.length > 0 && (
              <div className="rs-disclaimer-box">
                <strong>Separation Alert:</strong>{' '}
                {floorAnalysis.validation.separationViolations.join('; ')}
              </div>
            )}

            {/* Bay Selection & Merge Card */}
            <div className="rs-section">
              <div className="rs-section-toggle" style={{ cursor: 'default' }}>
                <span className="rs-section-title">Structural Bay Assign &amp; Combine</span>
                <span className="rs-section-badge mono">{selectedBayIds.length} bays</span>
              </div>
              <div className="rs-section-body">
                <p className="disclaimer-note" style={{ margin: 0 }}>
                  Switch to <strong>Select &amp; Combine Structural Bays</strong> mode and click
                  contiguous bays on the floor plan (e.g. M12 + M13 + M22 + M23) to assign or merge.
                </p>
                {selectedBayIds.length > 0 && (
                  <div className="neighbor-chips">
                    {selectedBayIds.map((bid) => (
                      <button
                        key={bid}
                        type="button"
                        className="neighbor-chip"
                        onClick={() => toggleBaySelection(bid)}
                      >
                        {bid} ×
                      </button>
                    ))}
                  </div>
                )}
                <div className="rs-input-grid" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
                  <label className="param-field">
                    <span>Target Operational Zone Type</span>
                    <select
                      className="text-input"
                      value={assignType}
                      onChange={(e) => setAssignType(e.target.value as FacilityZoneType)}
                    >
                      {allowedTypes.map((t) => (
                        <option key={t} value={t}>
                          {FACILITY_ZONE_TYPE_META[t].shortCode} · {FACILITY_ZONE_TYPE_META[t].label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="param-field">
                    <span>Custom Zone Name (Optional)</span>
                    <input
                      type="text"
                      className="text-input"
                      placeholder="Auto-named from zone & bays"
                      value={assignCustomName}
                      onChange={(e) => setAssignCustomName(e.target.value)}
                    />
                  </label>
                </div>
                <div className="rs-btn-grid">
                  <button
                    type="button"
                    className="rs-btn is-active"
                    disabled={selectedBayIds.length === 0}
                    onClick={handleApplyBayAssign}
                  >
                    {selectedBayIds.length > 1 ? 'Combine Selected Bays' : 'Assign Selected Bay'}
                  </button>
                  <button
                    type="button"
                    className="rs-btn"
                    disabled={selectedBayIds.length === 0}
                    onClick={() => setSelectedBayIds([])}
                  >
                    Clear Bay Selection
                  </button>
                </div>
              </div>
            </div>

            {/* Selected Zone Properties, Subdivide & Affected Nodes */}
            {selectedZone && (
              <div className="rs-section">
                <div className="rs-section-toggle" style={{ cursor: 'default' }}>
                  <span className="rs-section-title">Selected Zone Inspector</span>
                  <span className="rs-section-badge mono">
                    {FACILITY_ZONE_TYPE_META[selectedZone.zoneType].shortCode}
                  </span>
                </div>
                <div className="rs-section-body">
                  <label className="param-field">
                    <span>Zone Name</span>
                    <input
                      type="text"
                      className="text-input"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </label>
                  <label className="param-field">
                    <span>Zone Type ({activeFloorId})</span>
                    <select
                      className="text-input"
                      value={editType}
                      onChange={(e) => setEditType(e.target.value as FacilityZoneType)}
                    >
                      {allowedTypes.map((t) => (
                        <option key={t} value={t}>
                          {FACILITY_ZONE_TYPE_META[t].shortCode} · {FACILITY_ZONE_TYPE_META[t].label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="rs-input-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                    <label className="param-field">
                      <span>Origin X (ft)</span>
                      <input type="number" step={5} min={0} max={995} value={editX} onChange={(e) => setEditX(Number(e.target.value))} />
                    </label>
                    <label className="param-field">
                      <span>Origin Y (ft)</span>
                      <input type="number" step={5} min={0} max={495} value={editY} onChange={(e) => setEditY(Number(e.target.value))} />
                    </label>
                    <label className="param-field">
                      <span>Width (ft)</span>
                      <input type="number" step={5} min={5} max={1000} value={editW} onChange={(e) => setEditW(Number(e.target.value))} />
                    </label>
                    <label className="param-field">
                      <span>Depth (ft)</span>
                      <input type="number" step={5} min={5} max={500} value={editD} onChange={(e) => setEditD(Number(e.target.value))} />
                    </label>
                  </div>

                  <div className="rs-btn-grid">
                    <button type="button" className="rs-btn is-active" onClick={handleSaveZoneEdits}>
                      Apply Zone Dimensions
                    </button>
                    <button type="button" className="rs-btn" onClick={handleDeleteSelected}>
                      Remove Zone
                    </button>
                  </div>

                  {selectedImpact && (
                    <MetricGrid>
                      <MetricCard
                        label="Zone Gross / Net"
                        value={`${selectedImpact.grossAreaSqFt.toLocaleString()} sq ft`}
                        description={`Net ${selectedImpact.netCellAreaSqFt.toLocaleString()} · Cols -${selectedImpact.structuralColumnDeductionSqFt.toLocaleString()} sq ft`}
                      />
                      <MetricCard
                        label="Affected Grid Nodes"
                        value={`${selectedImpact.totalAffectedNodes.toLocaleString()} nodes`}
                        description={`ST ${selectedImpact.storageNodes} · HW ${selectedImpact.highwayNodes} · TR ${selectedImpact.travelNodes} · BF ${selectedImpact.bufferNodes} · Rack Cap ${selectedImpact.recalculatedRackPositions}`}
                      />
                    </MetricGrid>
                  )}

                  <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 8 }}>
                    <span className="field-label">Subdivide Zone</span>
                    <div className="rs-input-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                      <label className="param-field">
                        <span>Split Axis</span>
                        <select
                          className="text-input"
                          value={subdivideAxis}
                          onChange={(e) => setSubdivideAxis(e.target.value as 'vertical' | 'horizontal')}
                        >
                          <option value="vertical">Vertical (W / E)</option>
                          <option value="horizontal">Horizontal (N / S)</option>
                        </select>
                      </label>
                      <label className="param-field">
                        <span>Split (%)</span>
                        <input
                          type="number"
                          min={15}
                          max={85}
                          step={5}
                          value={subdividePct}
                          onChange={(e) => setSubdividePct(Number(e.target.value))}
                        />
                      </label>
                    </div>
                    <label className="param-field" style={{ marginTop: 6 }}>
                      <span>New Second Partition Type</span>
                      <select
                        className="text-input"
                        value={subdivideSecondType}
                        onChange={(e) => setSubdivideSecondType(e.target.value as FacilityZoneType)}
                      >
                        {allowedTypes.map((t) => (
                          <option key={t} value={t}>
                            {FACILITY_ZONE_TYPE_META[t].shortCode} · {FACILITY_ZONE_TYPE_META[t].label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="rs-btn"
                      style={{ marginTop: 6 }}
                      onClick={handleSubdivideSelected}
                    >
                      Subdivide Selected Zone
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Save & Restore Presets + JSON Import/Export */}
            <div className="rs-section">
              <div className="rs-section-toggle" style={{ cursor: 'default' }}>
                <span className="rs-section-title">Save &amp; Restore Layouts</span>
                <span className="rs-section-badge mono">{savedPresets.length} saved</span>
              </div>
              <div className="rs-section-body">
                <div className="lookup-row">
                  <input
                    type="text"
                    className="text-input"
                    placeholder="Preset name (e.g. High-Pick L02)"
                    value={presetNameInput}
                    onChange={(e) => setPresetNameInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="mini-btn primary"
                    onClick={() => {
                      const label = presetNameInput.trim() || `Layout ${savedPresets.length + 1}`;
                      onSavePreset(label);
                      setPresetNameInput('');
                      setStatusMsg({ kind: 'ok', text: `Saved layout preset "${label}".` });
                    }}
                  >
                    Save
                  </button>
                </div>

                {savedPresets.length > 0 && (
                  <div className="rs-check-list">
                    {savedPresets.map((p) => (
                      <div key={p.id} className="rs-check-card">
                        <div className="rs-check-head">
                          <span className="rs-check-code">{p.name}</span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => {
                                onRestorePreset(p.id);
                                setStatusMsg({ kind: 'ok', text: `Restored "${p.name}".` });
                              }}
                            >
                              Restore
                            </button>
                            <button
                              type="button"
                              className="mini-btn"
                              onClick={() => onDeletePreset(p.id)}
                            >
                              Del
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rs-btn-grid">
                  <button
                    type="button"
                    className="rs-btn"
                    onClick={() => {
                      setJsonText(serializeZoningConfig(zoningConfig));
                      setShowJsonBox((prev) => !prev);
                    }}
                  >
                    {showJsonBox ? 'Hide JSON' : 'Export / Import JSON'}
                  </button>
                  <button type="button" className="rs-btn" onClick={onResetDefaults}>
                    Restore Default Master Plan
                  </button>
                </div>

                {showJsonBox && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <textarea
                      className="text-input mono"
                      rows={5}
                      value={jsonText}
                      onChange={(e) => setJsonText(e.target.value)}
                      style={{ fontSize: 10, resize: 'vertical' }}
                    />
                    <button type="button" className="rs-btn is-active" onClick={handleImportJson}>
                      Restore From JSON
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
