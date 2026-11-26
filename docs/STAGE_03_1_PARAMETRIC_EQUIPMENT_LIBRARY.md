# Project Trident — Phase 02, Stage 03.1: Parametric Equipment Library

**Client:** Blue Ship Sync LLC  
**Phase:** Phase 02 — Warehouse Automation Engineering  
**Stage:** Stage 03.1 — Parametric Equipment Library  
**Phase 01 Baseline Checkpoint:** Git tag `phase-01-checkpoint` (`55af755`)

> **ENGINEERING DISCLAIMER:** All equipment dimensions, empty weights, maximum payload ratings, turning clearances, and docking envelopes listed in this library are **PRELIMINARY — PENDING MANUFACTURER VALIDATION**. Do not use these conceptual assumptions for OEM procurement, slab structural certification, or final safety engineering without vendor datasheets and licensed structural review.

---

## 1. Stage 03.1 Scope & Preservation Rules

- **Preserved Phase 01 Baseline:** All structural bays, columns, concrete composite slabs, framing systems, Stage 02.4 single-lane navigation fields, Floor & Section Explorer controls, and Stage 02.5 GPU optimization pipelines remain completely intact.
- **No Warehouse Deployment / No Live Motion:** All 8 prototypes render strictly inside the isolated **Equipment Library Viewer** (`Key 8` or toolbar `"Equipment Library"`) without populating the warehouse floor or animating robot fleets.
- **GPU-First Instancing:** Every equipment model uses original parametric `box` and `cylinder` primitives batched by `(shape, role)` into `InstancedMesh` draws sharing `getSharedUnitBox()`, `getSharedUnitCylinder()`, and `getSharedUnitPlane()` from `src/rendering/gpuResourceRegistry.ts`, with explicit `Far`, `Medium`, and `Close` LOD profiles and `frameloop="demand"`.

---

## 2. Configurable Equipment Prototypes (Preliminary Defaults)

| Prototype Name | Model ID | Code | Default W × D × H (ft) | Empty / Max Payload (lbs) | Operating Footprint | Turning Dia | Compatible Nodes | Compatible Floors | GPU Prims (F/M/C) |
|---|---|---|---:|---:|---:|---:|---|---|---:|
| **MPU Pallet Storage Rack** | `EQ-RACK-MPU-01` | `MPU` | `4.0 × 4.0 × 9.5` | `220 / 2,800` (`3,020` gross) | `4.4 × 4.4 ft` (`19.36 ft²`) | `6.46 ft` | `ST, BF` | `L00` | `2 / 8 / 20` |
| **MCU Case Storage Rack** | `EQ-RACK-MCU-01` | `MCU` | `3.8 × 3.8 × 8.5` | `185 / 1,400` (`1,585` gross) | `4.15 × 4.15 ft` (`17.22 ft²`) | `6.07 ft` | `ST, BF` | `L01, L00` | `2 / 12 / 26` |
| **MSU Each-Item Storage Rack** | `EQ-RACK-MSU-01` | `MSU` | `3.5 × 3.5 × 8.0` | `150 / 950` (`1,100` gross) | `3.8 × 3.8 ft` (`14.44 ft²`) | `5.60 ft` | `ST, BF` | `L02, L01` | `2 / 12 / 42` |
| **Heavy-Payload Pallet Robot** | `EQ-BOT-HPR-01` | `HPR` | `3.1 × 3.8 × 1.35` | `680 / 3,500` (`4,180` gross) | `3.5 × 4.2 ft` (`14.70 ft²`) | `5.60 ft` | `HW, TR, ST, BF` | `L00` | `2 / 7 / 19` |
| **Rack Transportation Robot** | `EQ-BOT-RTR-01` | `RTR` | `2.5 × 3.1 × 1.02` | `340 / 2,000` (`2,340` gross) | `2.85 × 3.45 ft` (`9.83 ft²`) | `4.58 ft` | `HW, TR, ST, BF` | `L00, L01, L02` | `2 / 7 / 19` |
| **Induction Workstation** | `EQ-WS-IND-01` | `IND` | `7.5 × 6.5 × 7.8` | `1,850 / 2,500` | `8.5 × 7.5 ft` (`63.75 ft²`) | `11.42 ft` | `BF, ST` | `L00, L01, L02` | `3 / 11 / 26` |
| **Outbound Picking Workstation** | `EQ-WS-PCK-01` | `PCK` | `8.0 × 7.0 × 8.2` | `2,100 / 2,200` | `9.2 × 8.2 ft` (`75.44 ft²`) | `12.13 ft` | `BF` | `L00, L01, L02` | `3 / 11 / 26` |
| **Automatic Charging Station** | `EQ-CHG-AUTO-01` | `CHG` | `2.6 × 2.8 × 4.8` | `420 / 0` | `3.2 × 3.4 ft` (`10.88 ft²`) | `4.82 ft` | `BF, TR` | `L00, L01, L02` | `2 / 6 / 16` |

---

## 3. Robot-to-Rack Compatibility Rules (`equipmentCompatibility.ts`)

`evaluateRobotRackCompatibility(robot, rack)` enforces 6 deterministic checks:
1. **`PAYLOAD`**: `robot.maxPayloadLbs >= rack.grossMaxWeightLbs`
2. **`TUNNEL_H`**: `rack.underRideTunnel.clearHeightFt >= robot.dimensions.heightFt + 0.10 ft`
3. **`TUNNEL_W`**: `rack.underRideTunnel.clearWidthFt >= robot.dimensions.widthFt + 0.15 ft` and `rack.dimensions.depthFt >= robot.dimensions.depthFt * 0.85`
4. **`DOCK`**: `top_rotary_lift_plate` matches `under_chassis_lift_bay`
5. **`LEVELS`**: At least one shared floor level in `[L00, L01, L02]`
6. **`HEIGHT`**: `rack.dimensions.heightFt + maxLiftStrokeFt <= automationClearHeightFt` (`18.0 ft` default)

### Default Pairing Matrix

| Robot \ Rack | `EQ-RACK-MPU-01` (`3,020 lbs`) | `EQ-RACK-MCU-01` (`1,585 lbs`) | `EQ-RACK-MSU-01` (`1,100 lbs`) |
|---|---|---|---|
| **Heavy-Payload Pallet Robot (`HPR`)** | **PASS** (`+480 lbs`, `L00`) | Tunnel Width Clash (`2.85 < 3.25 ft`) | Tunnel/Level Clash (`L00` vs `L01/L02`) |
| **Rack Transportation Robot (`RTR`)** | Payload Overload (`-1,020 lbs`) | **PASS** (`+415 lbs`, `L00/L01`) | **PASS** (`+900 lbs`, `L01/L02`) |

---

## 4. Verification Summary

- `src/equipment/equipmentLibrary.test.ts`: Tests all 8 prototype schemas, preliminary disclaimers, progressive LOD ratios (`far < medium < close`), parametric dimension clamping & envelope recalculation, 6-check robot-rack compatibility & clash detection, robot-charger docking, and Phase 01 navigation node placement (`ST`, `BF`, `HW`, `TR`, `RS`) across `L00`–`L02`.
- All Phase 01 regression test suites (`structuralModel`, `structuralFramework`, `automationField`, `explorerModel`, `renderingOptimization`) preserved and verified passing.
