# Project Trident — Stage 04.1: Storage Rack Engineering

**Client:** Blue Ship Sync LLC  
**Phase:** Phase 02 — Warehouse Automation Engineering  
**Stage:** Stage 04.1 — Parametric Storage Rack Library  
**Implementation Files:** `src/equipment/storageRackTypes.ts`, `src/equipment/storageRackGeometry.ts`, `src/equipment/storageRackAtlas.ts`, `src/equipment/storageRackLibrary.ts`, `src/components/scene/EquipmentLibraryStage.tsx`, `src/components/ui/EquipmentLibraryPanel.tsx`

> **ENGINEERING DISCLAIMER:** All rack dimensions, empty structural weights, assumed inventory payloads, ground clearances, and turning envelopes in this catalog are **PRELIMINARY — PENDING MANUFACTURER & STRUCTURAL VALIDATION**. They must not be used for structural procurement, rack seismic/slab certification, or OEM ordering without vendor datasheets and PE sign-off.

---

## 1. Stage 04.1 Scope & Isolation

- Develops a high-detail parametric 3D library focused exclusively on the three core transportable rack families (`MPU`, `MCU`, `MSU`).
- All geometry runs in the isolated **Equipment Library** studio (`Key 8` or bottom toolbar `"Equipment Library"`), sharing `getSharedUnitBox()`, `getSharedUnitCylinder()`, `getSharedUnitPlane()`, and `getSharedBarcodeAtlasTexture()` via `InstancedMesh` batches and `frameloop="demand"`.
- No racks are populated onto the warehouse floor yet; no new robots or workstations are added.

---

## 2. Three Mechanical Storage Rack Families

### 2.1 MPU — Heavy-Duty Pallet Storage Rack (`TRD-RACK-MPU-400`, Default `L00`)
- **Mechanical Structure:** 4 reinforced blue corner steel uprights with flanged anchor shoes, longitudinal side skids framing the AMR under-ride tunnel, diagonal X-bracing, corner knee gussets, deep safety-orange perimeter beams, internal load stringers, and galvanized slotted decking.
- **Pallet Retention & Lifting Interface:** 4 raised corner L-stop brackets, front/rear retention lip tabs, and a centered underside rotary lifting receptor plate with 4 guide pins.
- **Loaded Inventory:** 4-way hardwood GMA pallet deck (bottom boards, 3 stringers, top deck) carrying stretch-wrapped carton cargo with tension straps.

### 2.2 MCU — Multi-Level Case Storage Rack (`TRD-RACK-MCU-380`, Default `L01`)
- **Mechanical Structure:** Cold-formed corner uprights, side base skids framing the AMR under-ride tunnel, side X-bracing, stepped horizontal support beams, and galvanized shelf pans with front/rear stop lips.
- **Configurable Compartments & Lifting:** Adjustable `shelfCount` (`2–6`, default `4`) × `compartmentsPerShelf` (`1–4`, default `2`), vertical compartment divider ribs, front shelf address tags (`A1..D2`), and underside lift receptor plate.
- **Loaded Inventory:** Multi-tier corrugated shipping cases with top seam tape bars inside each compartment bay.

### 2.3 MSU — Multi-Level Each-Item Storage Rack (`TRD-RACK-MSU-350`, Default `L02`)
- **Mechanical Structure:** Slender structural frame, base tie spreaders, perimeter crown frame, side wire-retainer rods, galvanized steel shelves, and underside lift receptor plate.
- **Configurable Dividers & Labeling:** Adjustable `shelfCount` (`3–8`, default `6`) × `compartmentsPerShelf` (`2–6`, default `4`, yielding `24` cubbies), full-depth vertical dividers, and a single packed atlas batch of front-lip location identification labels (`A1..F4`).
- **Loaded Inventory:** Color-coded small-part pick bins (`binBlue`, `binTeal`, `binAmber`) nestled in dual-face compartment rows.

---

## 3. Default Parameters & Preliminary Ratings

| Family | Default ID | W × D × H (ft) | Shelves × Comps (Total) | Empty / Payload / Gross (lbs) | Ground Clr (ft) | Operating Footprint | Turning Dia (Empty / Loaded) | Empty LOD (F/M/C) | Loaded LOD (F/M/C) |
|---|---|---:|---:|---:|---:|---|---:|---:|---:|
| **MPU** | `TRD-L00-MPU-0001` | `4.0 × 4.0 × 8.5` | `2 × 1` (`2`) | `380 / 2,600 / 2,980` | `1.55 ft` | `4.40 × 4.40 ft` (`19.36 ft²`) | `6.16 / 6.66 ft` | `2 / 11 / 53` | `3 / 15 / 69` |
| **MCU** | `TRD-L01-MCU-0001` | `3.8 × 3.8 × 8.0` | `4 × 2` (`8`) | `245 / 1,450 / 1,695` | `1.25 ft` | `4.15 × 4.15 ft` (`17.22 ft²`) | `5.87 / 6.24 ft` | `2 / 15 / 51` | `3 / 19 / 99` |
| **MSU** | `TRD-L02-MSU-0001` | `3.6 × 3.6 × 7.8` | `6 × 4` (`24`) | `195 / 920 / 1,115` | `1.18 ft` | `3.90 × 3.90 ft` (`15.21 ft²`) | `5.59 / 5.95 ft` | `2 / 13 / 69` | `3 / 19 / 165` |

---

## 4. Storage Barcode Grid Compatibility Rules (`validateRackAgainstStorageGrid`)

Evaluated automatically against active `config.navigation` (`5.0 × 5.0 ft` storage barcode cell pitch at `rackClearanceFt = 1.0 ft`) and `config.framework.automationClearHeightFt` (`18.0 ft`):
- **`CELL_X` / `CELL_Z`**: `rackDimension + rackClearanceFt <= cellPitchFt`
- **`FOOTPRINT`**: `operatingFootprintFt <= cellPitchFt`
- **`TURNING`**: `loadedTurningEnvelopeFt <= loadedTurningDiameterFt + 1.2 ft`
- **`CLEAR_H`**: `heightFt + 0.5 ft lift stroke <= automationClearHeightFt`
- **`GROUND_CLR`**: `groundClearanceFt >= family minimum` (`1.45 ft` MPU, `1.12 ft` MCU, `1.10 ft` MSU)
