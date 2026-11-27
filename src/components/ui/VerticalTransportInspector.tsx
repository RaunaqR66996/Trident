import { VERTICAL_NON_FINALIZED_DISCLAIMER } from '../../vertical/verticalTransportLibrary';
import type { VerticalTransportAsset } from '../../vertical/verticalTransportTypes';

interface VerticalTransportInspectorProps {
  asset: VerticalTransportAsset;
  onFocusAsset: (equipmentId: string) => void;
  onClose: () => void;
}

/**
 * Contextual viewport inspector displaying all 10 required properties,
 * cross-floor shaft opening coordinates, and downtime status for a selected lift or conveyor.
 */
export function VerticalTransportInspector({
  asset,
  onFocusAsset,
  onClose,
}: VerticalTransportInspectorProps) {
  return (
    <aside
      className="bim-panel column-inspector"
      aria-label="Vertical Material Transport Asset Inspector"
    >
      <div className="panel-header">
        <div>
          <span className="eyebrow">
            Z02 VERTICAL TRANSPORT · {asset.equipmentTypeLabel.toUpperCase()}
          </span>
          <div className="inspector-id-row">
            <h2 className="inspector-id" style={{ fontSize: 15 }}>
              {asset.equipmentId}
            </h2>
            <span
              className="role-pill role-perimeter"
              style={
                asset.isOfflineInScenario
                  ? { background: '#fee2e2', color: '#b91c1c' }
                  : undefined
              }
            >
              {asset.isOfflineInScenario ? 'OFFLINE (DOWNTIME)' : asset.pathwayGroup}
            </span>
          </div>
          <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 2 }}>
            {asset.name}
          </div>
        </div>
        <div className="inspector-actions">
          <button
            type="button"
            className="mini-btn"
            onClick={() => onFocusAsset(asset.equipmentId)}
            title="Center viewport on this vertical lift or conveyor"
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
          <dt>Origin / Destination</dt>
          <dd className="mono">
            {`${asset.originFloor} -> ${asset.destinationFloor}`} ({asset.servedFloors.join(', ')})
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Supported Unit</dt>
          <dd className="mono">{asset.supportedHandlingUnit}</dd>
        </div>
        <div className="inspector-row">
          <dt>Nominal Payload</dt>
          <dd className="mono">{asset.nominalPayloadLb.toLocaleString()} lb</dd>
        </div>
        <div className="inspector-row">
          <dt>Loading Interface</dt>
          <dd className="mono">{asset.loadingInterface}</dd>
        </div>
        <div className="inspector-row">
          <dt>Unloading Interface</dt>
          <dd className="mono">{asset.unloadingInterface}</dd>
        </div>
        <div className="inspector-row">
          <dt>Travel Distance</dt>
          <dd className="mono">{asset.travelDistanceFt.toFixed(1)} ft</dd>
        </div>
        <div className="inspector-row">
          <dt>Cycle Time</dt>
          <dd className="mono">{asset.cycleTimeSec.toFixed(2)} sec</dd>
        </div>
        <div className="inspector-row">
          <dt>Buffer Capacity</dt>
          <dd className="mono">
            {asset.bufferCapacity.toLocaleString()} {asset.bufferUnit}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Availability Assumption</dt>
          <dd className="mono">{asset.availabilityPct.toFixed(1)}%</dd>
        </div>
        <div className="inspector-row">
          <dt>Nominal / Effective Rate</dt>
          <dd className="mono">
            {asset.nominalThroughputPerHr.toLocaleString()} /{' '}
            {asset.effectiveThroughputPerHr.toLocaleString()} {asset.rateUnit}
          </dd>
        </div>
      </dl>

      {asset.floorOpenings.length > 0 && (
        <div style={{ marginTop: 8, fontSize: 10.5, color: '#475569' }}>
          <div style={{ fontWeight: 600, marginBottom: 3 }}>
            Aligned Shaft Openings ({asset.hostModuleId ?? 'CORE'}):
          </div>
          {asset.floorOpenings.map((op) => (
            <div key={op.floorId} className="mono" style={{ fontSize: 10 }}>
              {op.floorId} (+{op.elevationFt} ft): X[{op.boundsFt.minX}, {op.boundsFt.maxX}] · dev{' '}
              {op.alignmentDeviationFt.toFixed(2)} ft
            </div>
          ))}
        </div>
      )}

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
        <strong>Unfinalized Count:</strong> {VERTICAL_NON_FINALIZED_DISCLAIMER}
      </div>
    </aside>
  );
}
