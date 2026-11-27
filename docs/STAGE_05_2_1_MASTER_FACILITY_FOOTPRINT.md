# PROJECT TRIDENT — STAGE 05.2.1 MASTER FACILITY FOOTPRINT & SPATIAL ARCHITECTURE
**Client:** Blue Ship Sync LLC  
**Stage:** Phase 02 / Stage 05.2.1 — Master Facility Footprint & Spatial Architecture  
**Scope:** Full 5-Zone Distribution Center Architecture (`Z01–Z05`), Unified Engineering Coordinate System, Preliminary Envelope & Interface Walls, Toggleable Roofs, Orientation Compass, Model Inventory & Assumptions Register  

> [!IMPORTANT]
> Stage 05.2.1 expands the preserved 3-level **Central Automation Core (`Z02`: `1,000 × 500 ft × 3` levels)** into a complete five-zone distribution center (`1,360 × 860 ft` preliminary envelope) without altering a single structural column coordinate, floor elevation (`0 / +27 / +54 ft`), navigation node ID, rack slot position, or equipment prototype inside `Z02`. All new wing dimensions are stored as configurable preliminary assumptions rather than final PE engineering specifications.

---

## 1. Unified Facility Coordinate System (`src/facility/masterFacilityModel.ts`)
- **Engineering Units:** Feet (`ft`) across all plan, elevation, wall, and area schedules.
- **Locked Core World Origin (`Z02`):** `(0.0, 0.0, 0.0) ft` at center of `Z02` at Ground Datum `EL. +0.0 ft`.
  - Cardinal axes: **`-Z` = True North**, **`+Z` = South**, **`+X` = East**, **`-X` = West**, **`+Y` = Vertical Elevation**.
  - Existing `Z02` footprint remains `[-500, +500] × [-250, +250] ft`.
- **Facility Exterior Plan Origin:** NW exterior corner at world `(-720.0, 0.0, -430.0) ft` under default assumptions, mapping bidirectionally via `worldToFacilityPlan()` and `facilityPlanToWorld()` over `(0..1,360 ft × 0..860 ft)`.

---

## 2. Five Primary Facility Zones (`Z01–Z05`)

| Zone | Unique ID | Span (`E-W × N-S`) | Clear / Roof Height | Ground Footprint | Gross Building Area | Usable Area (Prelim) | Allocated Area (Prelim) | Primary Operational Role |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`Z01`** | `TRD-Z01` | `1,000 × 180 ft` | `36 ft` / `+40 ft` | `180,000 sq ft` | `180,000 sq ft` | `169,200 sq ft` | `154,800 sq ft` | North Inbound Receiving Docks, Staging & QA |
| **`Z02`** | `TRD-Z02` | `1,000 × 500 ft` | `18 ft/lvl` / `+72 ft` | `500,000 sq ft` | `1,500,000 sq ft` (`×3`) | `1,485,000 sq ft` | `1,485,000 sq ft` | Central 3-Level AMR Automation Core (Preserved) |
| **`Z03`** | `TRD-Z03` | `1,000 × 180 ft` | `36 ft` / `+40 ft` | `180,000 sq ft` | `180,000 sq ft` | `169,200 sq ft` | `153,000 sq ft` | South Outbound Shipping Docks & Carrier Marshaling |
| **`Z04`** | `TRD-Z04` | `220 × 860 ft` | `40 ft` / `+44 ft` | `189,200 sq ft` | `189,200 sq ft` | `179,740 sq ft` | `166,496 sq ft` | West High-Bay Selective Pallet Reserve Storage |
| **`Z05`** | `TRD-Z05` | `140 × 860 ft` | `14+14 ft` / `+32 ft` | `120,400 sq ft` | `240,800 sq ft` (`×2`) | `211,904 sq ft` | `192,640 sq ft` | East 2-Level Admin Offices, Control Center & MEP Plant |
| **Total** | **`TRD-BLDG-DC01`** | **`1,360 × 860 ft`** | **Up to `+72 ft`** | **`1,169,600 sq ft`** | **`2,290,000 sq ft`** | **`2,215,044 sq ft`** | **`2,151,936 sq ft`** | **Integrated Multi-Zone Distribution Center** |

> All area calculations are computed independently per zone (`Allocated <= Usable <= Gross`) with automated zero-overlap bounding checks (`overlapPairs.length === 0`) and strict hierarchical ID uniqueness checks.

---

## 3. Structural Interfaces (`TRD-IF-*`) & Building Envelope
- **Extended Foundation & Ground Plane (`SiteAndFoundation.tsx`, `MasterFacilityEnvelopeLayer.tsx`):** Concrete slabs, footings (`6.0 ft` overhang), and site grading apron (`110.0 ft` padding) expand parametrically across `Z01–Z05` without shifting `Z02`.
- **8 Structural Separation & Fire-Wall Interfaces:** `TRD-IF-Z01-Z02`, `TRD-IF-Z02-Z03`, `TRD-IF-Z04-Z01`, `TRD-IF-Z04-Z02`, `TRD-IF-Z04-Z03`, `TRD-IF-Z01-Z05`, `TRD-IF-Z02-Z05`, and `TRD-IF-Z03-Z05` demarcate expansion/seismic joints and transfer portals between the `72 ft` `Z02` high-bay core and adjacent `32–44 ft` wings.
- **Visibility, Dimensions & Orientation Controls:**
  - Located cleanly inside the existing **`Facility`** dropdown (Primary Zone selection, Z01–Z05 visibility, Exterior Walls, Interior Interfaces, Roof Planes, North Compass, `Fit Complete Facility`) and **`View`** dropdown (`Fit Facility (Z01–Z05)`), preserving the minimal `44px` top CAD command bar.
  - Updated `CameraRig.tsx` frames either the complete `1,360 × 860 ft` distribution center, any individual primary zone (`Z01–Z05`), or an internal `Z02` bay/section.

---

## 4. Updated Model Inventory

| Entity Category | Identifier Pattern | Count | Notes |
| :--- | :--- | :---: | :--- |
| Facility / Building | `TRD-FAC-01` / `TRD-BLDG-DC01` | `1` / `1` | Unified engineering coordinate root |
| Primary Zones | `TRD-Z01` .. `TRD-Z05` | `5` | Mutually non-overlapping wings + preserved `Z02` core |
| Zone Floor Records | `TRD-Zxx-Lyy` | `8` | `Z02` (`L00/L01/L02`), `Z05` (`L00/L01`), `Z01/Z03/Z04` (`L00`) |
| Zone Sections | `TRD-Zxx-SEC-*` | `17` | `5` core sections (`A–E`) + `12` wing sections |
| Operational Areas | `TRD-Zxx-Lyy-OP-*` | `14` | Wing aprons/staging/bays/suites + 3 core operational slabs |
| Structural Interfaces | `TRD-IF-*` | `8` | Separation walls + transfer portal definitions |
| Preserved `Z02` Structure & Nav | Grid `A–F × 01–11` | `66 cols` / `50 bays/flr` | `60,000` single-lane nodes, `11,022` zoned racks, `107` Stage 05.0 zones |
