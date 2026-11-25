# Project Trident — Stage 02.1: Primary Structural Framework
**Client:** Blue Ship Sync LLC  
**Model Files:** `src/config/buildingConfig.ts`, `src/model/structuralFramework.ts`, `src/components/scene/StructuralFrameworkLayer.tsx`, `src/components/scene/LoadPathLayer.tsx`, `src/components/scene/SectionCutPlane.tsx`

> **STRUCTURAL ENGINEERING DISCLAIMER:** All member profiles, girder depths, beam spacings, connection collars, and elevation placeholders in Stage 02.1 are **conceptual visualization assumptions only**. Project Trident makes **no claim of structural load-bearing certification**. Final member sizing, connection design, lateral bracing, and deflection limits must be established by a licensed Structural Engineer of Record.

---

## 1. Preserved Stage 01.4 Baseline & Scope Exclusions

- **Preserved:** `1,000 ft × 500 ft` foundation/base slab (`EL. +0'-0"` datum), `66` dark-grey concrete vertical columns (`3 × 3 × 40 ft` placeholders on `100 ft × 100 ft` grid), `50` automation modules (`M01`–`M50`), and `20,000` navigation nodes (`ST`, `TR`, `HW`, `BF`, `RS`).
- **Excluded in Stage 02.1:** First-floor concrete slab, second-floor structural system, external walls, roof, physical 3D racks, and animated robots.

---

## 2. Elevation & Automation Operating Envelope

| Elevation Datum | Default Value | Purpose |
|---|---:|---|
| Ground Datum (FFL) | `EL. +0'-0"` | Top of ground-floor concrete base slab & navigation plane |
| Reserved Automation Clear Height | `EL. +18'-0"` | Maximum reserved operating envelope for L00 robot & rack travel |
| L01 Top of Framing | `EL. +26'-0"` | Top surface of primary girders, trusses, and secondary beams |
| Lowest Framing Soffit | `EL. +18'-6"` to `+20'-6"` | Clears `EL. +18'-0"` automation envelope across all 3 alternatives |

---

## 3. Three Interchangeable Conceptual Framing Alternatives

Configured via `framework.framingMode` (`'deep_steel_girder' | 'long_span_truss' | 'hybrid_steel_concrete' | 'compare'`):

| System | Code | Default Depth × Width | Soffit Elevation | Clear Margin vs. `18 ft` | Conceptual Tradeoff |
|---|---|---:|---:|---:|---|
| **Conventional Deep Steel Girders** | `DSG` | `6.0 ft × 2.0 ft` | `EL. +20'-0"` | `+2.0 ft` | Fast erection, shallower depth; MEP routed below flange or via web penetrations |
| **Long-Span Steel Trusses** | `LST` | `7.5 ft × 1.8 ft` | `EL. +18'-6"` | `+0.5 ft` | Optimal weight over `100 ft` spans and open-web MEP pass-through |
| **Hybrid Steel-Concrete Framing** | `HSC` | `5.5 ft × 2.6 ft` | `EL. +20'-6"` | `+2.5 ft` | Higher stiffness/mass for AMR vibration damping; heavier dead load |

In **Compare All 3** mode, X-bays `1–3` render Deep Steel Girders, X-bays `4–7` render Long-Span Steel Trusses, and X-bays `8–10` render Hybrid Steel-Concrete Framing simultaneously.

---

## 4. Connections, Vertical Shaft Reservations & Load-Path Visualization

- **Column-to-Beam Connections (`66`):** `L01-CN-<ColumnID>` collars at `EL. +26'-0"` link each vertical column to its framing primary girders/trusses.
- **Secondary Infill Beams & Shaft Headers:** Span at `20 ft` default spacing between primary girders; beams intersecting reserved vertical transport / MEP shaft openings (`M13`, `M18`, `M33`, `M38`, or any `vertical_transport` bay) are trimmed cleanly and framed with `HDR` header beams without intruding into central `10 ft` primary robot highways.
- **Conceptual Load-Path Visualization:** 4-tier directional vectors trace gravity transfer from **Secondary Beams → Primary Girders/Trusses → Columns → Foundation**.
- **Interactive Section View:** Real-time clipping plane along `Z` (longitudinal) or `X` (transverse) with live slider, flip direction, `L01 Top of Framing` line, and `Automation Clear Envelope` line.
