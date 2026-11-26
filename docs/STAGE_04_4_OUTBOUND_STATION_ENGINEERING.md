# PROJECT TRIDENT — BLUE SHIP SYNC LLC
## Phase 02 · Stage 04.4 — Outbound Station Engineering

**Status:** `PRELIMINARY — PENDING MANUFACTURER & SAFETY VALIDATION`  
**Scope:** Three distinct outbound fulfillment station prototypes (`L00` Pallet Outbound, `L01` Case Picking, `L02` Each Picking), single-lane navigation barcodes, detailed safety barriers/monitors/scanners/exception handling bays, validated turning clearances & operator access separation, and an independent GPU-instanced Outbound Station Viewer. Stations are **not** deployed across building floors and no order management software is implemented.

---

## 1. Outbound Station Prototypes

### L00 — Pallet Outbound (`pallet_outbound`, `TRD-OUT-L00-PAL-01`)
- **Paired Fleet Prototype:** `TRD-AMR-HPR-4000` + `MPU` Pallet Rack
- **Key Subsystems:** Robot full-pallet handover roller deck, pallet quality/label inspection area, rotary pallet stretch-wrapping interface & film mast, outbound shipment staging lane.
- **Default Geometry:** `46 × 20.0 ft`, `8.50 ft` single-lane robot aisle, `9.50 ft` operator circulation depth, `5` single-lane barcodes (`APP`, `Q01`, `Q02`, `PRES`, `DEP`), est. `50 pallets/hr`.

### L01 — Case Picking (`case_picking`, `TRD-OUT-L01-CAS-01`)
- **Paired Fleet Prototype:** `TRD-AMR-RTR-2000` + `MCU` Case Rack
- **Key Subsystems:** Rack presentation dock window, ergonomic operator picking workstation & case transfer rollers, mixed-pallet build deck, rotary stretch wrapper interface, powered outbound roller conveyor connection.
- **Default Geometry:** `48 × 19.0 ft`, `8.00 ft` single-lane robot aisle, `9.00 ft` operator circulation depth, `6` single-lane barcodes (`APP`, `Q01..Q03`, `PRES`, `DEP`), est. `220 cases/hr`.

### L02 — Each Picking (`each_picking`, `TRD-OUT-L02-EACH-01`)
- **Paired Fleet Prototype:** `TRD-AMR-RTR-2000` + `MSU` Each Rack
- **Key Subsystems:** Rack presentation bay, multi-tier order consolidation put-wall with Pick-to-Light placeholder lightbars, color-coded consolidation bins (`12` default cubbies), dual-tier gravity tote handling roller lane, industrial touchscreen picking terminal, packing station interface, powered outbound parcel belt conveyor.
- **Default Geometry:** `48 × 18.5 ft`, `7.75 ft` single-lane robot aisle, `9.00 ft` operator circulation depth, `6` single-lane barcodes (`APP`, `Q01..Q03`, `PRES`, `DEP`), est. `540 eaches/hr`.

---

## 2. Common Physical Station Components
- Overhead optical **barcode scanners** & transfer-window **optical light curtains**
- Ergonomic steel **work surfaces** + dedicated amber **Exception Handling (`EXC-01`)** bench & floor zone
- Articulating **industrial monitors / HMI touchscreens**
- 3-tier **Andon status indicator lights** synced with picking & departure phases
- **Single-lane queue, approach, presentation, and departure barcodes** along centerline `robotLaneZ` (zero parallel lane duplication)
- Perimeter **safety barriers**, bollards, wire-mesh guards, dual **E-Stop controls**, and **marked green operator circulation area**

---

## 3. Conceptual Outbound Sequence (`src/components/scene/OutboundStationStage.tsx`)
1. **`Rack Arrival`:** Paired Stage 04.2 AMR brings a loaded rack down the single-lane `APP → Q01 → PRES` corridor, spins wheels smoothly, and settles into presentation dock rails.
2. **`Product Picking`:**
   - **L00:** Full pallet transfers across handover deck → QA inspection → spins on stretch-wrapper turntable → stages for outbound shipping.
   - **L01:** Cases pick onto mixed-pallet build deck → rotary stretch wrap → outbound roller conveyor takeaway.
   - **L02:** Pick-to-Light cubby bars illuminate; picked units consolidate into totes → packing station → outbound parcel belt conveyor.
3. **`Rack Departure`:** AMR elevates lift platen and exits across `DEP` toward storage with loaded turning clearance ring active beneath it.

*All capacities, throughput targets, dimensions, and barrier setbacks are `PRELIMINARY — PENDING MANUFACTURER & SAFETY VALIDATION`.*
