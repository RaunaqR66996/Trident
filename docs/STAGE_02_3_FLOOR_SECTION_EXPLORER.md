# Project Trident — Stage 02.3: Advanced Floor and Section Explorer
**Client:** Blue Ship Sync LLC  
**Model & UI Files:** `src/model/explorerModel.ts`, `src/components/ui/FloorSectionExplorerPanel.tsx`, `src/components/scene/CameraRig.tsx`, `src/components/scene/TridentScene.tsx`

---

## 1. Preserved Structural & Automation Baseline

Stage 02.3 leaves the underlying structural geometry (`src/model/structuralModel.ts`, `src/model/structuralFramework.ts`) and navigation grids (`src/model/automationField.ts`) untouched:
- `1,000 ft × 500 ft` footprint (`500,000 sq ft` / floor, `1,500,000 sq ft` gross across 3 levels)
- `66` structural columns (`100 ft × 100 ft` grid, `50` structural bays)
- `20,000` navigation nodes per floor (`60,000` nodes across `L00`, `L01`, `L02`)

---

## 2. Floor Explorer & Section Explorer

### Floor Explorer
- **All Levels (`ALL`)**: Displays `L00`, `L01`, and `L02` simultaneously.
- **L00 — Pallet Fulfillment** (`EL. +0'-0"`): Isolates ground slab-on-grade, foundation, L00 columns, and L00 navigation grid; hides L01/L02 completely.
- **L01 — Case Fulfillment** (`EL. +27'-0"`): Isolates L01 steel framing, decking, composite slab, columns, and L01 navigation grid.
- **L02 — Each Fulfillment** (`EL. +54'-0"`): Isolates L02 steel framing, decking, composite slab, upper columns, and L02 navigation grid.
- Selecting any floor automatically reframes the camera to fit the selected floor bounds.

### Section Explorer (`A`–`E`)
Each floor is divided into **5 inspection sections** along the building length (`2 × 5 = 10` structural bays per section):
- **Section A** (`Grid 1–3`, `M01`–`M42` col 1–2)
- **Section B** (`Grid 3–5`, col 3–4)
- **Section C** (`Grid 5–7`, col 5–6)
- **Section D** (`Grid 7–9`, col 7–8)
- **Section E** (`Grid 9–11`, col 9–10)

Supports **Entire Floor**, **Single Section**, **Multi-Section** (adjacent or non-adjacent with automatic boundary column deduplication), and **Single Structural Bay** via the clickable `10 × 5` miniature architectural floor plan.

---

## 3. Exploded View, X/Y/Z Clipping, Camera Modes & Performance

- **Vertical Exploded Separation (`0–80 ft`):** Visually separates `L00`, `L01`, and `L02` along `+Y` while preserving true engineering elevations (`0'`, `+27'`, `+54'`) in `structuralFramework` and `structuralModel`.
- **Interactive X / Y / Z Clipping Planes:** Independent enable, position slider, and cut-side flip (`⇄`) across all three axes (`X`, `Y`, `Z`).
- **Camera Modes:** Isometric (`1`), Top-down Orthographic (`2`), Front Elevation (`3`), Side Elevation (`4`), Perspective (`5`), **First-Person Walkthrough** (`6` — `WASD`/Arrows, drag mouse look, `Q`/`E` eye elevation, `Shift` sprint), Composite Cutaway (`7`), Fit Selected Section, and Reset View.
- **Selective Rendering & LOD:** Non-selected floors and bays are omitted from scene rendering; instanced meshes handle all columns, girders, beams, connections, slabs, and navigation barcodes, with camera-distance LOD throttling sub-pixel travel fiducials during zoomed-out multi-floor overviews.
