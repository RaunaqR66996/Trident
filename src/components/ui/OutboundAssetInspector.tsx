import type {
  OutboundAssetRecord,
  OutboundOperationsData,
} from '../../outbound/outboundOperationsTypes';

interface OutboundAssetInspectorProps {
  asset: OutboundAssetRecord;
  outboundOperations: OutboundOperationsData;
  onSelectAsset: (assetId: string) => void;
  onFocusAsset: (assetId: string) => void;
  onClose: () => void;
}

/**
 * Contextual viewport inspector displayed when clicking any Z03 outbound workstation,
 * staging lane, carrier bay, exception hospital, or shipping dock door in 3D.
 */
export function OutboundAssetInspector({
  asset,
  outboundOperations,
  onSelectAsset,
  onFocusAsset,
  onClose,
}: OutboundAssetInspectorProps) {
  const linkedChain = outboundOperations.traceabilityChains.find(
    (c) => c.streamId === asset.streamId
  );

  return (
    <aside
      className="bim-panel column-inspector"
      aria-label="Outbound Operations Asset Inspector"
    >
      <div className="panel-header">
        <div>
          <span className="eyebrow">
            Z03 OUTBOUND · {asset.categoryLabel.toUpperCase()}
          </span>
          <div className="inspector-id-row">
            <h2 className="inspector-id" style={{ fontSize: 15 }}>
              {asset.id}
            </h2>
            <span className="role-pill role-perimeter">
              {asset.shippingMode ?? 'EXCEPTION'}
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
            onClick={() => onFocusAsset(asset.id)}
            title="Center viewport on this outbound station or dock"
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
          <dt>Stream / Source Floor</dt>
          <dd className="mono">
            {asset.streamId}{' '}
            {asset.sourceCoreFloor ? `(From ${asset.sourceCoreFloor})` : ''}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>World Envelope (X×Z×Y)</dt>
          <dd className="mono">
            {asset.envelopeFt.lengthX} × {asset.envelopeFt.depthZ} ×{' '}
            {asset.envelopeFt.heightY} ft
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Cycle Time</dt>
          <dd className="mono">{asset.cycleTimeSec.toFixed(2)} sec/unit</dd>
        </div>
        <div className="inspector-row">
          <dt>Nominal / Effective Rate</dt>
          <dd className="mono">
            {asset.nominalRatePerHr.toLocaleString()} /{' '}
            {asset.effectiveCapacityPerHr.toLocaleString()} {asset.rateUnit}
          </dd>
        </div>
        {asset.bufferCapacityValue !== null && (
          <div className="inspector-row">
            <dt>Buffer & Residency</dt>
            <dd className="mono">
              {asset.bufferCapacityValue.toLocaleString()} {asset.bufferCapacityUnit}
              {asset.bufferResidencyMin !== null
                ? ` (~${asset.bufferResidencyMin.toFixed(1)} min)`
                : ''}
            </dd>
          </div>
        )}
        <div className="inspector-row">
          <dt>Traceability Checkpoint</dt>
          <dd className="mono">{asset.traceabilityStageCode}</dd>
        </div>
        {asset.exceptionTriggers.length > 0 && (
          <div className="inspector-row">
            <dt>Exception Diversions</dt>
            <dd className="mono">{asset.exceptionTriggers.join(', ')}</dd>
          </div>
        )}
      </dl>

      {asset.connectedToIds.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, marginBottom: 4 }}>
            Downstream Handoff:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {asset.connectedToIds.slice(0, 6).map((cid) => (
              <button
                key={cid}
                type="button"
                className="mini-btn"
                onClick={() => onSelectAsset(cid)}
              >
                {cid}
              </button>
            ))}
          </div>
        </div>
      )}

      {linkedChain && (
        <div
          style={{
            marginTop: 8,
            padding: '6px 8px',
            borderRadius: 4,
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            fontSize: 10,
            color: '#334155',
            lineHeight: 1.4,
          }}
        >
          <strong>Custody Trace ({linkedChain.sampleOrderId}):</strong>{' '}
          {linkedChain.sampleOriginLocationId} ({linkedChain.sampleSourceUnitId}){' '}
          {'->'} {linkedChain.sampleFinalHandlingUnitId} {'->'}{' '}
          {linkedChain.dockDoorId}
        </div>
      )}
    </aside>
  );
}
