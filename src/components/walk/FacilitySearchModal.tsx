import { useMemo, useState } from 'react';
import type { WalkSearchCategory, WalkSearchItem } from '../../walk/tridentWalkTypes';
import { searchFacilityLocations } from '../../walk/walkSearchIndex';

interface FacilitySearchModalProps {
  open: boolean;
  items: readonly WalkSearchItem[];
  onNavigateTo: (item: WalkSearchItem) => void;
  onShowOnMap: (item: WalkSearchItem) => void;
  onInspectEquipment: (item: WalkSearchItem) => void;
  onFitInEngineering: (item: WalkSearchItem) => void;
  onClose: () => void;
}

const CATEGORY_OPTIONS: ReadonlyArray<{ id: WalkSearchCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All (12 Types)' },
  { id: 'rack', label: 'Racks' },
  { id: 'storage_location', label: 'Storage Slots' },
  { id: 'equipment', label: 'Equipment / Lifts' },
  { id: 'amr', label: 'AMRs' },
  { id: 'induction_station', label: 'Induction' },
  { id: 'picking_station', label: 'Picking Stations' },
  { id: 'dock_door', label: 'Dock Doors' },
  { id: 'floor_section', label: 'Floor Sections' },
  { id: 'structural_bay', label: 'Structural Bays' },
  { id: 'office_room', label: 'Offices / Tower' },
  { id: 'charging_station', label: 'Chargers' },
  { id: 'maintenance_bay', label: 'Maintenance' },
];

/**
 * Universal Search & Destination Router covering all 12 TRIDENT facility categories
 * with Navigate To, Show on Map, Inspect Equipment, and Fit in Engineering actions.
 */
export function FacilitySearchModal({
  open,
  items,
  onNavigateTo,
  onShowOnMap,
  onInspectEquipment,
  onFitInEngineering,
  onClose,
}: FacilitySearchModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<WalkSearchCategory | 'all'>('all');

  const results = useMemo(
    () => searchFacilityLocations(items, query, category, 40),
    [items, query, category]
  );

  if (!open) return null;

  return (
    <div className="tw-search-backdrop" role="dialog" aria-label="Universal Facility Search">
      <div className="bim-panel tw-search-modal">
        <div className="tw-map-header" style={{ marginBottom: 8 }}>
          <div>
            <span className="eyebrow">TRIDENT WALK · LOCATION & ASSET DIRECTORY</span>
            <h2 style={{ fontSize: 15, margin: 0 }}>Facility Search & Routing</h2>
          </div>
          <button type="button" className="mini-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <input
            type="search"
            className="tw-search-input"
            placeholder="Search rack ID, AMR, dock door, bay M13, office, charger, L02..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <select
            aria-label="Filter Search Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as WalkSearchCategory | 'all')}
            style={{ fontSize: 11.5, padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1' }}
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="tw-search-results">
          {results.length === 0 ? (
            <div style={{ padding: 16, textAlign: 'center', color: '#64748b', fontSize: 12 }}>
              No matching locations or equipment in index ({items.length.toLocaleString()} indexed entries).
            </div>
          ) : (
            results.map((item) => (
              <div key={`${item.category}-${item.id}`} className="tw-search-row">
                <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 12 }}>{item.title}</strong>
                    <span className="rs-check-code mono">{item.id}</span>
                    <span
                      className={`rs-check-status ${item.reachablePedestrian ? 'ok' : 'fail'}`}
                    >
                      {item.reachablePedestrian
                        ? `${item.floorId} · ${item.zoneId}`
                        : 'RESTRICTED / UNREACHABLE'}
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, color: '#475569', marginTop: 2 }}>
                    {item.subtitle} · {item.capacityLabel}
                    {item.unreachableReason ? ` — ${item.unreachableReason}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', flexShrink: 0 }}>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => onNavigateTo(item)}
                  >
                    Navigate To
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => onShowOnMap(item)}
                  >
                    Show on Map
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => onInspectEquipment(item)}
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => onFitInEngineering(item)}
                  >
                    Fit Eng
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
