# PROJECT TRIDENT — REMAINING DEVELOPMENT & MISSING SYSTEMS ROADMAP
**Audit Reference:** Phase 02 Stage 04.6 Baseline (`1,000 × 500 ft` × `3` Levels, `24,561` Racks, `216` AMRs, `34` Workstations)

---

## 1. Comprehensive Audit of 16 Missing Facility & Software Systems

| # | Missing System | Current State in TRIDENT | Engineering & Operational Gap to Resolve |
| :-: | :--- | :--- | :--- |
| 1 | **Vertical Pallet Elevators (VRC)** | `4` empty `20 × 20 ft` shaft holes on `L01` & `L02` (`M13, M18, M33, M38`) with header beams | Requires high-bay VRC hoistway framing, interlocked shaft safety doors, floor-level AMR handover queues on `L00/L01/L02`, and cycle-time throughput modeling (`pallets/hr`) |
| 2 | **Tote & Case Elevators (Spirals / Reciprocators)** | Not modeled (no vertical link between `L01` Case & `L02` Each) | Requires high-throughput vertical lift / spiral conveyors connecting receiving → `L01`/`L02` replenishment and `L02` packed cartons → `L00` shipping |
| 3 | **Parcel & Trunkline Conveyors** | Short stub conveyors attached inside isolated Stage `04.3/04.4` stations (`6–8 ft` length) | Needs full overhead ceiling-hung / mezzanine trunklines linking Outbound Case/Each stations to Shipping Sorters and Merge subsystems |
| 4 | **Receiving Docks & Apron** | Zero exterior dock doors or leveling pits (`Stage 01` ends at slab edge) | Requires dock doors (`e.g. 16–24` North/West receiving bays), dock levelers, dock locks, staging lanes, and forklift-to-AMR depalletizing handoff |
| 5 | **Shipping Docks & Cross-Dock** | Staging pad inside `pallet_outbound` only | Needs exterior South/East shipping dock doors, sortation spurs, trailer-loading staging lanes, and BOL seal/BOL check stations |
| 6 | **Truck Yards & Site Civil** | Generic gray ground pad (`sitePlanePaddingFt = 320 ft`) | Requires asphalt apron, dolly pads, trailer parking stalls, guard shack, gatehouse security, detention pond, and turning radii for WB-67 trailers |
| 7 | **Building Envelope & Curtain Wall** | Exposed concrete slabs & open steel perimeter (`0` walls or roof) | Needs insulated metal panels (IMP) or tilt-up perimeter walls, clerestory windows, expansion joints, standing-seam roof deck, RTUs, and exit stair cores / ADA egress doors |
| 8 | **Fire Protection & ESFR Sprinklers** | Not modeled (`ESFR` clearance unverified) | Requires NFPA 13 high-piled storage sprinkler design, in-rack sprinkler drops (or high-pressure ceiling heads), fire pumps, riser rooms, smoke/heat vents, and **strict verification of deflector-to-rack top clearance** |
| 9 | **Electrical Infrastructure & Power Distribution** | Placeholder cabinet & busway boxes in Stage `04.5` models | Requires MV utility transformer pad, main switchboard room (`480V 3-phase`), MDP risers per floor, UPS backup for servers/controls, charger branch panels, and harmonic mitigation |
| 10 | **HVAC, Battery Thermal & Ventilation** | Zero mechanical modeling | Requires conditioned ambient envelope (`L00/L01/L02`), battery-charging heat rejection (`kW → BTU/hr`), smoke exhaust, and destratification fans |
| 11 | **Network & RF Localization Infrastructure** | Barcode floor grid represents optical fiducials only | Needs redundant PoE switches, overhead industrial Wi-Fi 6/6E or private 5G AP coverage grid, safety PLC Fiber ring, and floor fiducial survey tolerance specs |
| 12 | **Robot Traffic & Dispatch Simulation** | Static placement + isolated turntable/station animations (`Stages 04.2–04.5`) | Needs discrete-event / tick-based multi-agent simulator (`216+` AMRs), A*/CBS reservation solver, deadlock prevention, speed/acceleration physics, and battery SoC tracking |
| 13 | **Inventory & SKU Slotting Simulation** | Racks toggle Loaded vs Empty globally without SKU identity | Needs compartment-level inventory state (`MPU/MCU/MSU` bin contents), replenishment threshold triggers, and velocity ABC slotting |
| 14 | **Order Fulfillment & Wave Simulation** | Excluded by Stage `04.4` / `04.6` instructions | Needs order generator (lines/order, picks/hr), wave batching, Put-Wall cubby contention modeling, and shipping cutoff tracking |
| 15 | **WMS / WES / Fleet WCS Integration** | Zero enterprise APIs or persistence | Needs REST/gRPC telemetry adapters, WCS mission queue schema, exception workflow persistence, and health monitoring |
| 16 | **Structural & Geotechnical Feasibility Validation** | Preliminary geometry placeholders (`PRELIMINARY` flags everywhere) | Requires stamped Structural PE analysis: rack leg point-load punching shear on `0.75 ft` composite concrete slabs, column buckling at `27 ft` unbraced length, lateral bracing / seismic diaphragm design |

---

## 2. Internal Technical Debt & Software Refactoring Priorities

1. **Worker Offload Gap (`facilityDeploymentEngine.ts` + `tridentCompute.worker.ts`):**
   - *Fix `L00` Shaft Exclusion Mismatch:* Ensure `l00Field` in `tridentCompute.worker.ts` respects vertical transfer shaft exclusion rects (or ground-level vertical lift landing pads) and update `facilityDeployment.test.ts` to construct `L01`/`L02` with `excludeRects` so test counts match live runtime (`24,561` racks vs stale `24,575`).
   - Move `buildFacilityDeployment` inside the Web Worker alongside `generateAutomationField` to eliminate main-thread UI pauses when adjusting sliders.
2. **Double-Counting Area Metric Fix (`EquipmentManagerPanel.tsx` / `facilityDeploymentEngine.ts`):**
   - Separate **"Non-Storage Support Footprint (`Stations + Charging + Maint`)"** (`~44,828 sq ft`) from **"Rack Steel Footprint (`~354,785 sq ft`)"** so UI metrics never imply `equipmentFootprintSqFt + remainingUsableStorageSqFt = grossAreaSqFt` (they currently overlap on rack cells!).
3. **UI & 3D Code Modularization (`EquipmentLibraryPanel.tsx` & Stage Scene Files):**
   - `EquipmentLibraryPanel.tsx` is `2,378 LOC` and `App.tsx` is `1,320 LOC` with ~50 state variables. Split into focused domain sub-panels (`RackInspectorTab`, `AmrInspectorTab`, `InductionInspectorTab`, `OutboundInspectorTab`, `ChargingInspectorTab`) and use `useReducer` / Zustand store for clean state separation.
   - Extract duplicated `InstancedBatch`, `DimensionSprite`, and material dictionaries shared identically across 5 scene stage components (`EquipmentLibraryStage`, `RobotInspectionStage`, `InductionStationStage`, `OutboundStationStage`, `ChargingMaintenanceStage`) into `src/components/scene/sharedInstancing.tsx`.
4. **GPU Batch Allocation Optimization (`FacilityEquipmentLayer.tsx`):**
   - Pre-convert station `boxes`/`cyls` dynamic JS number arrays directly into `Float32Array` once inside `useMemo` rather than allocating `new Float32Array(b.boxes)` in JSX render scope.
   - Add WebGL `webglcontextlost` recovery & React `ErrorBoundary` around `<Canvas>`.
5. **Production Bundle Splitting (`vite.config.ts`):**
   - Current single main chunk is `1,475.56 kB` (`391.13 kB` gzipped). Configure `manualChunks` (`three-vendor`, `equipment-lib`, `audit-ui`) to get fast incremental caching and stay under Vite's `500 kB` threshold.

---

## 3. Recommended Stage 05 → Stage 08 Roadmap

- **Phase 03 / Stage 05.1 — Technical Debt, Area Accounting Fix & Bundle Split:** Fix `L00` shaft worker exclusion bug, split monolith components, eliminate render allocations in `FacilityEquipmentLayer`, add React `ErrorBoundary`.
- **Phase 03 / Stage 05.2 — Vertical Conveyance, Trunklines & Exterior Docks:** Model VRC lifts/spirals inside `M13/M18/M33/M38`, add North receiving docks, South shipping docks, perimeter envelope walls, and overhead takeaway conveyors.
- **Phase 04 / Stage 06.1 — Multi-Agent Fleet & Battery Simulation (DES):** Implement real pathfinding + reservation-table collision avoidance over the `60,000`-node graph + realistic SoC discharge & charger queueing to finally validate **charger-to-robot ratios** and **fleet sizing**.
- **Phase 04 / Stage 06.2 — Throughput & WES/WCS Validation:** Drive Induction/Outbound station demand curves from realistic SKU order profiles, Put-Wall utilization, and VRC elevator contention.
- **Phase 05 / Stage 07 — Structural PE, ESFR & Electrical Sign-Off:** Export geometry/load matrices (`3.0 ft` col / `0.75 ft` composite slab / `100 ft` bay / `2,980 lb` MPU dynamic loads) to ETABS/RAM/RISA for PE validation and NFPA 13 sprinkler layout sign-off.
