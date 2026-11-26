# PROJECT TRIDENT — BLUE SHIP SYNC LLC
## Phase 02 · Stage 04.6 — Integrated Equipment Deployment

**Status:** `CONCEPTUAL THREE-LEVEL DEPLOYMENT — FLEET SIMULATION & WMS/OMS DEFERRED`  
**Scope:** Integrates all five completed Phase 02 equipment libraries (`MPU/MCU/MSU` storage racks, `HPR/RTR` AMRs, `L00/L01/L02` induction & outbound stations, and charging/maintenance zones) across the 3-level `1,000 × 500 ft` TRIDENT warehouse (`1,500,000 sq ft` gross area) while preserving all Phase 01 slabs, structural framework, floor explorer, and GPU-first spatial chunking & LOD systems.

---

## 1. Floor Equipment Assignments & Reserved Zones

| Level | Operations | Rack Type | Racks Placed (Avail / Base) | AMRs | Induction | Outbound | Chargers / Maint | Equipment Footprint | Remaining Storage Area |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **L00** | Pallet Fulfillment | `MPU` (`4.0×4.0×8.5 ft`) | `8,007` (`9,420 / 9,740`) | `48` `HPR` | `4` (`M02, M08, M04, M06`) | `4` (`M42, M48, M44, M46`) | `8` / `2` (`M01, M10, M41, M50`) | `139,512 sq ft` | `235,500 sq ft` |
| **L01** | Case Fulfillment | `MCU` (`3.8×3.8×8.0 ft`) | `8,205` (`9,324 / 9,740`) | `72` `RTR` | `6` | `6` (+Mixed Build) | `12` / `2` | `134,516 sq ft` | `233,100 sq ft` |
| **L02** | Each Fulfillment | `MSU` (`3.6×3.6×7.8 ft`) | `8,363` (`9,292 / 9,740`) | `96` `RTR` | `6` | `8` (+Packing Zone) | `12` / `2` | `125,776 sq ft` | `232,300 sq ft` |
| **Total** | **All 3 Levels** | **All 3 Families** | **`24,575`** (`28,036 / 29,220`) | **`216`** | **`16`** | **`18`** | **`32` / `6`** | **`399,804 sq ft`** | **`700,900 sq ft`** |

- Reserved vertical material transfer shafts (`M13, M18, M33, M38`) remain strictly clear (`0` overlapping stations/racks/robots).
- Workstations are allocated strictly to designated North/South perimeter bays and corner support bays rather than indiscriminately in every structural bay, leaving interior bays uninterrupted for automated storage.

---

## 2. Pilot Validation & GPU Spatial Rendering
- **9-Check Pilot & Full-Facility Validation (`9/9 Checks × 3 Levels = PASS`):** `EQUIP_DIMS`, `BARCODE_COMPAT`, `RACK_PLACEMENT`, `ROBOT_TURN_CLEAR`, `STATION_ACCESS`, `HIGHWAY_CONT`, `PILLAR_EXCLUSION`, `MAINT_ACCESS`, and `SHAFT_RESERVE`.
- **GPU Rendering Architecture (`src/components/scene/FacilityEquipmentLayer.tsx`):** Spatial section chunks (`A–E` per floor), distance-based `Far / Medium / Close` LODs, shared singleton unit geometries, `clippingPlanes` section cut compatibility, Floor Explorer isolation, Exploded View vertical tracking, and on-demand rendering (`70.54 ms` full 3-level deployment build latency).
- **Interactive Controls (`src/components/ui/EquipmentManagerPanel.tsx`):** Switch between `Full Facility (L00–L02)` and `Pilot Module (M12)`, toggle Loaded/Empty racks, and modify per-floor Rack Fill %, Robot counts, Induction/Outbound station counts, Chargers, and Maintenance bays independently with live capacity recalculation.
