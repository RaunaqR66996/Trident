# Project Trident — Stage 02.2: Three-Level Concrete Floor Surfaces & Composite Decking
**Client:** Blue Ship Sync LLC  
**Model Files:** `src/config/buildingConfig.ts`, `src/model/structuralFramework.ts`, `src/components/scene/ConcreteFloorsLayer.tsx`, `src/components/scene/ExplodedFloorDetail.tsx`

> **STRUCTURAL ENGINEERING DISCLAIMER:** All slab thicknesses (`1.00 ft` ground slab-on-grade, `0.75 ft` elevated concrete composite slabs, `0.25 ft` steel decking) and structural member sizes are **conceptual visualization placeholders**. They are **not** engineered for a fully loaded automated warehouse and must be validated by a licensed Structural Engineer of Record.

---

## 1. Three Operational Floor Levels (`L00`, `L01`, `L02`)

| Level | Floor Assembly | Top of Steel | Deck Top | Concrete Thickness | Concrete FFL | Clear Operating Height Below |
|---|---|---:|---:|---:|---:|---|
| **L00 (Ground)** | Reinforced Concrete Slab-on-Grade | — | — | `1.00 ft` (`slabThicknessFt`) | `EL. +0'-0"` | `20.00 ft` above (`EL. +18'-0"` clear env.) |
| **L01 (First)** | Composite Concrete + Steel Decking | `EL. +26'-0"` | `EL. +26'-3"` | `0.75 ft` (`firstFloorSlabThicknessFt`) | `EL. +27'-0"` | `20.00 ft` clear (DSG) / `18.50 ft` (Truss) |
| **L02 (Second)** | Composite Concrete + Steel Decking | `EL. +53'-0"` | `EL. +53'-3"` | `0.75 ft` (`secondFloorSlabThicknessFt`) | `EL. +54'-0"` | `20.00 ft` clear (DSG) / `18.50 ft` (Truss) |

- Continuous `3 × 3 × 72 ft` dark-grey concrete structural columns transfer vertical loads from `L02` and `L01` down to the foundation (`EL. -5'-0"`).
- All primary girders, trusses, and secondary beams sit **strictly beneath** the steel decking and composite concrete slab (`topOfSteel < FFL`), guaranteeing zero exposed beams above the robot operating floor.

---

## 2. Preserved Shaft Openings & Multi-Level Floor Barcodes

- Vertical material transfer openings (`M13`, `M18`, `M33`, `M38`, and any reassigned `vertical_transport` bays) are cleanly cut out of both `L01` and `L02` steel decking and composite concrete slabs (`ExtrudeGeometry` holes aligned with `HDR` header beams).
- Navigation grids on `L00`, `L01`, and `L02` place storage (`ST`/`BF`) and travel (`HW`/`TR`) barcodes directly on each level's upper troweled concrete finish while marking open shaft voids `RS` (`obstructed: true`, `barcodeType: 'none'`).

---

## 3. Interactive Visibility, Transparency & Exploded Cross-Section

- **Slab Visibility & Opacity:** Independent toggles for `L00 Slab`, `L01 Slab`, `L02 Slab`, `Steel Deck`, and global `Slabs`/`Steel Deck` layer buttons, plus a `15%–100%` Slab Opacity slider to see beams, decking, and load paths through the concrete floors.
- **Exploded Cross-Sectional View (`Exploded` / `Key 6`):** Separates a `44 × 44 ft` cutaway bay vertically with a `0%–100%` slider showing surface barcodes, concrete composite slab, orthogonal steel rebar mesh, 3D corrugated steel decking, secondary beams, primary girder/truss/hybrid framing, connection collars, and columns/slab-on-grade.
