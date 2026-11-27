# STAGE 05.2.11 — TRIDENT Walk (Immersive Facility Navigation Engine)

## Architecture & Preservation
TRIDENT Walk is integrated directly inside the single existing Three.js / React Three Fiber `<Canvas>` (`TridentScene.tsx`) with zero duplicate scenes, geometry, or equipment registries. Switching into and out of immersive modes snapshots and restores the exact prior engineering view (`viewPreset`, camera position/target/zoom/FOV, active floor filter, and inspector visibility) without rebuilding `Z01–Z05` models.

## Implemented Navigation Modes
1. **Engineering View (`engineering`)**: Existing isometric, plan, orthographic, section cutaway, and Equipment Lab presets.
2. **Street View (`street_view`)**: Node-based 360° pan/tilt camera, clickable directional pathway arrows, click-to-move / double-click navigation, FOV zoom (`30°–95°`), orientation reset, and history Back button.
3. **Walk Mode (`walk`)**: Frame-rate-independent WASD + Shift sprint, smooth acceleration/deceleration, mouse drag look, configurable eye height (`4.0–8.0 ft`, default `5.5 ft`), floor elevation locking (`L00/L01/L02`), and 2D spatial-hash collision resolution against structural columns, racks, stations, and blocks.
4. **Fly Mode (`fly`)**: Unrestricted 3D virtual engineering inspection (`WASD` + `E/Q`).
5. **Robot POV (`robot_pov`)**: Simulated `1.65 ft` AMR-chassis perspective.
6. **Guided Tour (`guided_tour`)**: Automated waypoint playback across 9 operational journeys plus user-created custom tours persisted in `localStorage`.

## Multi-Floor Access & Route Finding
- **Personnel Access Separation**: Floor transitions across `L00 (+0 ft)`, `L01 (+27 ft)`, and `L02 (+54 ft)` route strictly via 4 modeled **personnel stairs & personnel elevators** (`TRD-PERS-STAIR-NW`, `TRD-PERS-STAIR-SE`, `TRD-PERS-ELEV-E`, `TRD-PERS-ELEV-W`). Material-only vertical lifts (`TRD-VMT-*`) are explicitly excluded.
- **Dijkstra Routing & Restricted Destinations**: `findShortestWalkRoute()` computes connected multi-floor routes and identifies unreachable restricted MHE enclosures.

## Core Components & Modules
- [tridentWalkTypes.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/tridentWalkTypes.ts)
- [walkNavigationGraph.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/walkNavigationGraph.ts)
- [walkCollisionGrid.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/walkCollisionGrid.ts)
- [walkSearchIndex.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/walkSearchIndex.ts)
- [walkGuidedTours.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/walkGuidedTours.ts)
- [TridentWalkLayer.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/TridentWalkLayer.tsx)
- [CameraRig.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/CameraRig.tsx)
- [TridentScene.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/TridentScene.tsx)
- [TridentWalkHud.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/walk/TridentWalkHud.tsx), [FacilityMinimap.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/walk/FacilityMinimap.tsx), [FacilitySearchModal.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/walk/FacilitySearchModal.tsx), [WalkEquipmentCard.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/walk/WalkEquipmentCard.tsx), [WalkGuidedTourPanel.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/walk/WalkGuidedTourPanel.tsx)

## Known Limitations
- Multi-floor stair transitions warp smoothly across vertical connector nodes rather than animating individual stair steps along helical flights.
- Rack search indexes sampled representative IDs per bay/floor (`~40 per level`) rather than allocating `24,045` simultaneous DOM search nodes.
- Real runtime FPS / draw-call / memory metrics are sampled dynamically via `PerformanceProbe` during WebGL rendering rather than hardcoded static claims.

---

## Stage 05.2.11.1 — Immersive Multi-Floor Environment Correction

### Identified Root Causes
1. **Default Floor Isolation (`floorSpecificRendering: true`)**: Unmounted `L01 (+27 ft)` and `L02 (+54 ft)` across slabs, columns, steel framing, and equipment whenever navigating on `L00`.
2. **Partial Section & Opacity Leakage**: Inherited `slabOpacity: 0.88` (forcing `depthWrite: false`), translucent exterior/interface walls, disabled `roofs`, and partial-module explorer filters clipped surrounding building zones during Walk entry.
3. **Single-Sided Signage & Close-Range Near Plane**: Zone signage `<Text>` appeared mirrored from reverse angles, and `PerspectiveCamera` `near={1}` clipped nearby surfaces at human eye scale.

### Implemented Corrections
- Created [walkVisibilityModel.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/walkVisibilityModel.ts) decoupling floor navigation (`L00/L01/L02`) from rendering visibility via 5 explicit **Floor Visibility Modes** in `TridentWalkHud` (`full_facility` default, `current_floor_only`, `transparent_upper`, `structural_view`, `cutaway_view`).
- Updated [ConcreteFloorsLayer.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/ConcreteFloorsLayer.tsx) with per-level concrete & corrugated steel deck materials supporting opaque solid underside rendering (`transparent: false, depthWrite: true, side: THREE.DoubleSide`) and selective upper-floor transparency.
- Updated [MasterFacilityEnvelopeLayer.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/MasterFacilityEnvelopeLayer.tsx) with `immersiveOpaqueEnvelopes` (opaque exterior walls, opaque roofs, and split interior transfer portals between zones so sightlines are physically obstructed while walkways remain passable).
- Updated [TridentWalkLayer.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/TridentWalkLayer.tsx) with GPU-instanced industrial ceiling luminaires on L00/L01/L02 soffits, `<Billboard>` orientation for node markers, and back-to-back `FrontSide` zone signage.
- Updated [CameraRig.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/CameraRig.tsx) with `near={0.35}`, zero camera roll (`cam.rotation.z = 0`), full `±81°` vertical pitch, `68°` default human-scale FOV, and ground-plane floor-penetration clamping.

---

## Stage 05.2.11.2 — Open-Plan Facility Architecture

- **Removed Obsolete Inter-Zone Partitions**: Removed solid zone-dividing walls between `Z01` (Inbound), `Z02` (Automation Core), `Z03` (Outbound), `Z04` (Reserve Storage), and the `Z05` East Administration concourse across `L00`, `L01`, and `L02`, including the opaque quarantine/segregation box in [InboundOperationsLayer.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/InboundOperationsLayer.tsx) (replaced with open safety framing).
- **Preserved Envelope, Structure & Retained Enclosures**: Preserved the external compound wall (with yard entry portals), roofs, columns, girders, beams, floor slabs, vertical lift shafts, equipment safety guarding, and 4 retained Z05 enclosures (`TRD-ENC-MEP-FIRE` 2-hr fire-rated switchgear room, `TRD-ENC-OPS-OFFICE`, `TRD-ENC-WELFARE`, and `TRD-ENC-CTRL-TOWER` L01 glazed overlook).
- **Open-Plan Demarcation & Fall Protection**: Added painted floor boundary lines, dashed zone stripes, designated green pedestrian concourse & white zebra crosswalks, blue AMR transfer highway lanes, and GPU-instanced yellow tubular guardrails protecting `L00` equipment flanks plus open `L01`/`L02` fall-protection edges in [MasterFacilityEnvelopeLayer.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/scene/MasterFacilityEnvelopeLayer.tsx).
- **Synchronized Collision, Routing & Minimap**: Removed inter-zone barrier colliders in [walkCollisionGrid.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/walkCollisionGrid.ts) while adding external perimeter walls, vertical shafts, and retained Z05 room enclosures with walkable doorways; expanded multi-zone crossings in [walkNavigationGraph.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/walk/walkNavigationGraph.ts); updated [FacilityMinimap.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/walk/FacilityMinimap.tsx) to show a solid outer perimeter, dashed open-plan zones, and solid enclosed Z05 rooms.
- **Display Engineering Comparison Toggle**: Added an **OFF-by-default** `Internal Partitions` toggle (`VisibilityState.internalPartitions = false`) under the `Display` dropdown in [ViewportToolbar.tsx](file:///c:/Users/Raunaq/Downloads/Trident/src/components/ui/ViewportToolbar.tsx) to overlay translucent legacy partitions for comparison without adding collisions.


