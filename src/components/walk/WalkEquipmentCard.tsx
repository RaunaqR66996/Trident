import type { WalkSearchItem } from '../../walk/tridentWalkTypes';

interface WalkEquipmentCardProps {
  item: WalkSearchItem;
  onIsolate3D: (item: WalkSearchItem) => void;
  onOpenDockedInspector: () => void;
  onNavigateTo: (item: WalkSearchItem) => void;
  onClose: () => void;
}

/**
 * Compact contextual overlay displaying real engineering registry specs when
 * an asset is clicked or inspected during TRIDENT Walk immersive navigation.
 */
export function WalkEquipmentCard({
  item,
  onIsolate3D,
  onOpenDockedInspector,
  onNavigateTo,
  onClose,
}: WalkEquipmentCardProps) {
  return (
    <aside
      className="bim-panel tw-equip-card"
      aria-label="Immersive Equipment Inspection Card"
    >
      <div className="panel-header">
        <div>
          <span className="eyebrow">
            {item.floorId} · {item.zoneId} · {item.category.replace('_', ' ').toUpperCase()}
          </span>
          <h3 style={{ fontSize: 13.5, margin: '2px 0' }}>{item.title}</h3>
          <div className="mono" style={{ fontSize: 10.5, color: '#475569' }}>
            ID: {item.id}
          </div>
        </div>
        <button type="button" className="mini-btn" onClick={onClose}>
          Close
        </button>
      </div>

      <dl className="inspector-grid" style={{ marginTop: 6 }}>
        {item.manufacturer && (
          <div className="inspector-row">
            <dt>Manufacturer / Model</dt>
            <dd className="mono">
              {item.manufacturer} {item.modelCode ? `(${item.modelCode})` : ''}
            </dd>
          </div>
        )}
        <div className="inspector-row">
          <dt>Dimensions</dt>
          <dd className="mono">{item.dimensionsLabel}</dd>
        </div>
        <div className="inspector-row">
          <dt>Capacity / Rate</dt>
          <dd className="mono">{item.capacityLabel}</dd>
        </div>
        <div className="inspector-row">
          <dt>Floor & Zone</dt>
          <dd className="mono">
            {item.floorId} · {item.zoneId}
            {item.moduleId ? ` · Bay ${item.moduleId}` : ''}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Specifications</dt>
          <dd style={{ fontSize: 10.5 }}>{item.specsSummary}</dd>
        </div>
      </dl>

      <div style={{ display: 'flex', gap: 5, marginTop: 8, flexWrap: 'wrap' }}>
        <button type="button" className="mini-btn" onClick={() => onNavigateTo(item)}>
          Walk Here
        </button>
        <button type="button" className="mini-btn" onClick={() => onIsolate3D(item)}>
          Isolate in 3D
        </button>
        <button type="button" className="mini-btn" onClick={onOpenDockedInspector}>
          Docked Inspector
        </button>
      </div>
    </aside>
  );
}
