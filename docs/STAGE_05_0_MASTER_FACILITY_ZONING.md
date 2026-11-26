# PROJECT TRIDENT — STAGE 05.0 MASTER FACILITY ZONING ARCHITECTURE
**Client:** Blue Ship Sync LLC  
**Stage:** Phase 02 / Stage 05.0 — Master Facility Zoning Architecture  
**Scope:** Configurable 3-Level Operational Floor Zoning (`L00`, `L01`, `L02`), Interactive Facility Layout Editor, GPU 3D Zoning Overlay, Exact `500,000 sq ft/Floor` Engineering Area Schedules, Highway Continuity & Pedestrian Separation Audit  

> [!IMPORTANT]
> Stage 05.0 designs the complete multi-level operational warehouse zoning architecture across all `1,500,000 sq ft` (`500,000 sq ft/floor × 3`) while preserving the Phase 01 structural grid (`1,000 × 500 ft`, `66` columns, `50` bays/floor), Stage 02.4 single-lane navigation system, existing Stages 03.1–04.7 equipment definitions, GPU-first WebGL/Worker optimizations, and Stage 04.8.1 docked Engineering Studio UI. No existing equipment definitions were deleted and no permanent new equipment has been deployed yet pending zoning review.

---

## 1. Master Facility Zoning Overview

### Supported Operational Zone Types
- **All Operational Floors (`L00`, `L01`, `L02` — 16 Shared Zone Types):**
  1. `Automated Rack Storage` (`ARS`)
  2. `Induction Stations` (`IND`)
  3. `Outbound Picking Stations` (`PCK`)
  4. `Packing & Consolidation` (`PAK`)
  5. `Internal Robot Highways` (`IHW`)
  6. `External Robot Highways` (`EHW`)
  7. `Inbound Staging` (`IST`)
  8. `Outbound Staging` (`OST`)
  9. `Bulk & Reserve Storage` (`BLK`)
  10. `Vertical Transportation` (`VRC`)
  11. `Charging Infrastructure` (`CHG`)
  12. `Maintenance & Recovery` (`MNT`)
  13. `Inventory Exception Handling` (`EXC`)
  14. `Office & Employee Facilities` (`OFC`)
  15. `Pedestrian Circulation` (`PED`)
  16. `Building Services` (`SRV`)
- **Ground Floor (`L00` Only — 3 Additional Dock/Truck Zone Types, Total `19` on `L00`):**
  17. `Inbound Dock Doors` (`IDK`)
  18. `Outbound Dock Doors` (`ODK`)
  19. `Truck Loading & Unloading Areas` (`TRK`)

---

## 2. Three-Level Master Floor Plan Summary

| Floor | Operational Role | Active Zones | Gross Floor Area | Allocated Zone Area (`Net`) | Structural Cols (`66`) | Unallocated Space | Schedule Sum | Automated Storage Gross | Recalculated Rack Positions | Highway & Ped/AMR Checks |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`L00`** | Ground — Pallet Fulfillment + Inbound/Outbound Docks | `37` | `500,000 sq ft` | `495,000 sq ft` | `5,000 sq ft` | `0 sq ft` | **`500,000 sq ft`** (`100%`) | `185,000 sq ft` | **`3,674` slots** (`MPU`) | **PASS** (Zero overlaps, Continuous, Separated) |
| **`L01`** | Level 01 (`+27 ft`) — Case Fulfillment | `35` | `500,000 sq ft` | `495,000 sq ft` | `5,000 sq ft` | `0 sq ft` | **`500,000 sq ft`** (`100%`) | `185,000 sq ft` | **`3,674` slots** (`MCU`) | **PASS** (Zero overlaps, Continuous, Separated) |
| **`L02`** | Level 02 (`+54 ft`) — Each Fulfillment & Parcel Packout | `35` | `500,000 sq ft` | `495,000 sq ft` | `5,000 sq ft` | `0 sq ft` | **`500,000 sq ft`** (`100%`) | `185,000 sq ft` | **`3,674` slots** (`MSU`) | **PASS** (Zero overlaps, Continuous, Separated) |
| **Total** | **3-Level Integrated Facility** | **`107`** | **`1,500,000 sq ft`** | **`1,485,000 sq ft`** | **`15,000 sq ft`** | **`0 sq ft`** | **`1,500,000 sq ft`** | **`555,000 sq ft`** | **`11,022` slots** | **ALL VALID** |

> **Capacity Note:** Recalculating racks strictly inside the `185,000 sq ft/floor` `Automated Rack Storage` zones (after deducting single-lane aisles, Stage 04.7 turning buffers at primary crossroads, and column buffers) yields **`3,674` rack positions per floor (`11,022` total)** out of the `9,708` raw storage-only baseline slots per floor (`37.8%` of floor area dedicated to automated storage pods, `62.2%` dedicated to docks, aprons, staging, stations, packing, circulation highways, VRCs, charging, maintenance, office, and life-safety pedestrian corridors).

---

## 3. Master Floor Plans & Exact `500,000 sq ft` Engineering Area Schedules

### 3.1 `L00` — Ground Floor (Pallet Fulfillment, Docks & Truck Aprons)

**Spatial Plan Organization (`1,000 × 500 ft`, North `Y = 0` to South `Y = 500`):**
- **North Band (`Y = 0..100`):** `Building Services & MEP Room` (`0..100, 0..45`), `Ground Office & Employee Locker Room` (`0..100, 45..100`), `Inbound Receiving Dock Doors` (`100..900, 0..20`), `Inbound Truck Unloading Apron` (`100..900, 20..45`), `Pallet Inbound Staging` (`100..300, 45..100`), `L00 Pallet Induction Stations` (`300..700, 45..100`), `Inbound Inventory Exception Handling` (`700..900, 45..100`), `NE Heavy AMR Charging Bank` (`900..1000, 0..100`).
- **Central Automation Core (`Y = 100..400`):** West protected `Pedestrian Circulation` spine (`0..20, 100..400`), `Bulk & Reserve Storage` (`20..100, 100..300`), `Maintenance & Recovery Zone` (`20..100, 300..400`), East/North/South `External Robot Highways` (`100..980, 100..115`; `100..980, 385..400`; `980..1000, 100..400`), `Internal Robot Highways` (`100..980, 240..260`; `490..510, 115..240`; `490..510, 260..385`), `4` `Vertical Transportation` VRC transfer zones (`220..280` & `720..780` × `115..240` & `260..385`), and `8` `Automated Rack Storage (MPU)` quadrants (`185,000 sq ft`).
- **South Band (`Y = 400..500`):** `SW Heavy AMR Charging Bank` (`0..100, 400..475`), `SW Protected Pedestrian Egress` (`0..100, 475..500`), `L00 Full-Pallet Outbound Stations` (`100..500, 400..455`), `Pallet Stretch-Wrap & Consolidation` (`500..700, 400..455`), `Outbound Carrier Staging Lanes` (`700..900, 400..455`), `Outbound Truck Loading Apron` (`100..900, 455..480`), `Outbound Shipping Dock Doors` (`100..900, 480..500`), `SE Maint & Offline Robot Parking` (`900..1000, 400..500`).

| Code | Operational Category (`L00`) | Zones | Gross Rect (`sq ft`) | Net Schedule (`sq ft`) | Floor Share (`%`) |
| :---: | :--- | :---: | :---: | :---: | :---: |
| `ARS` | Automated Rack Storage | `8` | `185,000` | `183,100` | `36.62%` |
| `IND` | Induction Stations | `1` | `22,000` | `21,800` | `4.36%` |
| `PCK` | Outbound Picking Stations | `1` | `22,000` | `21,800` | `4.36%` |
| `PAK` | Packing & Consolidation | `1` | `11,000` | `10,900` | `2.18%` |
| `IHW` | Internal Robot Highways | `3` | `22,600` | `22,400` | `4.48%` |
| `EHW` | External Robot Highways | `3` | `32,400` | `31,400` | `6.28%` |
| `IST` | Inbound Staging | `1` | `11,000` | `10,900` | `2.18%` |
| `OST` | Outbound Staging | `1` | `11,000` | `10,900` | `2.18%` |
| `BLK` | Bulk & Reserve Storage | `1` | `16,000` | `15,900` | `3.18%` |
| `VRC` | Vertical Transportation (incl. shaft cutouts) | `4` | `30,000` | `30,400` | `6.08%` |
| `CHG` | Charging Infrastructure | `2` | `17,500` | `17,350` | `3.47%` |
| `MNT` | Maintenance & Recovery | `2` | `18,000` | `17,850` | `3.57%` |
| `EXC` | Inventory Exception Handling | `1` | `11,000` | `10,900` | `2.18%` |
| `OFC` | Office & Employee Facilities | `1` | `5,500` | `5,450` | `1.09%` |
| `PED` | Pedestrian Circulation | `2` | `8,500` | `8,300` | `1.66%` |
| `SRV` | Building Services | `1` | `4,500` | `4,450` | `0.89%` |
| `IDK` | Inbound Dock Doors (`L00` only) | `1` | `16,000` | `15,600` | `3.12%` |
| `ODK` | Outbound Dock Doors (`L00` only) | `1` | `16,000` | `15,600` | `3.12%` |
| `TRK` | Truck Loading & Unloading Areas (`L00` only) | `2` | `40,000` | `40,000` | `8.00%` |
| `COL` | Structural Columns & Pillar Buffers (`66` Cols) | — | `5,000` | `5,000` | `1.00%` |
| `UNA` | Unallocated Floor Space | — | `0` | `0` | `0.00%` |
| **SUM** | **TOTAL GROUND FLOOR (`L00`)** | **`37`** | **—** | **`500,000`** | **`100.00%`** |

### 3.2 `L01` — Level 01 (`+27 ft` FFE, Case Fulfillment)

Dock doors and truck aprons are excluded on `L01`. North and South perimeters instead host protected pedestrian catwalks (`20 ft` deep along `Y = 0..20` and `Y = 480..500`), expanded Case Induction (`40,000 sq ft`), Case Picking (`32,000 sq ft`), Mixed-Pallet Packing (`16,000 sq ft`), and Case Outbound Buffer (`16,000 sq ft`). Core architecture matches `L00` with `185,000 sq ft` `MCU` storage (`3,674` recalculated rack positions).

| Code | Operational Category (`L01`) | Zones | Gross Rect (`sq ft`) | Net Schedule (`sq ft`) | Floor Share (`%`) |
| :---: | :--- | :---: | :---: | :---: | :---: |
| `ARS` | Automated Rack Storage | `8` | `185,000` | `183,100` | `36.62%` |
| `IND` | Induction Stations | `1` | `40,000` | `39,750` | `7.95%` |
| `PCK` | Outbound Picking Stations | `1` | `32,000` | `31,800` | `6.36%` |
| `PAK` | Packing & Consolidation | `1` | `16,000` | `15,900` | `3.18%` |
| `IHW` | Internal Robot Highways | `3` | `22,600` | `22,400` | `4.48%` |
| `EHW` | External Robot Highways | `3` | `32,400` | `31,400` | `6.28%` |
| `IST` | Inbound Staging | `1` | `12,000` | `11,925` | `2.38%` |
| `OST` | Outbound Staging | `1` | `16,000` | `15,900` | `3.18%` |
| `BLK` | Bulk & Reserve Storage | `1` | `16,000` | `15,900` | `3.18%` |
| `VRC` | Vertical Transportation (incl. shaft cutouts) | `4` | `30,000` | `30,400` | `6.08%` |
| `CHG` | Charging Infrastructure | `2` | `18,000` | `17,850` | `3.57%` |
| `MNT` | Maintenance & Recovery | `2` | `18,000` | `17,850` | `3.57%` |
| `EXC` | Inventory Exception Handling | `1` | `12,000` | `11,925` | `2.38%` |
| `OFC` | Office & Employee Facilities | `1` | `5,500` | `5,450` | `1.09%` |
| `PED` | Pedestrian Circulation | `4` | `40,000` | `39,000` | `7.80%` |
| `SRV` | Building Services | `1` | `4,500` | `4,450` | `0.89%` |
| `COL` | Structural Columns & Pillar Buffers (`66` Cols) | — | `5,000` | `5,000` | `1.00%` |
| `UNA` | Unallocated Floor Space | — | `0` | `0` | `0.00%` |
| **SUM** | **TOTAL LEVEL 01 (`L01`)** | **`35`** | **—** | **`500,000`** | **`100.00%`** |

### 3.3 `L02` — Level 02 (`+54 ft` FFE, Each Fulfillment & Parcel Packout)

`L02` shifts South fulfillment footprint toward downstream order finishing: Each Picking & Put-Wall (`28,000 sq ft`), expanded Auto-Bagging & Parcel Packout (`24,000 sq ft`), and Parcel Sorter Staging (`12,000 sq ft`), while maintaining identical `185,000 sq ft` `MSU` storage (`3,674` recalculated rack positions) and protected pedestrian perimeter catwalks.

| Code | Operational Category (`L02`) | Zones | Gross Rect (`sq ft`) | Net Schedule (`sq ft`) | Floor Share (`%`) |
| :---: | :--- | :---: | :---: | :---: | :---: |
| `ARS` | Automated Rack Storage | `8` | `185,000` | `183,100` | `36.62%` |
| `IND` | Induction Stations | `1` | `40,000` | `39,750` | `7.95%` |
| `PCK` | Outbound Picking Stations | `1` | `28,000` | `27,825` | `5.56%` |
| `PAK` | Packing & Consolidation | `1` | `24,000` | `23,850` | `4.77%` |
| `IHW` | Internal Robot Highways | `3` | `22,600` | `22,400` | `4.48%` |
| `EHW` | External Robot Highways | `3` | `32,400` | `31,400` | `6.28%` |
| `IST` | Inbound Staging | `1` | `12,000` | `11,925` | `2.38%` |
| `OST` | Outbound Staging | `1` | `12,000` | `11,925` | `2.38%` |
| `BLK` | Bulk & Reserve Storage | `1` | `16,000` | `15,900` | `3.18%` |
| `VRC` | Vertical Transportation (incl. shaft cutouts) | `4` | `30,000` | `30,400` | `6.08%` |
| `CHG` | Charging Infrastructure | `2` | `18,000` | `17,850` | `3.57%` |
| `MNT` | Maintenance & Recovery | `2` | `18,000` | `17,850` | `3.57%` |
| `EXC` | Inventory Exception Handling | `1` | `12,000` | `11,925` | `2.38%` |
| `OFC` | Office & Employee Facilities | `1` | `5,500` | `5,450` | `1.09%` |
| `PED` | Pedestrian Circulation | `4` | `40,000` | `39,000` | `7.80%` |
| `SRV` | Building Services | `1` | `4,500` | `4,450` | `0.89%` |
| `COL` | Structural Columns & Pillar Buffers (`66` Cols) | — | `5,000` | `5,000` | `1.00%` |
| `UNA` | Unallocated Floor Space | — | `0` | `0` | `0.00%` |
| **SUM** | **TOTAL LEVEL 02 (`L02`)** | **`35`** | **—** | **`500,000`** | **`100.00%`** |

---

## 4. Facility Layout Editor & 3D Visualization Capabilities
- **Facility Layout Editor (`src/components/ui/FacilityLayoutEditor.tsx`):** Accessible via **`Facility Layout`** in the bottom viewport toolbar or from the **`Engineering`** tab (`Master Zoning` section) in the right docked inspector:
  - Select operational floor (`L00`, `L01`, `L02`), inspect/edit any zone (`name`, `zoneType`, `5 ft`-snapped coordinates & dimensions), subdivide existing zones along Vertical (`W/E`) or Horizontal (`N/S`) axes with configurable split percentage, select individual structural bays (`M01..M50`) and assign or combine contiguous rectangular bay blocks into merged zones, remove zones (reverting space cleanly into `Unallocated Floor Space`), toggle boundaries and names, inspect per-zone affected `ST / BF / HW / TR / RS` nodes and recalculated rack capacity, view live `500,000 sq ft` Engineering Area Schedules, and save/restore named presets (`localStorage`) or export/import JSON configurations.
  - Strict overlap rejection prevents intersecting allocations and enforces ground-only dock/truck restrictions on `L01`/`L02`.
- **3D Scene Zoning Overlay (`src/components/scene/FacilityZoningLayer.tsx`):** Renders translucent color-coded zone pads, batched `THREE.LineSegments` boundaries, and crisp `CanvasTexture` zone nameplates above each slab (`Zones` and `Zone Names` visibility toggles).

---

## 5. Verification Results
Executed cleanly after all Stage 05.0 edits (`task-1586`, exit code `0`):
- **`npm test` (`vitest run`):** **`15 passed (15)`** test files, **`65 passed (65)`** tests in `5.91s` (including [facilityZoning.test.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/zoning/facilityZoning.test.ts)).
- **`npm run typecheck` (`tsc --noEmit`):** Exit **`0`**.
- **`npm run build` (`tsc -b && vite build`):** Exit **`0`**, `691` modules transformed in `7.74s` (`dist/assets/index-CWLbOCy9.js` `1,554.72 kB`, `dist/assets/index-BVxw3ZjR.css` `22.65 kB`, `dist/assets/tridentCompute.worker-Dr81u0X0.js` `39.54 kB`, `dist/index.html` `0.45 kB`).
