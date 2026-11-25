import { useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { evaluateWebGPUSupport } from '../../rendering/webgpuEval';
import type {
  LodTier,
  RenderLoopMode,
  RendererTelemetrySnapshot,
} from '../../types/rendering';

interface PerformanceProbeProps {
  renderMode: RenderLoopMode;
  sceneDirtyKey: string;
  shadowDirtyKey: string;
  shadowsEnabled: boolean;
  lodTierRef: MutableRefObject<LodTier>;
  lastRebuildMs: number;
  workerEnabled: boolean;
  onTelemetryUpdate: (snapshot: RendererTelemetrySnapshot) => void;
  telemetryLiveRef: MutableRefObject<RendererTelemetrySnapshot>;
}

interface PerformanceWithMemory extends Performance {
  readonly memory?: {
    readonly usedJSHeapSize: number;
    readonly totalJSHeapSize: number;
  };
}

/**
 * Inside-Canvas WebGL 2 diagnostics collector & on-demand invalidation/shadow controller.
 * Keeps per-frame work zero-allocation and updates React UI at 4 Hz without re-rendering 3D layers.
 */
export function PerformanceProbe({
  renderMode,
  sceneDirtyKey,
  shadowDirtyKey,
  shadowsEnabled,
  lodTierRef,
  lastRebuildMs,
  workerEnabled,
  onTelemetryUpdate,
  telemetryLiveRef,
}: PerformanceProbeProps) {
  const { gl, scene, camera, invalidate } = useThree();

  const frameTimesRef = useRef<number[]>([]);
  const lastFrameStampRef = useRef<number>(0);
  const framesTotalRef = useRef<number>(0);
  const lastRenderMsRef = useRef<number>(0);
  const gpuRendererRef = useRef<string>('WebGL 2 Hardware Context');
  const webglVersionRef = useRef<string>('WebGL 2.0');
  const webgpuRef = useRef<{ supported: boolean; adapterName: string | null }>({
    supported: false,
    adapterName: null,
  });

  // Probe WebGL renderer info & WebGPU availability once per WebGL context mount
  useEffect(() => {
    const context = gl.getContext();
    try {
      const dbg = context.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const unmasked = context.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        if (typeof unmasked === 'string' && unmasked.length > 0) {
          gpuRendererRef.current = unmasked;
        }
      } else {
        const renderer = context.getParameter(context.RENDERER);
        if (typeof renderer === 'string') gpuRendererRef.current = renderer;
      }
      const ver = context.getParameter(context.VERSION);
      if (typeof ver === 'string') webglVersionRef.current = ver;
    } catch {
      gpuRendererRef.current = 'WebGL 2 Context (Masked)';
    }

    evaluateWebGPUSupport().then((res) => {
      webgpuRef.current = { supported: res.supported, adapterName: res.adapterName };
    });
  }, [gl]);

  // Configure manual shadow-map updates: shadow maps only re-bake when scene geometry/lighting changes
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.enabled = shadowsEnabled;
    if (shadowsEnabled) {
      gl.shadowMap.needsUpdate = true;
    }
    invalidate();
  }, [gl, shadowsEnabled, shadowDirtyKey, invalidate]);

  // Invalidate on any visibility, selection, clipping, preset, or config mutation
  useEffect(() => {
    invalidate();
  }, [sceneDirtyKey, invalidate]);

  const frustumRef = useRef(new THREE.Frustum());
  const projMatrixRef = useRef(new THREE.Matrix4());
  const statsCacheRef = useRef({
    visibleInstances: 0,
    activeChunks: 0,
    culledChunks: 0,
  });

  const sampleSceneStats = () => {
    projMatrixRef.current.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    frustumRef.current.setFromProjectionMatrix(projMatrixRef.current);

    let visibleInstances = 0;
    let activeChunks = 0;
    let culledChunks = 0;

    scene.traverseVisible((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        if (obj.name.startsWith('far-') || obj.name.startsWith('med-') || obj.name.startsWith('close-')) {
          if (obj.boundingSphere && frustumRef.current.intersectsSphere(obj.boundingSphere)) {
            activeChunks += 1;
            visibleInstances += obj.count;
          } else if (obj.boundingSphere) {
            culledChunks += 1;
          } else {
            activeChunks += 1;
            visibleInstances += obj.count;
          }
        } else {
          visibleInstances += obj.count;
        }
      }
    });

    statsCacheRef.current = { visibleInstances, activeChunks, culledChunks };
  };

  useFrame(() => {
    const now = performance.now();
    framesTotalRef.current += 1;
    lastRenderMsRef.current = now;

    if (lastFrameStampRef.current > 0) {
      const dt = now - lastFrameStampRef.current;
      // Ignore long idle gaps when demand mode resumes from sleep
      if (dt > 0 && dt < 250) {
        frameTimesRef.current.push(dt);
        if (frameTimesRef.current.length > 60) {
          frameTimesRef.current.shift();
        }
      }
    }
    lastFrameStampRef.current = now;
    sampleSceneStats();
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = performance.now();
      const idleMs = now - lastRenderMsRef.current;
      const isIdle = renderMode === 'demand' && idleMs > 400;

      const samples = frameTimesRef.current;
      let avgFrameMs = 0;
      let p95FrameMs = 0;
      let fps = 0;

      if (!isIdle && samples.length > 0) {
        let sum = 0;
        for (let i = 0; i < samples.length; i++) sum += samples[i];
        avgFrameMs = sum / samples.length;
        const sorted = [...samples].sort((a, b) => a - b);
        const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
        p95FrameMs = sorted[p95Idx];
        fps = avgFrameMs > 0.05 ? Math.min(240, 1000 / avgFrameMs) : 0;
      } else if (isIdle) {
        sampleSceneStats();
      }

      const mem = (performance as PerformanceWithMemory).memory;
      const snap: RendererTelemetrySnapshot = {
        fps: Number(fps.toFixed(1)),
        frameTimeMs: Number(avgFrameMs.toFixed(2)),
        p95FrameTimeMs: Number(p95FrameMs.toFixed(2)),
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        visibleInstances: statsCacheRef.current.visibleInstances,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        jsHeapUsedMb: mem ? Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(1)) : null,
        jsHeapTotalMb: mem ? Number((mem.totalJSHeapSize / (1024 * 1024)).toFixed(1)) : null,
        gpuRenderer: gpuRendererRef.current,
        webglVersion: webglVersionRef.current,
        webgpuSupported: webgpuRef.current.supported,
        webgpuAdapterName: webgpuRef.current.adapterName,
        activeLodTier: lodTierRef.current,
        renderMode,
        isIdle,
        framesRenderedTotal: framesTotalRef.current,
        activeChunks: statsCacheRef.current.activeChunks,
        frustumCulledChunks: statsCacheRef.current.culledChunks,
        lastRebuildMs,
        workerEnabled,
      };

      telemetryLiveRef.current = snap;
      onTelemetryUpdate(snap);
    }, 250);

    return () => window.clearInterval(timer);
  }, [
    gl,
    renderMode,
    lodTierRef,
    lastRebuildMs,
    workerEnabled,
    onTelemetryUpdate,
    telemetryLiveRef,
  ]);

  return null;
}
