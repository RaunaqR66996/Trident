export type GraphicsPresetId = 'performance' | 'balanced' | 'high' | 'ultra';

export type LodTier = 'far' | 'medium' | 'close';

export type LodBias = 'aggressive' | 'standard' | 'detail';

export type RenderLoopMode = 'demand' | 'continuous';

export type ShadowQualitySize = 0 | 1024 | 2048 | 4096;

export interface GraphicsSettings {
  readonly preset: GraphicsPresetId;
  readonly pixelRatio: number;
  readonly resolutionScale: number;
  readonly shadowsEnabled: boolean;
  readonly shadowMapSize: ShadowQualitySize;
  readonly antialias: boolean;
  readonly lodBias: LodBias;
  readonly renderMode: RenderLoopMode;
}

export const GRAPHICS_PRESETS: Record<GraphicsPresetId, GraphicsSettings> = {
  performance: {
    preset: 'performance',
    pixelRatio: 1.0,
    resolutionScale: 0.75,
    shadowsEnabled: false,
    shadowMapSize: 0,
    antialias: false,
    lodBias: 'aggressive',
    renderMode: 'demand',
  },
  balanced: {
    preset: 'balanced',
    pixelRatio: 1.5,
    resolutionScale: 1.0,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    antialias: true,
    lodBias: 'standard',
    renderMode: 'demand',
  },
  high: {
    preset: 'high',
    pixelRatio: 2.0,
    resolutionScale: 1.0,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    antialias: true,
    lodBias: 'standard',
    renderMode: 'demand',
  },
  ultra: {
    preset: 'ultra',
    pixelRatio: 2.0,
    resolutionScale: 1.0,
    shadowsEnabled: true,
    shadowMapSize: 4096,
    antialias: true,
    lodBias: 'detail',
    renderMode: 'demand',
  },
};

export type MetricProvenance = 'measured' | 'estimated' | 'unsupported';

export interface RendererTelemetrySnapshot {
  readonly fps: number;
  readonly frameTimeMs: number;
  readonly p95FrameTimeMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly visibleInstances: number;
  readonly geometries: number;
  readonly textures: number;
  readonly jsHeapUsedMb: number | null;
  readonly jsHeapTotalMb: number | null;
  readonly gpuRenderer: string;
  readonly webglVersion: string;
  readonly webgpuSupported: boolean;
  readonly webgpuAdapterName: string | null;
  readonly activeLodTier: LodTier;
  readonly renderMode: RenderLoopMode;
  readonly isIdle: boolean;
  readonly framesRenderedTotal: number;
  readonly activeChunks: number;
  readonly frustumCulledChunks: number;
  readonly lastRebuildMs: number;
  readonly workerEnabled: boolean;
}

export type BenchmarkScenarioId =
  | 'all_floors'
  | 'floor_isolation'
  | 'top_down'
  | 'exploded'
  | 'closeup_barcode'
  | 'rapid_camera';

export interface BenchmarkScenarioResult {
  readonly id: BenchmarkScenarioId;
  readonly label: string;
  readonly provenance: MetricProvenance;
  readonly avgFps: number;
  readonly avgFrameMs: number;
  readonly p95FrameMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly visibleInstances: number;
  readonly geometries: number;
  readonly textures: number;
  readonly lodTier: LodTier;
  readonly activeChunks: number;
  readonly frustumCulledChunks: number;
  readonly notes: string;
}

export function createInitialTelemetrySnapshot(
  renderMode: RenderLoopMode,
): RendererTelemetrySnapshot {
  return {
    fps: 0,
    frameTimeMs: 0,
    p95FrameTimeMs: 0,
    drawCalls: 0,
    triangles: 0,
    visibleInstances: 0,
    geometries: 0,
    textures: 0,
    jsHeapUsedMb: null,
    jsHeapTotalMb: null,
    gpuRenderer: 'Initializing WebGL 2...',
    webglVersion: 'WebGL 2.0',
    webgpuSupported: false,
    webgpuAdapterName: null,
    activeLodTier: 'medium',
    renderMode,
    isIdle: true,
    framesRenderedTotal: 0,
    activeChunks: 0,
    frustumCulledChunks: 0,
    lastRebuildMs: 0,
    workerEnabled: typeof Worker !== 'undefined',
  };
}
