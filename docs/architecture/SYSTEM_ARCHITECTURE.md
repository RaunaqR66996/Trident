# Project TRIDENT — Technical & Facility System Architecture

**Organization:** Blue Ship Sync LLC  
**Stack:** React 18 · TypeScript · Three.js (`@react-three/fiber` + `@react-three/drei`) · Vite 5 · Vitest

---

## 1. Software & WebGL Rendering Architecture

Project TRIDENT runs inside a single continuous React Three Fiber `<Canvas>` backed by deterministic pure-TypeScript parametric engines, an optional Web Worker compute path, shared unit GPU instancing, and an integrated full-screen Engineering Showcase + Enterprise Presentation overlay.

```mermaid
flowchart TB
    Config["Parametric Configuration State<br/>(Structure, Zoning, Deployment, Z01-Z05, Walk)"]

    subgraph Compute["Deterministic Engineering Builders (src/)"]
        Worker["Web Worker (tridentCompute.worker.ts)<br/>Off-thread 3-Floor Automation Field"]
        CoreBuilders["Structural Model + Framing + Facility Deployment<br/>Zoning Analysis + Master Facility (Z01-Z05)"]
        SubBuilders["Inbound (Z01) + Reserve (Z04) + Outbound (Z03)<br/>Vertical Transport + TRIDENT Walk Graph & Colliders"]
        SpecsEngine["buildShowcaseLiveSpecs()<br/>Zero-Hardcoding Live Telemetry"]
    end

    subgraph Render3D["Unified Continuous 3D Canvas (Three.js / R3F)"]
        Instancing["Shared Geometry + InstancedMesh Batches<br/>24,045 Racks · 216 AMRs · 60,000 Floor Nodes"]
        StructureScene["Continuous L00 / L01 (+27 ft) / L02 (+54 ft)<br/>Steel Frame, Composite Decks & Luminaires"]
        OpenPlan["Open-Plan Z01-Z05 Markings, Guardrails &<br/>4 Retained Z05 Enclosed Suites"]
        CamRig["Unified CameraRig<br/>Engineering Ortho/Persp · TRIDENT Walk · 17 Showcase Presets"]
    end

    subgraph UI["Integrated Workspace & Showcase UI"]
        Toolbar["ViewportToolbar (Showcase Button + Menus)"]
        Inspectors["Right Inspector · Explorer · Context Menu · Walk HUD"]
        ShowcaseUI["EngineeringShowcasePage + ShowcaseGallery (Lightbox)<br/>+ ShowcasePresentationMode"]
    end

    Config --> Worker
    Config --> CoreBuilders
    Worker --> CoreBuilders
    CoreBuilders --> SubBuilders
    CoreBuilders --> SpecsEngine
    SubBuilders --> SpecsEngine

    CoreBuilders --> StructureScene
    CoreBuilders --> Instancing
    SubBuilders --> OpenPlan
    Instancing --> CamRig
    StructureScene --> CamRig
    OpenPlan --> CamRig

    SpecsEngine --> ShowcaseUI
    Toolbar --> ShowcaseUI
    Toolbar --> Inspectors
    ShowcaseUI -->|"Explore in 3D (handleExploreIn3D)"| CamRig
```

---

## 2. End-to-End Distribution Center Material Flow (`Z01–Z05` & `L00–L02`)

```mermaid
flowchart LR
    EXT["North Truck Yard<br/>24 Receiving Docks"] --> Z01

    subgraph Z01["Z01 · North Inbound Operations (1,000 × 180 ft)"]
        RCV["LPN Scan · DWS Arch<br/>QA / NPI / Lot / COO Check"]
        QUAR["Quarantine & Discrepancy Cage"]
        DEPAL["Depalletization & Empty Pallet Loop"]
        RCV -->|"Pass"| DEPAL
        RCV -.->|"Hold"| QUAR
    end

    Z01 -->|"Pathway A: Full Pallets"| L00
    Z01 -->|"Pathway B: Cases / Totes"| L01
    Z01 -->|"Pathway C: Each / Units"| L02

    subgraph Z02["Z02 · 3-Level Central Automation Core (1,000 × 500 ft)"]
        L00["L00 (+0 ft) · MPU Pallets<br/>7,614 Racks · 48 AMRs"]
        L01["L01 (+27 ft) · MCU Cases<br/>8,130 Racks · 72 AMRs"]
        L02["L02 (+54 ft) · MSU Each<br/>8,301 Racks · 96 AMRs"]
        VMT["Vertical Material Transport<br/>8 Lifts · 4 Transfer Conveyors"]
        L00 <--> VMT
        L01 <--> VMT
        L02 <--> VMT
    end

    subgraph Z04["Z04 · West Reserve Spine (220 × 860 ft)"]
        RES["8 Storage Modes · 1,560 Usable Pos<br/>Forklift / AMR / Pedestrian Lanes"]
    end

    Z01 -->|"Bulk Buffer"| Z04
    Z04 <-->|"Replenishment Cross-Aisles (L00/L01/L02)"| Z02

    subgraph Z03["Z03 · South Outbound Fulfillment (1,000 × 180 ft)"]
        SA["Stream A · FTL Pallets (8 Docks)"]
        SB["Stream B · Case & Robotic LTL (8 Docks)"]
        SC["Stream C · Each & Carton Parcel (8 Docks)"]
        EXC["Exception Hospitals (5 Diversion Triggers)"]
        SA -.-> EXC
        SB -.-> EXC
        SC -.-> EXC
    end

    L00 --> SA
    L01 --> SB
    L02 --> SC

    subgraph Z05["Z05 · East Admin & Support (140 × 860 ft · 2 Levels)"]
        CTRL["L01 Glazed Control Tower · Offices · Welfare · 2-hr MEP Suite"]
    end
```

---

## 3. Unified Coordinate Datum & Open-Plan Architecture

- **Coordinate Anchor (`0, 0, 0`):** Center of `Z02` Central Automation Core at `L00` finished floor elevation (`EL +0.0 ft`), spanning `X ∈ [-500, +500]` and `Z ∈ [-250, +250]` for `Z02`.
- **Compound Footprint (`X ∈ [-720, +640]`, `Z ∈ [-430, +430]`):**
  - `Z04` West Reserve extends along `X ∈ [-720, -500]`, full campus width `860 ft`.
  - `Z01` North Inbound spans `X ∈ [-500, +500]`, `Z ∈ [-430, -250]`.
  - `Z03` South Outbound spans `X ∈ [-500, +500]`, `Z ∈ [+250, +430]`.
  - `Z05` East Admin/Support occupies `X ∈ [+500, +640]`, full campus width `860 ft` across two levels.
- **Stage `05.2.11.2` Open-Plan Continuity:**
  - `internalPartitions` defaults to `false`, removing redundant solid walls between `Z01–Z05` across `L00`, `L01`, and `L02`.
  - Zones remain delineated by painted floor striping, dashed border markings, elevated steel safety rails (`42 in` on `L01`/`L02`), and green pedestrian crosswalks.
  - External compound walls and `4` intentional enclosed suites inside `Z05` (lobby, welfare wing, 2-hr MEP/transformer room, L01 glazed control tower) remain physically modeled and collision-checked.

---

## 4. TRIDENT Walk & Multi-Floor Fidelity (`Stages 05.2.11 – 05.2.11.2`)

- **No Floor Disappearance:** Standing on `L00` keeps `L01` (`+27 ft`) and `L02` (`+54 ft`) structurally active overhead (`walkFloorVisibilityMode = 'full_facility'`), exposing composite metal deck soffits, steel girders, columns, shaft openings, and industrial LED bay luminaires.
- **Personnel vs. Material Separation:** Dijkstra shortest-path routing (`findShortestWalkRoute`) restricts pedestrian navigation exclusively to personnel stairwells and passenger elevators—blocking routing onto material-only VRCs, dock pits, or fenced equipment cages.
- **Spatial-Hash Collision Engine:** `buildWalkCollisionGrid` indexes `24,391` bounding boxes across all levels and zones (`cellSize = 16 ft`) for smooth axis-sliding eye-level collision in `Walk` and `Street View` modes, while allowing unrestricted 3D camera freedom in `Fly` mode.

---

## 5. Repository Structure Overview

```text
src/
├── App.tsx                       # Unified workspace, camera presets, Walk HUD, Showcase mount
├── config/buildingConfig.ts      # Parametric configuration defaults & structural presets
├── model/                        # Structural columns, 3-level framing, automation fiducial fields
├── equipment/                    # Parametric racks, AMRs, stations, chargers, full facility deployment
├── zoning/                       # Master 500k sq ft/floor Z02 zoning engine
├── facility/                     # Z01-Z05 macro facility coordinate layout & open-plan rules
├── inbound/                      # Stage 05.2.2 Z01 Inbound operations & Path A/B/C routing
├── reserve/                      # Stage 05.2.3 Z04 Reserve storage parametric rack generator
├── outbound/                     # Stage 05.2.4 Z03 Outbound streams & exception diversions
├── vertical/                     # Stage 05.2.5 L00-L02 vertical material transportation
├── walk/                         # Stage 05.2.11 TRIDENT Walk nav graph, collision grid, tours
├── showcase/                     # Live spec builder, typed gallery/slide registry, ES asset imports & tests
├── components/
│   ├── scene/                    # Continuous R3F 3D scene, lighting, instanced subsystems, CameraRig
│   ├── ui/                       # Top CAD toolbar, Explorer, Inspectors, Context Menu
│   ├── walk/                     # TRIDENT Walk HUD, SVG Minimap, Search modal, Walkthrough cards
│   └── showcase/                 # EngineeringShowcasePage, ShowcaseGallery (+Lightbox), PresentationMode
└── workers/                      # Off-thread Web Worker automation topology compute
docs/
├── images/                       # 17 high-resolution WebGL captures directly from live TRIDENT app
├── demos/                        # 2 animated walkthrough GIFs assembled from genuine frames
├── engineering/                  # LIVE_ENGINEERING_SPECIFICATIONS.md
├── architecture/                 # SYSTEM_ARCHITECTURE.md
└── STAGE_*.md & audit/           # Stage engineering reports & feasibility audit ledger
scripts/
└── capture_showcase_assets.mjs   # Headless Chrome CDP script driving window.__TRIDENT_CAPTURE_API__
```
