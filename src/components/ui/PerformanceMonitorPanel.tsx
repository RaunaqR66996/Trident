import { useState } from 'react';
import {
  GRAPHICS_PRESETS,
  type BenchmarkScenarioResult,
  type GraphicsPresetId,
  type GraphicsSettings,
  type LodBias,
  type RendererTelemetrySnapshot,
  type ShadowQualitySize,
} from '../../types/rendering';

interface PerformanceMonitorPanelProps {
  telemetry: RendererTelemetrySnapshot;
  graphics: GraphicsSettings;
  onChangeGraphics: (next: GraphicsSettings) => void;
  benchmarkResults: readonly BenchmarkScenarioResult[];
  benchmarkRunning: boolean;
  benchmarkProgressLabel: string | null;
  onRunBenchmark: () => void;
  onClose: () => void;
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
}: PerformanceMonitorPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'diag' | 'graphics' | 'bench'>('diag');

  const applyPreset = (id: GraphicsPresetId) => {
    onChangeGraphics({ ...GRAPHICS_PRESETS[id] });
  };

  if (collapsed) {
    return (
      <div className="bim-panel perf-pill-bar" aria-label="GPU Performance Summary">
        <span className={`perf-dot ${telemetry.isIdle ? 'idle' : 'active'}`} />
        <span className="mono">
          {telemetry.isIdle
            ? `IDLE (Demand)`
            : `${telemetry.fps} FPS · ${telemetry.frameTimeMs} ms`}
        </span>
        <span className="mono">
          {telemetry.drawCalls} DC · {telemetry.visibleInstances.toLocaleString()} inst
        </span>
        <span className="perf-tag">{telemetry.activeLodTier.toUpperCase()}</span>
        <button
          type="button"
          className="mini-btn"
          onClick={() => setCollapsed(false)}
        >
          Expand
        </button>
      </div>
    );
  }

  return (
    <aside className="bim-panel config-drawer perf-drawer" aria-label="GPU Performance & Graphics">
      <div className="panel-header">
        <div>
          <span className="eyebrow">STAGE 02.5 · WEBGL 2 GPU PIPELINE</span>
          <h2 className="drawer-title">Performance &amp; Graphics</h2>
        </div>
        <div className="inspector-actions">
          <button type="button" className="mini-btn" onClick={() => setCollapsed(true)}>
            Collapse
          </button>
          <button type="button" className="mini-btn" onClick={onClose}>
            Hide
          </button>
        </div>
      </div>

      <div className="mode-pill-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: 8 }}>
        <button
          type="button"
          className={`tool-btn ${activeTab === 'diag' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('diag')}
        >
          Telemetry
        </button>
        <button
          type="button"
          className={`tool-btn ${activeTab === 'graphics' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('graphics')}
        >
          Graphics
        </button>
        <button
          type="button"
          className={`tool-btn ${activeTab === 'bench' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('bench')}
        >
          Benchmark
        </button>
      </div>

      {activeTab === 'diag' && (
        <div className="perf-section">
          <div className="perf-kpi-strip">
            <div className="perf-kpi">
              <span className="perf-kpi-label">Render State</span>
              <strong className="mono">
                {telemetry.isIdle ? 'IDLE · 0 FPS' : `${telemetry.fps} FPS`}
              </strong>
              <span className="perf-badge-measured">MEASURED</span>
            </div>
            <div className="perf-kpi">
              <span className="perf-kpi-label">Frame Avg / P95</span>
              <strong className="mono">
                {telemetry.isIdle
                  ? 'SLEEP (Demand)'
                  : `${telemetry.frameTimeMs} / ${telemetry.p95FrameTimeMs} ms`}
              </strong>
              <span className="perf-badge-measured">MEASURED</span>
            </div>
            <div className="perf-kpi">
              <span className="perf-kpi-label">Draw Calls</span>
              <strong className="mono">{telemetry.drawCalls}</strong>
              <span className="perf-badge-measured">MEASURED</span>
            </div>
            <div className="perf-kpi">
              <span className="perf-kpi-label">Triangles</span>
              <strong className="mono">{telemetry.triangles.toLocaleString()}</strong>
              <span className="perf-badge-measured">MEASURED</span>
            </div>
          </div>

          <dl className="inspector-grid perf-list">
            <div className="inspector-row">
              <dt>
                Visible Instances <span className="perf-badge-measured">MEASURED</span>
              </dt>
              <dd className="mono">{telemetry.visibleInstances.toLocaleString()}</dd>
            </div>
            <div className="inspector-row">
              <dt>
                Spatial Chunks (Active / Culled){' '}
                <span className="perf-badge-measured">MEASURED</span>
              </dt>
              <dd className="mono">
                {telemetry.activeChunks} active · {telemetry.frustumCulledChunks} culled
              </dd>
            </div>
            <div className="inspector-row">
              <dt>
                Active LOD Tier <span className="perf-badge-measured">MEASURED</span>
              </dt>
              <dd className="mono">{telemetry.activeLodTier.toUpperCase()}</dd>
            </div>
            <div className="inspector-row">
              <dt>
                Geometries / Textures <span className="perf-badge-measured">MEASURED</span>
              </dt>
              <dd className="mono">
                {telemetry.geometries} geom · {telemetry.textures} tex
              </dd>
            </div>
            <div className="inspector-row">
              <dt>
                JS Heap Usage{' '}
                <span
                  className={
                    telemetry.jsHeapUsedMb !== null ? 'perf-badge-measured' : 'perf-badge-na'
                  }
                >
                  {telemetry.jsHeapUsedMb !== null ? 'MEASURED' : 'UNSUPPORTED'}
                </span>
              </dt>
              <dd className="mono">
                {telemetry.jsHeapUsedMb !== null
                  ? `${telemetry.jsHeapUsedMb} / ${telemetry.jsHeapTotalMb} MB`
                  : 'N/A (Chromium only)'}
              </dd>
            </div>
            <div className="inspector-row">
              <dt>
                Worker Compute <span className="perf-badge-measured">MEASURED</span>
              </dt>
              <dd className="mono">
                {telemetry.workerEnabled ? `Web Worker (${telemetry.lastRebuildMs} ms)` : `Main (${telemetry.lastRebuildMs} ms)`}
              </dd>
            </div>
            <div className="inspector-row">
              <dt>
                Render Mode / Frames <span className="perf-badge-measured">MEASURED</span>
              </dt>
              <dd className="mono">
                {telemetry.renderMode} · #{telemetry.framesRenderedTotal}
              </dd>
            </div>
            <div className="inspector-row">
              <dt>GPU Renderer</dt>
              <dd className="mono" title={telemetry.gpuRenderer}>
                {telemetry.gpuRenderer}
              </dd>
            </div>
            <div className="inspector-row">
              <dt>WebGL / WebGPU Eval</dt>
              <dd className="mono">
                WebGL 2 · WebGPU:{' '}
                {telemetry.webgpuSupported
                  ? telemetry.webgpuAdapterName ?? 'Available'
                  : 'Fallback (WebGL 2 active)'}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {activeTab === 'graphics' && (
        <div className="perf-section">
          <h3 className="section-heading">Quality Presets</h3>
          <div className="mode-pill-grid" style={{ marginBottom: 10 }}>
            {PRESET_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`tool-btn ${graphics.preset === p.id ? 'is-active' : ''}`}
                onClick={() => applyPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="field-grid">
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
          </div>

          <div className="field-grid" style={{ marginTop: 8 }}>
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

          <div className="mode-pill-grid" style={{ marginTop: 10 }}>
            <button
              type="button"
              className={`tool-btn ${graphics.antialias ? 'is-active' : ''}`}
              onClick={() =>
                onChangeGraphics({ ...graphics, antialias: !graphics.antialias })
              }
            >
              Antialiasing: {graphics.antialias ? 'MSAA ON' : 'OFF'}
            </button>
            <button
              type="button"
              className={`tool-btn ${graphics.renderMode === 'demand' ? 'is-active' : ''}`}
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
        </div>
      )}

      {activeTab === 'bench' && (
        <div className="perf-section">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
            <span className="disclaimer-note" style={{ margin: 0 }}>
              Measures real live WebGL 2 frames across all 6 scenarios on this GPU.
            </span>
            <button
              type="button"
              className="toolbar-btn is-active"
              disabled={benchmarkRunning}
              onClick={onRunBenchmark}
            >
              {benchmarkRunning ? 'Running...' : 'Run 6 Scenarios'}
            </button>
          </div>

          {benchmarkProgressLabel && (
            <div className="val-pill ok" style={{ marginBottom: 6 }}>
              Measuring: {benchmarkProgressLabel}
            </div>
          )}

          {benchmarkResults.length === 0 ? (
            <p className="disclaimer-note">
              Click <strong>Run 6 Scenarios</strong> to record measured FPS, frame time, p95,
              draw calls, triangles, and visible instances across All Floors, Floor Isolation,
              Top-Down, Exploded Cutaway, Close-Up Barcode, and Rapid Camera Sweep.
            </p>
          ) : (
            <table className="opt-table mono bench-table">
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th>FPS</th>
                  <th>Avg/P95</th>
                  <th>DC</th>
                  <th>Inst</th>
                </tr>
              </thead>
              <tbody>
                {benchmarkResults.map((r) => (
                  <tr key={r.id}>
                    <td title={r.notes}>{r.label}</td>
                    <td className="opt-delta-pos">{r.avgFps}</td>
                    <td>
                      {r.avgFrameMs}/{r.p95FrameMs}
                    </td>
                    <td>{r.drawCalls}</td>
                    <td>{r.visibleInstances.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </aside>
  );
}
