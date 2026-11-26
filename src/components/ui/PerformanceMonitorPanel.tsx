import {
  GRAPHICS_PRESETS,
  type BenchmarkScenarioResult,
  type GraphicsPresetId,
  type GraphicsSettings,
  type LodBias,
  type RendererTelemetrySnapshot,
  type ShadowQualitySize,
} from '../../types/rendering';
import {
  CollapsibleSection,
  DetailRow,
  MetricCard,
  MetricGrid,
} from './SidebarPrimitives';

interface PerformanceMonitorPanelProps {
  telemetry: RendererTelemetrySnapshot;
  graphics: GraphicsSettings;
  onChangeGraphics: (next: GraphicsSettings) => void;
  benchmarkResults: readonly BenchmarkScenarioResult[];
  benchmarkRunning: boolean;
  benchmarkProgressLabel: string | null;
  onRunBenchmark: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

const PRESET_LIST: ReadonlyArray<{ id: GraphicsPresetId; label: string }> = [
  { id: 'performance', label: 'Performance' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'high', label: 'High Quality' },
  { id: 'ultra', label: 'Ultra Quality' },
];

export function PerformanceMonitorPanel({
  telemetry,
  graphics,
  onChangeGraphics,
  benchmarkResults,
  benchmarkRunning,
  benchmarkProgressLabel,
  onRunBenchmark,
  onClose,
  embedded = false,
}: PerformanceMonitorPanelProps) {
  const applyPreset = (id: GraphicsPresetId) => {
    onChangeGraphics({ ...GRAPHICS_PRESETS[id] });
  };

  const content = (
    <div className="rs-tab-pane">
      <CollapsibleSection
        title="Performance Diagnostics"
        badge={telemetry.isIdle ? 'IDLE' : `${telemetry.fps} FPS`}
        defaultOpen={true}
      >
        <MetricGrid>
          <MetricCard
            label="Render State"
            value={telemetry.isIdle ? 'IDLE · 0 FPS' : `${telemetry.fps.toLocaleString()} FPS`}
            description="MEASURED · Frameloop live status"
            monoValue={true}
          />
          <MetricCard
            label="Frame Avg / P95"
            value={
              telemetry.isIdle
                ? 'SLEEP (Demand)'
                : `${telemetry.frameTimeMs} / ${telemetry.p95FrameTimeMs} ms`
            }
            description="MEASURED · Main render frame time"
            monoValue={true}
          />
          <MetricCard
            label="Draw Calls"
            value={telemetry.drawCalls.toLocaleString()}
            description="MEASURED · Active WebGL batches"
            monoValue={true}
          />
          <MetricCard
            label="Triangles"
            value={telemetry.triangles.toLocaleString()}
            description="MEASURED · Scene polygon throughput"
            monoValue={true}
          />
        </MetricGrid>

        <div className="rs-detail-list">
          <DetailRow
            label="Visible Instances"
            badge="MEASURED"
            value={telemetry.visibleInstances.toLocaleString()}
          />
          <DetailRow
            label="Spatial Chunks"
            badge="MEASURED"
            value={`${telemetry.activeChunks.toLocaleString()} active · ${telemetry.frustumCulledChunks.toLocaleString()} culled`}
          />
          <DetailRow
            label="Active LOD Tier"
            badge="MEASURED"
            value={telemetry.activeLodTier.toUpperCase()}
          />
          <DetailRow
            label="Geometries / Textures"
            badge="MEASURED"
            value={`${telemetry.geometries.toLocaleString()} geom · ${telemetry.textures.toLocaleString()} tex`}
          />
          <DetailRow
            label="JS Heap Usage"
            badge={telemetry.jsHeapUsedMb !== null ? 'MEASURED' : 'UNSUPPORTED'}
            badgeTone={telemetry.jsHeapUsedMb !== null ? 'ok' : 'na'}
            value={
              telemetry.jsHeapUsedMb !== null
                ? `${telemetry.jsHeapUsedMb} / ${telemetry.jsHeapTotalMb} MB`
                : 'N/A (Chromium only)'
            }
          />
          <DetailRow
            label="Worker Compute"
            badge="MEASURED"
            value={
              telemetry.workerEnabled
                ? `Web Worker (${telemetry.lastRebuildMs} ms)`
                : `Main (${telemetry.lastRebuildMs} ms)`
            }
          />
          <DetailRow
            label="Render Mode / Frames"
            badge="MEASURED"
            value={`${telemetry.renderMode} · #${telemetry.framesRenderedTotal.toLocaleString()}`}
          />
          <DetailRow label="GPU Renderer" value={telemetry.gpuRenderer} wrapValue={true} />
          <DetailRow
            label="WebGL / WebGPU Eval"
            value={`WebGL 2 · WebGPU: ${
              telemetry.webgpuSupported
                ? telemetry.webgpuAdapterName ?? 'Available'
                : 'Fallback (WebGL 2 active)'
            }`}
            wrapValue={true}
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Graphics & Quality Controls" badge={graphics.preset} defaultOpen={true}>
        <div className="rs-btn-grid">
          {PRESET_LIST.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`rs-btn ${graphics.preset === p.id ? 'is-active' : ''}`}
              onClick={() => applyPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="rs-input-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <label className="param-field">
            <span>Max Pixel Ratio ({graphics.pixelRatio.toFixed(2)})</span>
            <input
              type="range"
              min={0.75}
              max={2.0}
              step={0.25}
              value={graphics.pixelRatio}
              onChange={(e) =>
                onChangeGraphics({
                  ...graphics,
                  pixelRatio: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="param-field">
            <span>Resolution ({Math.round(graphics.resolutionScale * 100)}%)</span>
            <input
              type="range"
              min={0.5}
              max={1.0}
              step={0.05}
              value={graphics.resolutionScale}
              onChange={(e) =>
                onChangeGraphics({
                  ...graphics,
                  resolutionScale: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="param-field">
            <span>Shadow Maps</span>
            <select
              className="text-input"
              value={graphics.shadowsEnabled ? String(graphics.shadowMapSize) : '0'}
              onChange={(e) => {
                const sz = Number(e.target.value) as ShadowQualitySize;
                onChangeGraphics({
                  ...graphics,
                  shadowsEnabled: sz > 0,
                  shadowMapSize: sz,
                });
              }}
            >
              <option value="0">Off (Max Speed)</option>
              <option value="1024">Low (1024 px)</option>
              <option value="2048">Medium (2048 px)</option>
              <option value="4096">High (4096 px)</option>
            </select>
          </label>
          <label className="param-field">
            <span>LOD Bias</span>
            <select
              className="text-input"
              value={graphics.lodBias}
              onChange={(e) =>
                onChangeGraphics({
                  ...graphics,
                  lodBias: e.target.value as LodBias,
                })
              }
            >
              <option value="aggressive">Aggressive (Far Early)</option>
              <option value="standard">Standard</option>
              <option value="detail">High Detail</option>
            </select>
          </label>
        </div>

        <div className="rs-btn-grid">
          <button
            type="button"
            className={`rs-btn ${graphics.antialias ? 'is-active' : ''}`}
            onClick={() => onChangeGraphics({ ...graphics, antialias: !graphics.antialias })}
          >
            Antialiasing: {graphics.antialias ? 'MSAA ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`rs-btn ${graphics.renderMode === 'demand' ? 'is-active' : ''}`}
            onClick={() =>
              onChangeGraphics({
                ...graphics,
                renderMode: graphics.renderMode === 'demand' ? 'continuous' : 'demand',
              })
            }
          >
            Frameloop: {graphics.renderMode === 'demand' ? 'On-Demand' : 'Continuous'}
          </button>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Live 6-Scenario Benchmark"
        badge={benchmarkResults.length > 0 ? `${benchmarkResults.length} runs` : 'Ready'}
        defaultOpen={false}
      >
        <div className="rs-bench-header">
          <p className="disclaimer-note" style={{ margin: 0 }}>
            Measures live WebGL 2 frames across all 6 camera &amp; LOD stress scenarios.
          </p>
          <button
            type="button"
            className="rs-btn is-active"
            disabled={benchmarkRunning}
            onClick={onRunBenchmark}
          >
            {benchmarkRunning ? 'Running Scenarios...' : 'Run 6 Scenarios'}
          </button>
        </div>

        {benchmarkProgressLabel && (
          <div className="val-pill ok rs-status-banner">
            Measuring: {benchmarkProgressLabel}
          </div>
        )}

        {benchmarkResults.length === 0 ? (
          <p className="disclaimer-note" style={{ margin: 0 }}>
            Run the benchmark to record FPS, avg/p95 frame times, draw calls, and visible
            instances across All Floors, Floor Isolation, Top-Down, Exploded Cutaway, Close-Up
            Barcode, and Rapid Camera Sweep.
          </p>
        ) : (
          <div className="rs-bench-list">
            {benchmarkResults.map((r) => (
              <div key={r.id} className="rs-bench-card">
                <div className="rs-bench-top">
                  <strong className="rs-bench-name">{r.label}</strong>
                  <span className="rs-bench-fps mono">{r.avgFps} FPS</span>
                </div>
                <div className="rs-bench-sub mono">
                  <span>Avg/P95: {r.avgFrameMs}/{r.p95FrameMs} ms</span>
                  <span>DC: {r.drawCalls.toLocaleString()}</span>
                  <span>Inst: {r.visibleInstances.toLocaleString()}</span>
                </div>
                <div className="rs-bench-notes">{r.notes}</div>
              </div>
            ))}
          </div>
        )}
      </CollapsibleSection>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <aside className="bim-panel config-drawer perf-drawer" aria-label="GPU Performance & Graphics">
      <div className="panel-header">
        <div>
          <span className="eyebrow">STAGE 02.5 · WEBGL 2 GPU PIPELINE</span>
          <h2 className="drawer-title">Performance &amp; Graphics</h2>
        </div>
        {onClose && (
          <button type="button" className="mini-btn" onClick={onClose}>
            Hide
          </button>
        )}
      </div>
      {content}
    </aside>
  );
}
