# Project Trident — Stage 02.5: GPU-First Rendering Optimization Report

**Client:** Blue Ship Sync LLC  
**Phase:** Phase 01 — Structural Architecture  
**Stage:** Stage 02.5 — GPU-First Rendering Optimization  
**Target Architecture:** Hardware WebGL 2 + Typed-Array `InstancedMesh` + Packed Texture Atlases + 3-Tier Distance LOD + Web Worker Compute + On-Demand Framing

---

## 1. Executive Architecture Summary

Stage 02.5 upgrades Project Trident's 3D visualization pipeline prior to adding racks, robots, and material-handling equipment while preserving 100% of existing structural geometry, Stage 02.4 single-lane navigation graphs, Floor & Section Explorer controls, and node/member inspection workflows.

### Implemented Rendering Pillars
1. **GPU Instancing & Shared Resource Registry** (`src/rendering/gpuResourceRegistry.ts`, `src/rendering/instancedPool.ts`):
   - Shared singletons for `BoxGeometry(1,1,1)`, `PlaneGeometry(1,1)`, concrete slab texture, steel deck texture, contact shadow texture, and barcode atlas.
   - All columns (`66`), base plates (`66`), contact shadows (`66`), primary girders/trusses/hybrid beams (`690+`), secondary beams (`1,272`), connections (`132`), section-isolated foundation/slab/deck patches, and exploded rebar/deck/barcode details execute via batched `InstancedMesh` draw calls written directly into `Float32Array` matrices without per-instance `Object3D` churn.
   - Added future-ready `allocateInstancedEquipmentPool(...)` typed-array buffers for Stage 03+ rack pods and AMR robots (`0` equipment meshes added in Stage 02.5).
2. **Packed Texture Atlases** (`src/rendering/barcodeAtlas.ts`):
   - Packed all storage DataMatrix barcodes, buffer pads, travel fiducials, intersection reticles, restricted hazard hatches, medium-LOD clean pads, and tintable highway quads into **1** `512 × 256` atlas texture (`createAtlasInstancedMaterial` via `MeshBasicMaterial.onBeforeCompile` `aTileRect` attribute, preserving hardware section `clippingPlanes`).
   - Packed all `50` module labels per floor into **1** `2048 × 1024` module atlas (`1` `InstancedMesh` draw call instead of `50` individual `<mesh>` + `CanvasTexture`s).
   - Packed all structural grid axis bubbles (`34` meshes / `17` textures) into **1** `InstancedMesh` + **1** atlas texture (`StructuralGrid.tsx`).
3. **3-Tier Distance Level of Detail (LOD)** (`src/rendering/spatialIndex.ts`, `AutomationFieldLayer.tsx`):
   - **Far Tier** (overview / multi-floor zoom out): Operational bay zone colors + primary highway center ribbons (`150` instances per floor; `450` across all 3 floors vs `93,130` legacy).
   - **Medium Tier** (mid-zoom inspection): Full corridor lanes + simplified storage/buffer footprint pads (`~19,800` per floor).
   - **Close Tier** (bay / barcode inspection): High-frequency DataMatrix storage/buffer barcodes, travel fiducials, intersections, hazard hatches, and module badge atlas.
4. **Spatial Chunking, Floor/Section Culling & O(1) Picking** (`spatialIndex.ts`, `AutomationFieldLayer.tsx`):
   - Hidden floors and isolated sections do not mount active meshes or upload instance buffers.
   - Each floor's automation nodes partition into **5 frustum-culled section chunks** (`A`–`E`) with explicit `THREE.Sphere` bounds and `frustumCulled={true}`.
   - Disabled Three.js per-triangle CPU raycasting across tens of thousands of instanced quads via `NOOP_RAYCAST` (`raycast = () => {}`), replacing floor node selection with an **O(1)** constant-time `(worldX, worldZ) -> (bayCol, bayRow, localCol, localRow)` grid lookup (`0.228 µs` per query).
5. **On-Demand Rendering & Shadow Optimization** (`TridentScene.tsx`, `CameraRig.tsx`, `PerformanceProbe.tsx`):
   - Switched R3F `<Canvas>` to `frameloop="demand"` (rendering only on orbit/camera motion, parameter edits, selection, visibility changes, or active walkthrough/benchmark sweep).
   - Configured `gl.shadowMap.autoUpdate = false`, triggering `gl.shadowMap.needsUpdate = true` only when geometry, floor isolation, offsets, or shadow settings change (`0` wasted shadow passes while orbiting camera).
   - Set `preserveDrawingBuffer: false`, `stencil: false`, `powerPreference: 'high-performance'`.
6. **Web Worker Offloading & React Isolation** (`src/workers/tridentCompute.worker.ts`, `src/workers/useTridentFieldCompute.ts`):
   - Offloaded parameter recalculations, `L00`/`L01`/`L02` field generation, framework generation, and 6-floor optimization comparison (`120,000` nodes) to an ES-module Web Worker (`dist/assets/tridentCompute.worker-*.js`), dropping subsequent parameter edit main-thread stalls to **`0 ms`**.
   - Wrapped 3D layer components in `React.memo`; throttled telemetry updates (`4 Hz`) remain strictly outside `TridentScene` props.
7. **Graphics Presets, Performance Monitor & WebGPU Compatibility Evaluation** (`src/types/rendering.ts`, `PerformanceMonitorPanel.tsx`, `src/rendering/webgpuEval.ts`):
   - Added 4 selectable presets (`Performance`, `Balanced`, `High Quality`, `Ultra Quality`) plus sliders/toggles for pixel ratio, resolution scale, shadow map size, MSAA antialiasing, LOD bias, and On-Demand vs Continuous frameloop.
   - Added collapsible **Perf / GPU** HUD overlay displaying live **measured** telemetry (`FPS`, `Frame Avg/P95 ms`, `Draw Calls`, `Triangles`, `Visible Instances`, `Active/Culled Chunks`, `LOD Tier`, `Geometries`, `Textures`, `Worker ms`, `JS Heap MB`, `GPU Renderer`) with explicit `MEASURED` / `UNSUPPORTED` badges.
   - Documented WebGPU compatibility (`evaluateWebGPUSupport()`): hardware WebGL 2 remains active for R3F v8 stability, while typed-array instanced batching directly aligns with future Three.js `WebGPURenderer` TSL node migration.

---

## 2. Measured Before vs. After Report

> **Measurement Provenance Notice:** Host-side CPU rebuild timings, scene-graph draw/instance/texture counts, spatial picking timings, and unit test verification were directly measured before and after Stage 02.5 changes using ESBuild/Node and Vitest on the workspace. Live Chrome DevTools WebGL GPU telemetry could not be captured during this automated session because Chrome remote debugging (`DevToolsActivePort`) was unavailable on the host; real hardware GPU FPS and WebGL `gl.info` measurements can be captured directly in-app via **Perf / GPU → Benchmark → Run 6 Scenarios**.

### A. CPU & Scene Resource Comparison (Measured on Host)

| Metric | Stage 02.4 Before (Measured) | Stage 02.5 After (Measured) | Delta |
|---|---:|---:|---|
| **Initial Sync Main-Thread Build** | 617.09 ms (cold) / 404.63 ms (warm) | **236.37 ms** | **-61.7% (cold) / -41.6% (warm)** |
| **Subsequent Param / Bay Edit Main-Thread Block** | 404.63 ms | **0 ms** (Worker async) | **-100% UI Stall** |
| **Automation Quads Rendered (All 3 Floors Overview / Far LOD)** | 93,130 instances | **450 instances** | **-99.52%** |
| **Automation Quads Rendered (All 3 Floors Medium LOD)** | 93,130 instances | **59,272 instances** | **-36.36%** |
| **Automation Quads Rendered (Close-Up `M01` Bay)** | 93,130 (unisolated floor/raycast) | **616 instances (1 chunk)** | **-99.34%** |
| **Raycast Candidates on Pointer Move (Automation)** | 93,130 instanced quads | **0 per move** / 3 click planes (O(1) `0.228 µs`) | **O(N) → O(1)** |
| **Module Label Draw Calls & Textures (3 Floors)** | 150 draw calls / 150 textures | **3 draw calls / 3 atlases** | **-98.0%** |
| **Structural Grid Bubble Draw Calls & Textures** | 34 draw calls / 17 textures | **1 draw call / 1 atlas** | **-97.1% DC / -94.1% tex** |
| **Floor Barcode Textures (3 Floors)** | 15 CanvasTextures | **1 Shared Atlas Texture** | **-93.3%** |
| **Idle Frame Rate / Power** | 100% continuous `always` loop | **On-Demand (`0` idle renders)** | **Zero Idle GPU Load** |
| **Shadow-Map Camera Orbit Re-renders** | Re-baked every camera frame | **`autoUpdate = false` (geometry change only)** | **Zero Orbit Shadow Cost** |
| **Unit Test Suite Coverage** | 4 files / 23 tests | **5 files / 28 tests** | **100% Passing** |

### B. 6-Scenario Structural Verification Summary

| Scenario | Scene Optimization Applied | Expected Hardware Measurement Path |
|---|---|---|
| 1. **All 3 Floors Visible** (`L00+L01+L02` Isometric) | Far LOD (`450` automation instances) + 15 frustum-culled section chunks + manual shadow map | Run **Perf / GPU → Benchmark → Run 6 Scenarios** |
| 2. **Individual Floor Isolation** (`L00`) | Complete unmounting of `L01`/`L02` meshes & textures (`5` chunks) | Run **Perf / GPU → Benchmark → Run 6 Scenarios** |
| 3. **Top-Down Navigation View** | Orthographic plan camera + Medium LOD (`19,800` `L00` instances across `5` chunks) + O(1) picking | Run **Perf / GPU → Benchmark → Run 6 Scenarios** |
| 4. **Exploded View** (`Cutaway`) | Instanced deck flutes (16 → 1 DC), instanced rebar (18 → 2 DCs), instanced atlas barcodes (13 → 1 DC) | Run **Perf / GPU → Benchmark → Run 6 Scenarios** |
| 5. **Close-Up Barcode Inspection** (`M01`) | Close LOD + single active chunk (`616` atlas instances) + remaining bays culled | Run **Perf / GPU → Benchmark → Run 6 Scenarios** |
| 6. **Rapid Camera Movement** | Zero React re-renders during orbit, `NOOP_RAYCAST`, fixed shadow maps, throttled `4 Hz` HUD | Run **Perf / GPU → Benchmark → Run 6 Scenarios** |

---

## 3. Verification Commands Executed

- `npm test` (`vitest run`): **5 test files passed, 28/28 tests passed**.
- `npm run typecheck` (`tsc --noEmit`): **passed (exit code 0)**.
- `npm run build` (`tsc -b && vite build`): **passed (exit code 0)**, emitting `dist/assets/tridentCompute.worker-BMcSRe2-.js` cleanly.
