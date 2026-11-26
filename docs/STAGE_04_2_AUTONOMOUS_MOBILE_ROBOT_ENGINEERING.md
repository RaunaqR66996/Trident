# PROJECT TRIDENT — BLUE SHIP SYNC LLC
## Phase 02 · Stage 04.2 — Autonomous Mobile Robot Engineering

**Status:** `PRELIMINARY — PENDING MANUFACTURER VALIDATION`  
**Scope:** Two original configurable under-ride Autonomous Mobile Robot (AMR) prototypes, isolated GPU-instanced Robot Inspection 3D viewer, 6 demonstration animations, and full geometric compatibility checks against Stage 04.1 `MPU`, `MCU`, and `MSU` storage racks. Robot fleets are not deployed in the building model in this stage.

---

## 1. Original Configurable AMR Prototypes

### Model A — Heavy-Payload Pallet Transportation AMR (`TRD-AMR-HPR-4000`)
- **Primary Role:** Ground floor (`L00`) pallet transport for **MPU Pallet Racks**
- **Default Dimensions:** `3.10 ft (W) × 3.80 ft (D) × 1.35 ft (H)`
- **Empty Weight / Assumed Payload:** `680 lbs` / `3,500 lbs` (`4,180 lbs` max gross)
- **Lift Stroke / Max Extended Platen:** `+0.35 ft` stroke -> `1.70 ft` top height
- **Ground Clearance / Speed / Battery:** `0.14 ft` belly clearance, `5.50 fps` max speed, `4.80 kWh` LiFePO4 pack (~`8.7 hrs` est. continuous draw)
- **Unloaded Turning Envelope:** `5.65 ft` diameter

### Model B — Mobile Rack Transportation AMR (`TRD-AMR-RTR-2000`)
- **Primary Role:** Multi-level (`L00`, `L01`, `L02`) high-agility transport for **MCU Case** and **MSU Each** racks
- **Default Dimensions:** `2.50 ft (W) × 3.10 ft (D) × 1.02 ft (H)`
- **Empty Weight / Assumed Payload:** `340 lbs` / `2,000 lbs` (`2,340 lbs` max gross)
- **Lift Stroke / Max Extended Platen:** `+0.28 ft` stroke -> `1.30 ft` top height
- **Ground Clearance / Speed / Battery:** `0.10 ft` belly clearance, `6.50 fps` max speed, `2.40 kWh` LiFePO4 pack (~`8.0 hrs` est. continuous draw)
- **Unloaded Turning Envelope:** `4.73 ft` diameter

---

## 2. Mechanical Component Breakdown (12 Required Sub-Components)
Every Close-LOD model constructs all 12 mechanical assemblies cleanly partitioned into GPU-instanced sub-groups (`chassis`, `liftPlatform`, `leftWheel`, `rightWheel`, `statusLights`, plus packed ID atlas plates):

1. Industrial structural steel belly pan, cowling, and forward/rear safety bumpers
2. Articulated differential left & right traction drive wheels (tire + aluminum hub + encoder cues)
3. Four corner swivel supporting caster wheels touching `Y = 0`
4. Brushless traction motor/gearbox cylinders and central telescopic actuator housing
5. Vertical elevating lifting platform (dual anti-slip saddles on Model A; rotary disc + centering cones on Model B)
6. Side slide-out LiFePO4 battery module compartments with latches & HV disconnects
7. Diagonal corner 2D safety LiDAR turrets and front/rear stereo obstacle optical bars
8. Dual corner mushroom Emergency Stop (`E-Stop`) buttons with safety yellow shrouds
9. Dynamic perimeter LED status indicator strips (`Idle`, `Traveling`, `Lifting`, `Charging`, `E-Stop`)
10. Central downward optical floor barcode reader lens & emitter aligned at `(X=0, Z=0)`
11. Spring-loaded front copper charging contact paddles on insulated carrier block
12. Alphanumeric robot identification plates via packed 2D canvas atlas (`createRackLocationLabelAtlas`)

---

## 3. Robot Inspection Viewer & Demonstration Animations
Implemented in `src/components/scene/RobotInspectionStage.tsx` using shared singleton unit geometries, instanced rendering, demand-only `invalidate()` gating (0 idle renders when `Static Pose` or `Paused`), and automatic/manual 3-tier LOD (`Far` / `Medium` / `Close`):

- **`Static Pose`:** Manual `0–100%` lift elevation inspection & turntable inspection
- **`Wheel Spin`:** Differential drive wheels rotate continuously around local axle `X` proportional to `travelSpeedFps`
- **`Lift Elevation`:** Smooth sinusoidal vertical elevation stroke of the lifting platen & column
- **`Rack Pickup`:** Robot approaches along travel lane barcode -> enters paired rack under-ride tunnel -> raises platen -> lifts loaded rack off the concrete slab -> exits bay
- **`Rack Lowering`:** Carries elevated rack into bay -> lowers rack legs smoothly to floor -> exits tunnel unloaded
- **`Robot Rotate`:** Zero-radius 360° differential turntable spin (unloaded or carrying lifted rack)

---

## 4. Verified Robot-to-Rack Compatibility & Clearance Matrix

| AMR Prototype | Paired Rack | Outcome | Payload Margin | Tunnel Width Margin | Tunnel Height Margin | Lift Engage | Unloaded Ø -> Loaded Ø |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Model A (`HPR-4000`)** | **MPU Pallet** | **PASS** | `+520 lbs` | `+0.30 ft` | `+0.20 ft` | `+0.15 ft` | `5.65 ft -> 6.66 ft` |
| **Model A (`HPR-4000`)** | **MCU Case** | FAIL | `+1,805 lbs` | `+0.20 ft` | `-0.10 ft` | `+0.45 ft` | `5.65 ft -> 6.24 ft` |
| **Model A (`HPR-4000`)** | **MSU Each** | FAIL | `+2,385 lbs` | `+0.05 ft` | `-0.17 ft` | `+0.52 ft` | `5.65 ft -> 5.95 ft` |
| **Model B (`RTR-2000`)** | **MPU Pallet** | FAIL | `-980 lbs` | `+0.90 ft` | `+0.53 ft` | `-0.25 ft` | `4.73 ft -> 6.66 ft` |
| **Model B (`RTR-2000`)** | **MCU Case** | **PASS** | `+305 lbs` | `+0.80 ft` | `+0.23 ft` | `+0.05 ft` | `4.73 ft -> 6.24 ft` |
| **Model B (`RTR-2000`)** | **MSU Each** | **PASS** | `+885 lbs` | `+0.65 ft` | `+0.16 ft` | `+0.12 ft` | `4.73 ft -> 5.95 ft` |

*All structural weights, payload ratings, lift capacities, speeds, and battery estimates are `PRELIMINARY — PENDING MANUFACTURER VALIDATION`.*
