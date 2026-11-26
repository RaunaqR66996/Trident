# PROJECT TRIDENT — BLUE SHIP SYNC LLC
## Phase 02 · Stage 04.3 — Induction Station Engineering

**Status:** `PRELIMINARY — PENDING MANUFACTURER & SAFETY VALIDATION`  
**Scope:** Three configurable inbound induction station types (`L00` Pallet, `L01` Case, `L02` Each-Item), 13 detailed physical station components, 6 dedicated navigation barcode position types, turning-clearance & safety-separation verification around Stage 04.1 racks and Stage 04.2 AMRs, and an isolated GPU-instanced Induction Station Viewer with a 4-phase material flow sequence. Stations are **not** deployed across the facility floors in this stage.

---

## 1. Configurable Inbound Station Prototypes

| Station Key | Level | Model Code | Paired AMR + Rack | Default Size (`W × D`) | Robot Aisle / Op Zone | Est. Infeed Rate |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `pallet_induction` | **L00** | `TRD-IND-L00-PAL-01` | `TRD-AMR-HPR-4000` + `MPU` | `44 × 24.5 ft` | `8.50 ft` / `8.50 ft` | `45 pallets/hr` |
| `case_induction` | **L01** | `TRD-IND-L01-CAS-01` | `TRD-AMR-RTR-2000` + `MCU` | `48 × 22.5 ft` | `8.00 ft` / `7.50 ft` | `180 cases/hr` |
| `each_induction` | **L02** | `TRD-IND-L02-EACH-01` | `TRD-AMR-RTR-2000` + `MSU` | `47 × 22.0 ft` | `7.75 ft` / `7.50 ft` | `420 eaches/hr` |

---

## 2. Physical Station Components (All 13 Modeled)
1. **Operator workstation & anti-fatigue mat** (steel frame desk, worktop, keyboard tray)
2. **Industrial HMI touchscreen** (articulating pedestal + tilted operator bezel & illuminated GUI)
3. **Barcode scanner** (pedestal mast + overhead optical scan head aimed at presentation window)
4. **Rack docking position** (steel floor guide rails + wheel stops centered on `PRES` dock at `X = 0`)
5. **Product staging area** (staging pad + active pallet / case / tote staging prop)
6. **Pallet / case / tote loading position** (level-specific transfer deck at `Z = +1.85 ft` behind dock window)
7. **Weighing scale placeholder** (floor pallet check-weigher on L00; inline stainless check-weigh platform & digital mast readout on L01/L02)
8. **Dimensioning equipment placeholder** (overhead 3D optical cubing aluminum gantry arch + stereo lenses straddling check-weigh position)
9. **Inbound conveyor interface** (configurable-length powered roller conveyor feeding check-weigher & staging)
10. **Safety barriers** (yellow steel bollards, dual guard rails, wire-mesh infill panels, and vertical light-curtain bars along `Z = 0`)
11. **Operator access area** (high-visibility green floor zone along `Z > +barrierSetbackFt` separated cleanly from robot sweep bounds)
12. **Emergency stop controls** (dual mushroom E-Stop buttons on workstation console and safety barrier post)
13. **Status indicator tower** (vertical mast + dynamic 3-tier Red/Amber/Green Andon beacon tower)

---

## 3. Dedicated Navigation Positions (6 Categories)
Generated along `robotLaneZ = -robotAisleWidthFt / 2` and off-lane `bufferRowZ` using shared floor-barcode atlas textures (`createAtlasPlaneGeometry`):

1. **Robot approach barcode** (`APP`, intersection tile, upstream entry)
2. **Queue barcodes** (`Q01..QN`, configurable `1–4` travel lane staging nodes)
3. **Rack presentation barcode** (`PRES`, storage dock node aligned with loading window `X = 0`)
4. **Robot departure barcode** (`DEP`, downstream exit intersection toward main highway)
5. **Empty rack buffer** (`EBUF-01..N`, configurable `1–3` off-lane empty rack staging slots)
6. **Loaded rack buffer** (`LBUF-01..N`, configurable `1–3` off-lane loaded rack staging slots)

---

## 4. Conceptual 4-Step Material Sequence
Implemented in `src/components/scene/InductionStationStage.tsx`:
1. **`Product Arrives`:** Inbound cargo travels down the roller conveyor, clears the 3D dimensioning gantry & weighing scale, and reaches the staging/loading bay.
2. **`Rack Presented`:** Paired Stage 04.2 AMR advances an empty rack from `Queue` to `PRES`, lowers lift platen cleanly inside docking rails, and exposes open shelves at the operator window.
3. **`Product Loaded`:** Scanner laser confirms scan; cargo transfers across the loading deck into the presented rack, switching rack inventory ON.
4. **`Rack Departs`:** AMR elevates lift platform, clears floor, and transports the loaded rack across `DEP` toward storage inside its validated loaded turning circle.

*All equipment capacities, throughput rates, dimensions, and safety setbacks are `PRELIMINARY — PENDING MANUFACTURER & SAFETY VALIDATION`.*
