import type { ReserveStorageBlock } from '../../reserve/reserveStorageTypes';
import {
  RESERVE_AISLE_LABELS,
  RESERVE_SKU_META,
  RESERVE_STORAGE_DISCLAIMER,
  RESERVE_SYSTEM_META,
} from '../../reserve/reserveStorageModel';

interface ReserveAssetInspectorProps {
  block: ReserveStorageBlock;
  onFocusBlock: (blockId: string) => void;
  onClose: () => void;
}

/**
 * Contextual viewport inspector shown when clicking a Z04 West Reserve Storage
 * rack bank, bulk block, or replenishment buffer in 3D.
 */
export function ReserveAssetInspector({
  block,
  onFocusBlock,
  onClose,
}: ReserveAssetInspectorProps) {
  const sysMeta = RESERVE_SYSTEM_META[block.systemType];
  const sampleLocations = block.positions.slice(0, 4).map((p) => p.locationId);
  const skuLabel =
    block.dominantSkuClass === 'EMPTY_POOL'
      ? 'Empty Pallet / Rack Pool'
      : RESERVE_SKU_META[block.dominantSkuClass].label;

  return (
    <aside
      className="bim-panel column-inspector"
      aria-label="Reserve Storage System Inspector"
    >
      <div className="panel-header">
        <div>
          <span className="eyebrow">
            Z04 WEST RESERVE · {sysMeta.shortCode}
          </span>
          <div className="inspector-id-row">
            <h2 className="inspector-id" style={{ fontSize: 15 }}>
              {block.blockId}
            </h2>
            <span className="role-pill role-perimeter">
              {block.targetReplenishmentFloor
                ? `-> ${block.targetReplenishmentFloor}`
                : block.primaryTrafficMode}
            </span>
          </div>
          <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 2 }}>
            {block.name}
          </div>
        </div>
        <div className="inspector-actions">
          <button
            type="button"
            className="mini-btn"
            onClick={() => onFocusBlock(block.blockId)}
            title="Center viewport on this Z04 storage block"
          >
            Focus
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={onClose}
            title="Clear selection (Esc)"
          >
            Close
          </button>
        </div>
      </div>

      <dl className="inspector-grid">
        <div className="inspector-row">
          <dt>Storage System</dt>
          <dd className="mono">{sysMeta.label}</dd>
        </div>
        <div className="inspector-row">
          <dt>Footprint (W × L × H)</dt>
          <dd className="mono">
            {block.widthFt} × {block.lengthFt} × {block.heightFt} ft (
            {block.areaSqFt.toLocaleString()} sq ft)
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Parametric Grid</dt>
          <dd className="mono">
            {block.fittedRows} rows × {block.baysPerRow} bays ×{' '}
            {block.storageLevels} lvls × {block.positionsPerLevel} pos (
            {block.rackDepthDeep}D)
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Aisle & Traffic Mode</dt>
          <dd className="mono">
            {RESERVE_AISLE_LABELS[block.aisleType]} · {block.primaryTrafficMode}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Theoretical Positions</dt>
          <dd className="mono">{block.theoreticalPositions.toLocaleString()} pos</dd>
        </div>
        <div className="inspector-row">
          <dt>Usable Positions</dt>
          <dd className="mono">{block.usablePositions.toLocaleString()} pos</dd>
        </div>
        <div className="inspector-row">
          <dt>Occupied / Fill</dt>
          <dd className="mono">
            {block.occupiedPositions.toLocaleString()} pos ({block.fillPctApplied}%)
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Dominant Allocation</dt>
          <dd className="mono">{skuLabel}</dd>
        </div>
      </dl>

      <div style={{ marginTop: 8, fontSize: 10.5, color: '#475569' }}>
        <div style={{ fontWeight: 600, marginBottom: 3 }}>Sample Location IDs:</div>
        <div className="mono" style={{ fontSize: 10, lineHeight: 1.4 }}>
          {sampleLocations.join(', ')}
        </div>
      </div>

      <div
        style={{
          marginTop: 8,
          padding: '6px 8px',
          borderRadius: 4,
          background: '#fff7ed',
          border: '1px solid #fed7aa',
          fontSize: 10,
          color: '#9a3412',
          lineHeight: 1.35,
        }}
      >
        <strong>Unverified Estimate:</strong> {RESERVE_STORAGE_DISCLAIMER}
      </div>
    </aside>
  );
}
