import type { InboundAssetRecord } from '../../inbound/inboundOperationsTypes';

interface InboundAssetInspectorProps {
  asset: InboundAssetRecord;
  onSelectAsset: (assetId: string) => void;
  onFocusAsset: (assetId: string) => void;
  onClose: () => void;
}

const VERIFICATION_FLAGS: ReadonlyArray<{
  key: keyof InboundAssetRecord['verification'];
  label: string;
}> = [
  { key: 'barcodeScan', label: 'Barcode' },
  { key: 'lpnVerify', label: 'LPN' },
  { key: 'dwsCubeWeight', label: 'DWS Cube/Wt' },
  { key: 'lotNumber', label: 'Lot #' },
  { key: 'serialNumber', label: 'Serial #' },
  { key: 'countryOfOrigin', label: 'COO' },
  { key: 'expirationDate', label: 'Expiration' },
  { key: 'qualitySampling', label: 'QA Audit' },
];

/** Contextual 3D viewport inspector rendered when an inbound dock, station, or buffer is clicked. */
export function InboundAssetInspector({
  asset,
  onSelectAsset,
  onFocusAsset,
  onClose,
}: InboundAssetInspectorProps) {
  const activeVerifications = VERIFICATION_FLAGS.filter((f) => asset.verification[f.key]);

  return (
    <aside className="bim-panel column-inspector" aria-label="Inbound Operations Asset Inspector">
      <div className="panel-header">
        <div>
          <span className="eyebrow">Z01 INBOUND · {asset.categoryLabel.toUpperCase()}</span>
          <div className="inspector-id-row">
            <h2 className="inspector-id" style={{ fontSize: 15 }}>
              {asset.id}
            </h2>
            <span className="role-pill role-perimeter">
              {asset.targetCoreFloor ? `-> ${asset.targetCoreFloor}` : 'SUPPORT'}
            </span>
          </div>
          <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 2 }}>{asset.name}</div>
        </div>
        <div className="inspector-actions">
          <button
            type="button"
            className="mini-btn"
            onClick={() => onFocusAsset(asset.id)}
            title="Center viewport on this inbound station or dock"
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
          <dt>Pathway / Target</dt>
          <dd className="mono">
            {asset.pathwayId} {asset.targetCoreFloor ? `(${asset.targetCoreFloor})` : ''}
          </dd>
        </div>
        <div className="inspector-row">
          <dt>World Center (X, Z)</dt>
          <dd className="mono">
            {asset.centerWorld[0]} ft, {asset.centerWorld[2]} ft
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Equipment Envelope</dt>
          <dd className="mono">
            {asset.envelopeFt.lengthX} × {asset.envelopeFt.depthZ} × {asset.envelopeFt.heightY} ft
          </dd>
        </div>
        <div className="inspector-row">
          <dt>Maintenance Access</dt>
          <dd className="mono">{asset.maintenanceClearanceFt.toFixed(1)} ft perimeter clearance</dd>
        </div>
        {asset.processingRateValue !== null && (
          <div className="inspector-row">
            <dt>Processing Rate</dt>
            <dd className="mono">
              {asset.processingRateValue.toLocaleString()} {asset.processingRateUnit}
            </dd>
          </div>
        )}
        {asset.bufferCapacityValue !== null && (
          <div className="inspector-row">
            <dt>Buffer Capacity</dt>
            <dd className="mono">
              {asset.bufferCapacityValue.toLocaleString()} {asset.bufferCapacityUnit}
            </dd>
          </div>
        )}
        {asset.dockSpecs && (
          <>
            <div className="inspector-row">
              <dt>Dock Door Size</dt>
              <dd className="mono">
                {asset.dockSpecs.doorWidthFt} × {asset.dockSpecs.doorHeightFt} ft
              </dd>
            </div>
            <div className="inspector-row">
              <dt>Dock Leveler</dt>
              <dd className="mono">
                {asset.dockSpecs.levelerWidthFt}×{asset.dockSpecs.levelerLengthFt} ft @{' '}
                {asset.dockSpecs.levelerCapacityLbs.toLocaleString()} lbs
              </dd>
            </div>
          </>
        )}
      </dl>

      {activeVerifications.length > 0 && (
        <div className="neighbor-section">
          <div className="field-label">Verification &amp; Compliance Checks</div>
          <div className="node-badge-row">
            {activeVerifications.map((item) => (
              <span key={item.key} className="node-cls-pill cls-st">
                {item.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {asset.connectedToIds.length > 0 && (
        <div className="neighbor-section">
          <div className="field-label">Downstream Connections</div>
          <div className="neighbor-chips">
            {asset.connectedToIds.map((nid) => (
              <button
                key={nid}
                type="button"
                className="neighbor-chip mono"
                onClick={() => onSelectAsset(nid)}
              >
                {nid}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="inspector-note">{asset.engineeringNote}</p>
    </aside>
  );
}
