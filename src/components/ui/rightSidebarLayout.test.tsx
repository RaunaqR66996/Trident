import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../../config/buildingConfig';
import {
  DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  buildFacilityDeployment,
} from '../../equipment/facilityDeploymentEngine';
import { generateAutomationField } from '../../model/automationField';
import { generateStructuralFramework } from '../../model/structuralFramework';
import { generateStructuralModel } from '../../model/structuralModel';
import { buildStructuralValidationRegister } from '../../model/structuralValidationRegister';
import { GRAPHICS_PRESETS, createInitialTelemetrySnapshot } from '../../types/rendering';
import { RightInspectorSidebar, type RightSidebarTabId } from './RightInspectorSidebar';
import {
  RIGHT_SIDEBAR_MAX_WIDTH,
  RIGHT_SIDEBAR_MIN_WIDTH,
  clampSidebarWidth,
} from './SidebarPrimitives';

function createUiFixture() {
  const config = cloneDefaultConfig();
  const model = generateStructuralModel(config);
  const initL00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(model, initL00);
  const l01Shafts = framework.shafts.filter((s) => s.floorId === 'L01');
  const l02Shafts = framework.shafts.filter((s) => s.floorId === 'L02');
  const l00 = generateAutomationField(model, undefined, {
    floorId: 'L00',
    excludeRects: l01Shafts,
  });
  const l01 = generateAutomationField(model, undefined, {
    floorId: 'L01',
    surfaceElevationFt: framework.firstFloorFflFt,
    excludeRects: l01Shafts,
  });
  const l02 = generateAutomationField(model, undefined, {
    floorId: 'L02',
    surfaceElevationFt: framework.secondFloorFflFt,
    excludeRects: l02Shafts,
  });

  const deployment = buildFacilityDeployment(
    model,
    framework,
    [l00, l01, l02],
    DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  );
  const structuralRegister = buildStructuralValidationRegister(model, framework, deployment);
  const gpuString =
    'ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.15.6094)';
  const telemetry = {
    ...createInitialTelemetrySnapshot('demand'),
    fps: 60,
    frameTimeMs: 4.2,
    p95FrameTimeMs: 7.8,
    drawCalls: 142,
    triangles: 485_210,
    visibleInstances: 28_410,
    activeChunks: 28,
    frustumCulledChunks: 22,
    gpuRenderer: gpuString,
    jsHeapUsedMb: 184,
    jsHeapTotalMb: 256,
    lastRebuildMs: 128.4,
    framesRenderedTotal: 1_204,
  };

  return { deployment, structuralRegister, telemetry, gpuString };
}

function renderSidebarTab(tab: RightSidebarTabId, widthPx: number) {
  const { deployment, structuralRegister, telemetry, gpuString } = createUiFixture();
  const noop = () => {};
  const html = renderToStaticMarkup(
    <RightInspectorSidebar
      open={true}
      collapsed={false}
      activeTab={tab}
      widthPx={widthPx}
      onChangeTab={noop}
      onChangeWidthPx={noop}
      onToggleCollapsed={noop}
      onClose={noop}
      deployment={deployment}
      structuralRegister={structuralRegister}
      onChangeScope={noop}
      onToggleLoadedRacks={noop}
      onUpdateFloorParams={noop}
      onResetDeployment={noop}
      onFocusPilotBay={noop}
      telemetry={telemetry}
      graphics={{ ...GRAPHICS_PRESETS.balanced }}
      onChangeGraphics={noop}
      benchmarkResults={[]}
      benchmarkRunning={false}
      benchmarkProgressLabel={null}
      onRunBenchmark={noop}
    />,
  );
  return { html, gpuString };
}

describe('Stage 04.8.1 — Unified Right Inspector Sidebar Layout', () => {
  it('supports target test widths 280px, 320px, 380px, and 450px and clamps out-of-range widths', () => {
    for (const w of [280, 320, 380, 450]) {
      expect(clampSidebarWidth(w)).toBe(w);
    }
    expect(clampSidebarWidth(180)).toBe(RIGHT_SIDEBAR_MIN_WIDTH);
    expect(clampSidebarWidth(720)).toBe(RIGHT_SIDEBAR_MAX_WIDTH);
  });

  it('renders only the active tab content and keeps 3-tab navigation + sticky top bar', () => {
    const eq = renderSidebarTab('equipment', 320).html;
    expect(eq).toContain('role="tablist"');
    expect(eq).toContain('role="tabpanel"');
    expect(eq).toContain('Deployment Controls');
    expect(eq).toContain('Equipment Inventory');
    expect(eq).toContain('Rack Distribution');
    expect(eq).toContain('Floor Space Utilization');
    // Non-active tabs must NOT render when Equipment is active
    expect(eq).not.toContain('Performance Diagnostics');
    expect(eq).not.toContain('Compatibility Results');

    const perf = renderSidebarTab('performance', 280);
    expect(perf.html).toContain('Performance Diagnostics');
    expect(perf.html).toContain('Graphics &amp; Quality Controls');
    expect(perf.html).toContain('Live 6-Scenario Benchmark');
    // Full GPU renderer string must render unclipped inside wrapping .rs-gpu-value block
    expect(perf.html).toContain(perf.gpuString);
    expect(perf.html).toContain('rs-gpu-value');
    expect(perf.html).not.toContain('Equipment Inventory');
    expect(perf.html).not.toContain('Compatibility Results');

    const eng = renderSidebarTab('engineering', 380).html;
    expect(eng).toContain('Compatibility Results');
    expect(eng).toContain('Structural Validation Register');
    expect(eng).not.toContain('Deployment Controls');
    expect(eng).not.toContain('Performance Diagnostics');
  });

  it('places metric label, comma-formatted numerical value, and description on separate lines at 280px–450px', () => {
    for (const width of [280, 320, 380, 450]) {
      const { html } = renderSidebarTab('equipment', width);
      expect(html).toContain(`width:${width}px`);
      expect(html).toContain('class="rs-metric-grid');
      expect(html).toContain('<span class="rs-metric-label">Total Racks Deployed</span>');
      expect(html).toContain('<strong class="rs-metric-value">24,045 racks</strong>');
      expect(html).toContain('<span class="rs-metric-desc">MPU 7,614 · MCU 8,130 · MSU 8,301</span>');
      expect(html).toContain('1,500,000 sq ft');
      expect(html).toContain('685,500 sq ft');
      expect(html).toContain('44,828 sq ft');
    }
  });

  it('enforces responsive CSS Grid/Flexbox rules, wrapping GPU text, and zero horizontal overflow in index.css', async () => {
    const load = (spec: string): Promise<unknown> => import(/* @vite-ignore */ spec);
    const fsMod = (await load('node:fs')) as {
      readFileSync: (filePath: string, encoding: string) => string;
    };
    const pathMod = (await load('node:path')) as {
      resolve: (...segments: string[]) => string;
    };
    const urlMod = (await load('node:url')) as {
      fileURLToPath: (url: string) => string;
    };
    const here = pathMod.resolve(urlMod.fileURLToPath(import.meta.url), '..');
    const css = fsMod.readFileSync(pathMod.resolve(here, '../../index.css'), 'utf8');
    expect(css).toContain('.right-inspector-dock');
    expect(css).toContain('container-type: inline-size;');
    expect(css).toContain('overflow-x: hidden;');
    expect(css).toContain('overflow-y: auto;');
    expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr));');
    expect(css).toContain('.rs-gpu-value');
    expect(css).toContain('overflow-wrap: anywhere;');
    // Legacy clipping / fixed-width defects removed
    expect(css).not.toContain('.perf-list dd');
    expect(css).not.toContain('width: 346px');
  });
});
