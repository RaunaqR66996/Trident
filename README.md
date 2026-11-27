# Project TRIDENT — Blue Ship Sync LLC

**Three-Level Automated Distribution Center Digital Twin & Immersive Facility Showcase**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-0284C7?style=flat-square&logo=typescript&logoColor=white)](package.json)
[![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-WebGL-0F172A?style=flat-square)](package.json)
[![Vitest](https://img.shields.io/badge/Tests-Vitest_Verified-0284C7?style=flat-square)](src/)

Project TRIDENT is an integrated 3D warehouse engineering platform, parametric subsystem configurator, and Google Street View-inspired digital twin built for **Blue Ship Sync LLC**. It unifies structural steel engineering, three-story autonomous mobile robot (AMR) fulfillment, inbound receiving, high-bay reserve storage, multi-stream outbound shipping, vertical conveyance, and an interactive in-app **Engineering Showcase & Enterprise Presentation Mode** inside a single continuous React Three Fiber application.

![Project TRIDENT Complete Facility Isometric Overview](docs/images/01-facility-isometric.png)

> [!IMPORTANT]
> **Modeled Digital-Twin Specifications vs. Operating Capacity**  
> All geometry, bay counts, rack counts, and fleet sizing numbers in this repository describe **conceptual parametric digital-twin models** generated live from source algorithms. They are **not** PE-stamped structural load-bearing calculations, certified NFPA 13 sprinkler approvals, or discrete-event simulation (DES)-validated operating capacities. See [`docs/engineering/LIVE_ENGINEERING_SPECIFICATIONS.md`](docs/engineering/LIVE_ENGINEERING_SPECIFICATIONS.md) and [`docs/audit/TRIDENT_ENGINEERING_ASSUMPTIONS.md`](docs/audit/TRIDENT_ENGINEERING_ASSUMPTIONS.md).

---

## Key Platform Capabilities

- **Unified Five-Zone Open-Plan Campus (`Z01–Z05`):** A continuous `1,360 × 860 ft` distribution center uniting North Inbound (`Z01`), a three-level Central Automation Core (`Z02`), South Outbound (`Z03`), West Reserve Storage (`Z04`), and two-story East Administration & Support (`Z05`).
- **Three Synchronized Handling Levels (`L00`, `L01`, `L02`):** Full-pallet (`MPU` at `EL +0.0 ft`), case/tote (`MCU` at `EL +27.0 ft`), and individual unit (`MSU` at `EL +54.0 ft`) fulfillment tiers above one `1,000 × 500 ft` steel core.
- **Integrated Engineering Showcase & Presentation Mode:** Accessible directly from the **Showcase** button in the workspace command bar—combining Blue Ship Sync branding, live facility KPIs computed from active 3D scene models, filterable 17-shot gallery with 300% zoom lightbox, animated demos, and a 10-slide fullscreen presentation deck with one-click **"Explore in 3D"** deep links.
- **TRIDENT Walk Immersive Navigation (`Stages 05.2.11 – 05.2.11.2`):** Human-scale Street View, WASD Walk, Free-Flight Fly, Robot POV, 9 Guided Tours, continuous overhead multi-floor ceilings, open-plan cross-zone sightlines, spatial-hash collision, and synced SVG minimap shortest-path routing.

---

## Animated Facility Walkthroughs

| Complete Multi-Subsystem Tour (`Z01–Z05` & `L00–L02`) | TRIDENT Walk Multi-Floor Indoor/Outdoor Navigation |
| :---: | :---: |
| ![Project TRIDENT Facility Overview GIF](docs/demos/trident-facility-overview.gif) | ![TRIDENT Walk Navigation GIF](docs/demos/trident-walk-navigation.gif) |

*All screenshots and animated GIFs were captured directly from the live Project TRIDENT WebGL application using headless Chrome DevTools (`scripts/capture_showcase_assets.mjs`).*

---

## Enterprise Presentation Mode

Project TRIDENT includes an integrated **10-slide fullscreen Enterprise Presentation Mode** designed for executive briefings and architecture reviews without leaving the 3D application. Launch it via **Showcase** (top-right workspace toolbar) → **Presentation Mode**.

- **Executive Briefing Interface:** Deep navy, white, steel-grey, and cyan theme with slide progress bar, clickable dot navigation, `7s` Auto-Play mode, and browser Fullscreen support.
- **Live Telemetry & Zero Fabrication:** Every slide pulls campus area, rack/AMR counts, reserve positions, vertical lift counts, and Walk nodes live from `buildShowcaseLiveSpecs` while clearly tagging values as modeled conceptual specs.
- **Direct 3D Deep-Linking:** Every slide pairs high-resolution screenshots or animated GIF sequences with a dedicated **"Explore in Live 3D"** action button and keyboard controls (`←` / `→` to navigate, `Space` to toggle Auto-Play, `Esc` to return to the 3D viewport).

![Project TRIDENT Enterprise Presentation Mode — Slide 01 Hero](docs/images/18-presentation-mode-hero.png)

| Slide Preview | Captured Screen | Slide Highlights & Live 3D Action |
| :--- | :---: | :--- |
| **Slide 03 — Three Handling Levels** | ![](docs/images/19-presentation-mode-levels.png) | Side-by-side `L00` (MPU), `L01` (MCU `+27 ft`), and `L02` (MSU `+54 ft`) views → *Inspect L01 Case Level in 3D* |
| **Slide 07 — Outbound & VMT Streams** | ![](docs/images/20-presentation-mode-operations.png) | Live animated overview sequence paired with `Z03` FTL/LTL/Parcel dispatch wing → *Inspect Z03 Outbound in 3D* |
| **Slide 08 — TRIDENT Walk Digital Twin** | ![](docs/images/21-presentation-mode-walk.png) | Animated Walk sequence + Street View, Open-Plan Crossing & Minimap strip → *Launch Open-Plan Walk in 3D* |

<details>
<summary><strong>Complete 10-Slide Presentation Deck Agenda & Live 3D Links</strong></summary>

| Slide | Section Eyebrow | Slide Title | Live 3D Transition Button |
| :---: | :--- | :--- | :--- |
| **01** | `BLUE SHIP SYNC LLC · ENTERPRISE DIGITAL TWIN` | Project TRIDENT — Automated Distribution Center Architecture | `Open Full Facility in 3D` |
| **02** | `LIVE MODELED SPECIFICATIONS` | Real-Time Model Quantities vs. Conceptual Assumptions | `Inspect Master Plan in 3D` |
| **03** | `MULTI-LEVEL FULFILLMENT ENGINE` | Three Synchronized Handling Levels: MPU, MCU & MSU | `Inspect L01 Case Level in 3D` |
| **04** | `STRUCTURAL ENGINEERING & OPEN-PLAN DESIGN` | 100 × 100 ft Structural Steel Grid & Composite Decks | `Inspect Structural Frame in 3D` |
| **05** | `PARAMETRIC AUTOMATION & SINGLE-LANE NAV` | Dense Rack Arrays, Autonomous Robots & Fiducial Grid | `Inspect Automation Cell in 3D` |
| **06** | `Z01 INBOUND & Z04 RESERVE STORAGE` | Receiving Verification Pathways & 8-System Reserve Spine | `Inspect Z01 Inbound in 3D` |
| **07** | `Z03 OUTBOUND & VERTICAL MATERIAL FLOW` | Full Pallet FTL, Case LTL & Unit Parcel Dispatch Streams | `Inspect Z03 Outbound in 3D` |
| **08** | `IMMERSIVE DIGITAL TWIN — TRIDENT WALK` | Google Street View-Inspired Multi-Floor Facility Walkthrough | `Launch Open-Plan Walk in 3D` |
| **09** | `REAL-TIME WEBGL & SOFTWARE ARCHITECTURE` | GPU-First Instancing, Web Worker Offload & Test Rigor | `Open Fly Inspection in 3D` |
| **10** | `ENGINEERING ROADMAP — STAGES 05 TO 07` | Path to Fleet Simulation, Throughput Proof & PE Sign-Off | `Return to Full 3D Facility` |

</details>

---

## Live Modeled Facility Specifications (Default Model)

Full tables, disclaimers, and parameter breakdowns are documented in [`docs/engineering/LIVE_ENGINEERING_SPECIFICATIONS.md`](docs/engineering/LIVE_ENGINEERING_SPECIFICATIONS.md).

| Subsystem / Dimension | Live Modeled Value | Breakdown / Notes |
| :--- | :--- | :--- |
| **Master Compound Envelope** | **`1,360 × 860 ft`** (`+72.0 ft` roof) | `1,169,600 sq ft` footprint · `2,290,000 sq ft` gross area (`2,215,044 sq ft` usable) |
| **Core Structural Grid (`Z02`)** | **`1,000 × 500 ft` × `3` levels** | `50` bays/floor (`100 × 100 ft`) · `66` steel columns · `786` framing members · `8` shafts |
| **Fulfillment Levels (`L00 / L01 / L02`)** | **`1,500,000 sq ft` gross core** | `L00` (`+0 ft`): `7,614` MPU · `L01` (`+27 ft`): `8,130` MCU · `L02` (`+54 ft`): `8,301` MSU |
| **Deployed Automation Assets** | **`24,045` Racks · `216` AMRs** | `16` Induction · `18` Outbound · `32` Chargers · `6` Maint Bays · `60,000` Fiducial Nodes |
| **Z01 North Inbound (`1,000 × 180 ft`)** | **`24` Docks · `3` Pathways (`A/B/C`)** | `50` selectable assets: trailer aprons, LPN/DWS arches, QA/NPI, quarantine, depalletizers |
| **Z04 West Reserve (`220 × 860 ft`)** | **`8` Storage Modes · `1,560` Usable Pos** | `1,708` theoretical positions (`8.25` usable pos / `1,000 sq ft`) · Forklift/AMR/Ped lanes |
| **Z03 South Outbound (`1,000 × 180 ft`)** | **`24` Docks (`8` FTL / `8` LTL / `8` Parcel)** | `56` assets · Streams A/B/C + `2` Exception Hospitals covering `5` exception diversion triggers |
| **Vertical Material Transport** | **`8` Vertical Lifts · `4` Transfers** | `19` floor openings connecting `L00–L02` across `7` vertical equipment profiles |
| **TRIDENT Walk Spatial Twin** | **`90` Nav Nodes · `24,391` Colliders** | `4` personnel-only stair/elevator cores · Open-plan default (`internalPartitions: false`) |

---

## Visual Engineering Gallery

| View | Preview | Engineering Focus |
| :--- | :---: | :--- |
| **Top-Down Master Layout** | ![](docs/images/02-master-layout-top.png) | Non-overlapping `Z01–Z05` plan allocation, open-plan boundary stripes, dock aprons |
| **Exploded Slab & Steel Stack** | ![](docs/images/03-exploded-floor-architecture.png) | Columns, girders, infill beams, metal deck flutes, rebar mesh, concrete & barcodes |
| **L01 Case Fulfillment (`+27 ft`)** | ![](docs/images/05-level-l01-case.png) | `8,130` MCU racks, `72` AMRs, fall-protection guardrails, elevated stations |
| **Z02 Automation Cell (`Bay M12`)** | ![](docs/images/08-automation-equipment-racks.png) | High-density GPU-instanced racks, AMRs, induction workstations & charging stalls |
| **Z01 Inbound Operations** | ![](docs/images/09-inbound-operations-z01.png) | Receiving docks, verification benches, quarantine fencing & L00/L01/L02 risers |
| **Z03 Outbound Operations** | ![](docs/images/10-outbound-operations-z03.png) | Dedicated FTL, robotic mixed-SKU LTL, and automated Parcel shipping wings |
| **Z04 Reserve Storage Spine** | ![](docs/images/11-reserve-storage-z04.png) | Selective, double-deep & bulk storage feeding core replenishment lanes |
| **TRIDENT Walk Street View** | ![](docs/images/14-trident-walk-street-view.png) | Eye-level `L00` aisle navigation showing overhead `L01` soffits, beams & luminaires |
| **Open-Plan Interior & Minimap** | ![](docs/images/17-interactive-minimap-routing.png) | Z01–Z02 crossing with safety rails, SVG minimap FOV & `L00→L02` personnel route |

All 17 high-resolution captures live in [`docs/images/`](docs/images/).

---

## System & Material Flow Architecture

Details and software module mappings are documented in [`docs/architecture/SYSTEM_ARCHITECTURE.md`](docs/architecture/SYSTEM_ARCHITECTURE.md).

```mermaid
flowchart LR
    Z01["Z01 North Inbound<br/>24 Docks · LPN/DWS/QA · Paths A/B/C"]
    Z02["Z02 Core (L00 / L01 / L02)<br/>24,045 Racks · 216 AMRs · 8 Lifts"]
    Z04["Z04 West Reserve<br/>8 Storage Systems · 1,560 Usable Pos"]
    Z03["Z03 South Outbound<br/>Streams A (FTL) / B (LTL) / C (Parcel)"]

    Z01 -->|"Path A->L00 · B->L01 · C->L02"| Z02
    Z01 -->|"Bulk Buffer"| Z04
    Z04 <-->|"Replenishment Cross-Aisles"| Z02
    Z02 -->|"Sorted Dispatch"| Z03
```

---

## Development Timeline & Roadmap

| Stage | Milestone | Engineering Documentation |
| :--- | :--- | :--- |
| **Stage 01–01.4** | Column Grid & Optical Fiducial Field | [`docs/STAGE_01_4_AUTOMATION_FIELD.md`](docs/STAGE_01_4_AUTOMATION_FIELD.md) |
| **Stage 02.1–02.5** | 3-Level Steel Framing, Slabs, Explorer & GPU Instancing | [`docs/STAGE_02_5_GPU_OPTIMIZATION_REPORT.md`](docs/STAGE_02_5_GPU_OPTIMIZATION_REPORT.md) |
| **Stage 03.1–04.7** | Parametric Equipment Library, Deployment & Compatibility Audit | [`docs/STAGE_04_7_ENGINEERING_COMPATIBILITY_REMEDIATION.md`](docs/STAGE_04_7_ENGINEERING_COMPATIBILITY_REMEDIATION.md) |
| **Stage 05.0** | Master Core Zoning Editor & CAD Workspace | [`docs/STAGE_05_0_MASTER_FACILITY_ZONING.md`](docs/STAGE_05_0_MASTER_FACILITY_ZONING.md) |
| **Stage 05.2.1–05.2.5** | Full `Z01–Z05` Facility & Inbound/Reserve/Outbound/VMT Subsystems | [`docs/STAGE_05_2_5_VERTICAL_TRANSPORT.md`](docs/STAGE_05_2_5_VERTICAL_TRANSPORT.md) |
| **Stage 05.2.11–05.2.11.2** | TRIDENT Walk, Continuous Multi-Floor Ceilings & Open-Plan DC | [`docs/STAGE_05_2_11_TRIDENT_WALK.md`](docs/STAGE_05_2_11_TRIDENT_WALK.md) |

**Upcoming Horizons** ([`docs/audit/TRIDENT_REMAINING_DEVELOPMENT.md`](docs/audit/TRIDENT_REMAINING_DEVELOPMENT.md)):
1. **Phase 03:** Full Web Worker deployment offload, Vite `manualChunks` bundle splitting, and React WebGL recovery boundaries.
2. **Phase 04 (DES):** Multi-agent A*/CBS robot dispatch simulation, charger battery modeling, ABC slotting, and throughput validation.
3. **Phase 05 (PE):** Structural PE point-load/seismic sign-off and NFPA 13 ESFR high-piled fire protection engineering.

---

## Getting Started Locally

```powershell
# Install dependencies
npm install

# Launch development server (http://localhost:5173)
npm run dev

# Run full Vitest automated test suite
npm test

# Type-check strict TypeScript project
npm run typecheck

# Build production bundle
npm run build
```

Once running in the browser, click **Showcase** in the top-right workspace toolbar to browse the integrated Engineering Showcase page, open high-resolution zoomable screenshots, launch **Presentation Mode**, or click **Explore in 3D** on any view to jump straight into the live WebGL model.
