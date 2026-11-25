export interface WebGPUEvaluationResult {
  readonly supported: boolean;
  readonly adapterName: string | null;
  readonly summary: string;
  readonly migrationNotes: readonly string[];
}

interface NavigatorWithGpu extends Navigator {
  readonly gpu?: {
    requestAdapter?: () => Promise<{ name?: string; info?: { description?: string; vendor?: string } } | null>;
  };
}

/**
 * Safely probes browser WebGPU availability and reports future WebGPURenderer compatibility
 * without disturbing the active Three.js WebGL 2 pipeline.
 */
export async function evaluateWebGPUSupport(): Promise<WebGPUEvaluationResult> {
  const migrationNotes = [
    'All node, rack, column, and beam layers already share unit geometries and typed-array InstancedMesh buffers, matching WebGPURenderer Indirect/StorageBuffer batching.',
    'Custom tile-atlas UV patching currently uses MeshBasicMaterial.onBeforeCompile (GLSL); WebGPU migration would replace that hook with a 4-line TSL uv() node expression.',
    'React Three Fiber v8 targets WebGLRenderer; adopting Three.js WebGPURenderer should wait for stable R3F v9 WebGPU backend integration while keeping current WebGL 2 production-safe.',
  ];

  if (typeof navigator === 'undefined') {
    return {
      supported: false,
      adapterName: null,
      summary: 'Non-browser environment — WebGPU probe skipped; WebGL 2 backend active in browser.',
      migrationNotes,
    };
  }

  const nav = navigator as NavigatorWithGpu;
  if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') {
    return {
      supported: false,
      adapterName: null,
      summary: 'navigator.gpu unavailable in this browser session — hardware WebGL 2 active.',
      migrationNotes,
    };
  }

  try {
    const adapter = await nav.gpu.requestAdapter();
    if (!adapter) {
      return {
        supported: false,
        adapterName: null,
        summary: 'navigator.gpu present but no GPUAdapter acquired — hardware WebGL 2 active.',
        migrationNotes,
      };
    }
    const label =
      adapter.info?.description ||
      adapter.info?.vendor ||
      adapter.name ||
      'WebGPU Hardware Adapter';
    return {
      supported: true,
      adapterName: label,
      summary: `WebGPU adapter detected (${label}). App uses hardware WebGL 2 + instanced atlases until R3F WebGPU TSL parity.`,
      migrationNotes,
    };
  } catch {
    return {
      supported: false,
      adapterName: null,
      summary: 'WebGPU adapter probe threw security/sandbox error — hardware WebGL 2 active.',
      migrationNotes,
    };
  }
}
