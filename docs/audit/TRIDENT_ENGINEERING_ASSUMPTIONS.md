# PROJECT TRIDENT — ENGINEERING ASSUMPTIONS REGISTER
**Scope:** Independent Audit & Stage 04.7 Remediated Engineering, Structural, Navigation, Battery, and Equipment Assumptions (Stages 01 – 04.7)

> [!CAUTION]
> **NO STRUCTURAL OR OEM CERTIFICATION CLAIMED:** None of the structural member sizes, slab thicknesses, equipment weights, battery discharge/charge rates, turning zone buffers, or throughput assumptions below have been stamped by a Structural PE, Geotechnical Engineer, Electrical Engineer, Fire Protection Engineer, or AMR OEM. All figures represent preliminary conceptual planning and geometric coordination baselines.

---

## 1. Building & Structural Framework Assumptions (`src/config/buildingConfig.ts`)
| Parameter | Default Value | Range Limits | Source | Validation Status |
| :--- | :--- | :--- | :--- | :--- |
| Footprint Dimensions (`L × W`) | `1,000.0 × 500.0 ft` | `100–3000 × 100–2000 ft` | `buildingConfig.ts` | Conceptual Design Constraint |
| Gross Floor Area (`3` Levels) | `500,000 sq ft/flr` (`1,500,000` total) | Derived | `structuralModel.ts` | Verified Exact (`1,000 × 500 × 3`) |
| Column Bay Spacing (`X × Y`) | `100.0 × 100.0 ft` (`50` bays/flr) | `20–150 ft` | `buildingConfig.ts` | Conceptual (`100 ft` clear span requires PE check) |
| Column Cross Section & Height | `3.0 × 3.0 × 72.0 ft` (`66` cols) | `1–8 ft` W/D | `buildingConfig.ts` | Visualization Placeholder (Stage 04.7 Register `STR-09` flags `0.0 ft` roof framing depth above `L02`!) |
| Ground Slab-on-Grade (`L00`) | `1.00 ft` concrete (`FFE = 0.0 ft`) | `0.5–5.0 ft` | `buildingConfig.ts` | Unvalidated against rack point loads / subgrade modulus (`STR-01`, `STR-02`) |
| Elevated FFE (`L01` / `L02`) | `+27.00 ft` / `+54.00 ft` | Derived (`TOS + 1.0 ft`) | `buildingConfig.ts` | Top of Steel `26.0 ft` / `53.0 ft` + `0.25 ft` deck + `0.75 ft` conc. |
| Automation Clear Height (`automationClearHeightFt`) | `18.0 ft` | `12–30 ft` | `buildingConfig.ts` | Target envelope (`L00/L01` soffit yields `20.0 ft` girder, `18.5 ft` truss, `20.5 ft` hybrid; `L02` roof framing unmodeled per `STR-09`) |
| Deep Steel Girder (`framingMode`) | `6.0 ft` deep × `2.0 ft` wide | `3–12 ft` depth | `buildingConfig.ts` | Conceptual (`L/360 = 3.30 in`, `L/240 = 5.00 in` per `STR-06`) |
| Long-Span Steel Truss | `7.5 ft` deep (`10` panels) | `4–14 ft` depth | `buildingConfig.ts` | Conceptual |
| Hybrid Steel-Concrete Girder | `5.5 ft` deep × `2.6 ft` wide | `3–12 ft` depth | `buildingConfig.ts` | Conceptual |
| Secondary Beam Spacing & Depth | `20.0 ft` o.c., `3.0 ft` deep | `10–50 ft`, `1.5–6 ft` | `buildingConfig.ts` | Conceptual |
| Vertical Transfer Shafts | `4`/flr (`M13, M18, M33, M38`) @ `20×20 ft` | Config ID array | `buildingConfig.ts`, `tridentCompute.worker.ts` | **Stage 04.7 Remediated:** Ground floor `L00` VRC landing zones now excluded identically to `L01`/`L02` (`64` shaft `RS` nodes/flr); diaphragm chords still unmodeled (`STR-08`) |

---

## 2. Automation Grid, Single-Lane Navigation & Equipment-Specific Turning Zones (`src/model/automationField.ts`, `src/equipment/navigationClearanceModel.ts`)
Stage 04.7 preserves the Stage 02.4 single-lane (`5.0 ft`) highway topology (`85/85` continuous boundary seams) while strictly separating **straight-line corridor travel compatibility** from **rotational turning compatibility** and **docking compatibility**:

| Floor | Rack / AMR Pair | Single-Lane Width | Loaded Width / Straight Margin | Loaded Turn Ø | Required Turning Zone Ø (`Radius`) | Bare Corridor 360° Spin | Dedicated Turning Zones / Floor |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `L00` | `MPU-400` + `HPR-4000` | `5.00 ft` | `4.00 ft` / **`+1.00 ft` PASS** | `6.66 ft` | **`8.66 ft`** (`4.33 ft R` intersect, `4.83 ft R` station/VRC) | **PROHIBITED** | **`205`** (`-430` ST turn, `-80` VRC handover) |
| `L01` | `MCU-380` + `RTR-2000` | `5.00 ft` | `3.80 ft` / **`+1.20 ft` PASS** | `6.24 ft` | **`7.94 ft`** (`3.97 ft R` intersect, `4.62 ft R` station/VRC) | **PROHIBITED** | **`213`** (`-53` ST turn, `-80` VRC handover) |
| `L02` | `MSU-350` + `RTR-2000` | `5.00 ft` | `3.60 ft` / **`+1.40 ft` PASS** | `5.95 ft` | **`7.45 ft`** (`3.73 ft R` intersect, `4.48 ft R` station/VRC) | **PROHIBITED** | **`217`** (`-37` ST turn, `-80` VRC handover) |

- **Pillar Exclusion Buffer:** `2.5 ft` around `3.0 × 3.0 ft` columns (`200` `RS` nodes/flr across 66 columns).
- **Vertical Transfer Shaft Exclusions:** `64` `RS` nodes/flr (`264` total `RS` nodes/flr on `L00`, `L01`, `L02`), yielding `9,708` pre-deployment baseline `ST` positions identically on each floor (`29,124` facility-wide).

---

## 3. Storage Rack & AMR Tunnel Geometric Compatibility (`src/equipment/storageRackLibrary.ts`, `storageRackGeometry.ts`, `amrRobotLibrary.ts`)
Nominal equipment envelope dimensions are preserved without artificial reduction:
- `MPU` (`TRD-RACK-MPU-400`): `4.0 × 4.0 × 8.5 ft`, `2` shelves / `1` comp (`2` total), `380 / 2,600 / 2,980 lbs` (empty / payload / gross).
- `MCU` (`TRD-RACK-MCU-380`): `3.8 × 3.8 × 8.0 ft`, `4` shelves / `2` comp (`8` total), `245 / 1,450 / 1,695 lbs`.
- `MSU` (`TRD-RACK-MSU-350`): `3.6 × 3.6 × 7.8 ft`, `6` shelves / `4` comp (`24` total), `195 / 920 / 1,115 lbs`.
- `HPR-4000`: `3.10 × 3.80 × 1.35 ft`, lift `+0.35 ft` (`1.70 ft` max), `680 / 3,500 lbs`, `5.50 fps`, unloaded turn `5.65 ft`, saddle platen `2.42 × 3.19 ft`.
- `RTR-2000`: `2.50 × 3.10 × 1.02 ft`, lift `+0.28 ft` (`1.30 ft` max), `340 / 2,000 lbs`, `6.50 fps`, unloaded turn `4.73 ft`, rotary platen `2.05 × 2.05 ft`.

**Stage 04.7 Tunnel & 3D Clearance Remediation (`MPU` + `HPR-4000` Investigation):**
- **Conflict Found:** Before Stage 04.7, `evaluateAmrToRackCompatibility` ignored longitudinal insertion depth, and `buildMpuGeometry` placed 4 corner knee-gussets protruding laterally inward to `±1.46 ft` (`2.91 ft` clear width at `y = 1.23 ft`), physically colliding with `HPR-4000` (`3.10 ft` wide × `1.35 ft` high). Additionally, enclosed inter-post clear span (`4.00 - 2×0.24 = 3.52 ft`) is `-0.28 ft` narrower longitudinally than `HPR-4000` (`3.80 ft` depth).
- **Engineered Resolution:**
  1. Relocated `MPU` knee-gussets into the longitudinal side frames (`x = ±hx`, clear of tunnel bore) and upgraded `MPU` lift receptor (`2.50 × 3.25 ft`, dowel pins `±0.87 × ±1.14 ft`) to mate with `HPR-4000` saddle platen (`2.42 × 3.19 ft`).
  2. Upgraded `evaluateAmrToRackCompatibility` to validate `open_ended_z_axis` pass-through insertion (`MPU 4.00 - HPR 3.80 = +0.20 ft` recessed inside `ST` cell without overhanging adjacent racks), while explicitly flagging `sideEntryAllowed = false` and `canRotateUnliftedUnderRack = false`. Zero 3D close-LOD primitive collisions across `HPR×MPU`, `RTR×MCU`, and `RTR×MSU`.

---

## 4. Separate Per-AMR Battery & Charge Acceptance Model (`src/equipment/batteryChargingModel.ts`, `chargingMaintenanceLibrary.ts`)
Stage 04.7 replaces naive `P × t` 100%-efficiency math with independent per-AMR battery energy, usable SoC window (`20%–85%`), conversion efficiency, and BMS C-rate acceptance (`1.5C`) calculations:

| Parameter / Metric | `TRD-AMR-HPR-4000` (Model A, `L00`) | `TRD-AMR-RTR-2000` (Model B, `L01/L02`) |
| :--- | :---: | :---: |
| Nameplate Battery Capacity | `4.80 kWh` | `2.40 kWh` |
| Operating SoC Window (`min–max`) | `20%–85%` (`65%` usable) | `20%–85%` (`65%` usable) |
| Usable Battery Capacity | **`3.12 kWh`** | **`1.56 kWh`** |
| Continuous Power Draw Assumption | `0.55 kW` (heuristic pending OEM curve) | `0.30 kW` (heuristic pending OEM curve) |
| Usable / Nominal Runtime Estimate | **`5.67 hrs`** (`8.73 hrs` full `0–100%`) | **`5.20 hrs`** (`8.00 hrs` full `0–100%`) |
| Charger Conversion Efficiency (`η`) | `0.88` (`88%`) | `0.90` (`90%`) |
| BMS Max Charge Acceptance (`1.5C`) | `7.20 kW` | `3.60 kW` |
| Sample 15-min Opportunity Cycle | `@ 9.6 kW`: Theor `2.40 kWh` -> **Actual `1.80 kWh` (`+37.5%` SoC, BMS capped)**, `2.045 kWh` grid draw (`0.245 kWh` loss) | `@ 7.2 kW`: Theor `1.80 kWh` -> **Actual `0.90 kWh` (`+37.5%` SoC, BMS capped)**, `1.00 kWh` grid draw (`0.10 kWh` loss) |

---

## 5. Facility Capacity Reconciliation & Mutual Exclusion Accounting (`src/equipment/facilityDeploymentEngine.ts`)
Capacities explicitly separate **Planning Targets (Pre-Clearance)** from **Modeled Post-Clearance** and **Pending Simulated / Validated** tiers (`simulatedCapacity: null`, `independentlyValidatedCapacity: null`):

| Floor | Baseline Slots (Planning) | Excluded: Stations | Excluded: Turning Zones | Excluded: VRC Shafts | Modeled Available Post-Clearance | Placed Racks (`Util %`) | Support Stations (`sq ft`) | Net Usable Storage (`sq ft`) | Rack Steel Subset (`sq ft`) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `L00` (`MPU`) | `9,708` | `240` | `430` | `80` | **`8,958`** (`-7.7%`) | `7,614` (`85%`) | `11,400` | `223,950` | `121,824` |
| `L01` (`MCU`) | `9,708` | `336` | `53` | `80` | **`9,239`** (`-4.8%`) | `8,130` (`88%`) | `16,036` | `230,975` | `117,397` |
| `L02` (`MSU`) | `9,708` | `368` | `37` | `80` | **`9,223`** (`-5.0%`) | `8,301` (`90%`) | `17,392` | `230,575` | `107,581` |
| **Total** | **`29,124`** | **`944`** | **`520`** | **`240`** | **`27,420`** (`-5.9%`) | **`24,045`** (`25,532` planning) | **`44,828`** | **`685,500`** | **`346,802`** |

---

## 6. Structural Assumptions Validation Register (`src/model/structuralValidationRegister.ts`)
**Status of All 9 Items:** `UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY` (`certificationClaim: false`).

| ID | Topic | Modeled Assumption | Preliminary Conceptual Demand Summary | Required PE Validation Action |
| :--- | :--- | :--- | :--- | :--- |
| `STR-01` | Foundation Bearing Capacity | `1.00 ft` SOG + `4.0 ft` footing, `66` cols (`100×100 ft` bays) | `11,518 tons` elevated `L01+L02` rack mass + `~261 psf` combined elevated slab/framing dead allowance (`~603.6 kips+`/col before roof/seismic) | Geotechnical borings, subgrade modulus `k`, footing/mat/pile design |
| `STR-02` | Concentrated Rack Loads | 4 corner steel shoes per movable rack | `MPU`: `~745 lbs/leg` (`~33.0 psi`); `MCU`: `~424 lbs/leg` (`~46.3 psi`); `MSU`: `~279 lbs/leg` (`~54.2 psi`) | ACI 318 composite topping punching shear & SOG joint load transfer |
| `STR-03` | Distributed Inventory Loads | `25 sq ft` (`5×5 ft`) ST grid pitch | Local density: `L00 119.2 psf`, `L01 67.8 psf`, `L02 44.6 psf`; Gross avg: `L00 45.4 psf`, `L01 27.6 psf`, `L02 18.5 psf` | ASCE 7 unreduced heavy storage live load check (`125–250 psf`) |
| `STR-04` | Structural Self-Weight | `0.25 ft` deck + `0.75 ft` conc. + `5.5–7.5 ft` primary members | `L00` slab `~150 psf` (grade); `L01` & `L02` slab+deck+steel allowance `~130.5 psf` each before MEP/fire | Stamped member schedules, connection weights & composite design |
| `STR-05` | Robot Dynamic Loads | `48` `HPR-4000` (`3,660 lbs` @ `5.5 fps`), `168` `RTR-2000` (`2,035 lbs` @ `6.5 fps`) | Dynamic wheel reactions, emergency E-stop braking shear, and lift drop impulses | OEM wheel impact factors, braking shear & ACI 302.1R FF/FL slab tolerances |
| `STR-06` | Girder & Slab Deflection | `100 ft` primary spans, `20 ft` o.c. infill | `100 ft` span limits: `L/360 = 3.30 in`, `L/240 = 5.00 in`; optical floor slope bounds | Full FEA deflection & camber checks under platoon AMR + rack loads |
| `STR-07` | Structural Vibration | Multi-AMR platoons on `L01` (`72` AMR) & `L02` (`96` AMR) | Harmonic excitation at `5.5–6.5 fps` over `20 ft` beams risks resonance if `fn < 4–5 Hz` | AISC DG11 modal eigenvalue & acceleration `%g` check across framing systems |
| `STR-08` | Vertical Shaft Reinforcement | `4` `20×20 ft` cutouts (`M13, M18, M33, M38`) per elevated level + `L00` zones | `400 sq ft` openings adj. to primary girders; header shear, diaphragm drag & VRC loads | Trimmer/header engineering, diaphragm chord collectors, IBC 2-hr shaft walls |
| `STR-09` | Roof Framing & Upper-Level Clear Height | Columns stop at `72.0 ft`; `L02 FFE = +54.0 ft`; roof framing unmodeled | **`18.0 ft` gross differential leaves `0.0 ft` for roof framing!** A `5.5–7.5 ft` roof depth cuts `L02` clear to `~10.5–12.5 ft` (< `18.0 ft` target) | Extend column tops (`~78–80 ft`), size roof girders/joists & NFPA 13 sprinkler drop |

---

## 7. Induction & Outbound Station Throughputs (Unchanged Conceptual Placeholders)
- **Induction (`inductionStationLibrary.ts`):** `L00` `45 pallets/hr`, `L01` `180 cases/hr`, `L02` `420 eaches/hr` — operator ergonomics & conveyor accumulation deferred to Stage 05+ discrete-event simulation.
- **Outbound (`outboundStationLibrary.ts`):** `L00` `50 pallets/hr`, `L01` `220 cases/hr`, `L02` `540 eaches/hr` (`12` default Put-Wall cubbies) — SKU velocity/wave simulation deferred to Stage 05+.
