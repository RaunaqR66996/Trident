# PROJECT TRIDENT — BLUE SHIP SYNC LLC
## Phase 02 · Stage 04.5 — Charging and Maintenance Engineering

**Status:** `PRELIMINARY — CHARGER-TO-ROBOT RATIOS PENDING FLEET DEMAND & BATTERY SIMULATION`  
**Scope:** Six conceptual charging, maintenance, recovery, offline parking, and diagnostic equipment models, off-highway queue navigation barcodes, distributed vs consolidated layouts, and an independent GPU-instanced inspection viewer with conceptual auto-docking demonstrations. Charger-to-robot ratios remain intentionally unfinalized pending fleet demand & battery discharge simulation.

---

## 1. Conceptual Charging & Maintenance Models

| Model Key | Category | Model Code | Default Key Config | Queue Lane / Highway Buffer | Prelim. Power Est. |
| :--- | :---: | :--- | :--- | :---: | :---: |
| `auto_charging_dock` | Charging | `TRD-CHG-L00-DOCK-01` | `1` dock, `9.6 kW`, `15 min`, HPR | `Z = -4.6 ft`, `+3.68 ft` buffer | `9.6 kW` (`2.40 kWh`/cyc) |
| `multi_charging_zone` | Charging | `TRD-CHG-MULTI-ZONE` | `4` docks (`Distributed`), `7.2 kW`, Dual | `Z = -4.6 ft`, `+4.18 ft` buffer | `28.8 kW` (`1.80 kWh`/cyc) |
| `robot_maintenance_bay` | Maint. | `TRD-MNT-BAY-01` | `2` service bays, `4.8 kW`, Dual | `Z = -4.6 ft`, `+3.68 ft` buffer | `4.8 kW` (`1.60 kWh`/cyc) |
| `robot_recovery_staging` | Maint. | `TRD-MNT-REC-01` | `2` recovery stalls, `4.8 kW`, Dual | `Z = -4.6 ft`, `+3.68 ft` buffer | `4.8 kW` (`1.60 kWh`/cyc) |
| `offline_robot_parking` | Maint. | `TRD-MNT-PARK-01` | `4` standby stalls, `2.4 kW`, RTR | `Z = -4.6 ft`, `+4.14 ft` buffer | `4.8 kW` (`1.20 kWh`/cyc) |
| `engineering_diagnostic_ws` | Maint. | `TRD-ENG-DIAG-01` | `1` diag bay + cal target, `4.8 kW`, Dual | `Z = -4.6 ft`, `+3.68 ft` buffer | `4.8 kW` (`1.20 kWh`/cyc) |

---

## 2. Detailed Components

### Charging Docks (`auto_charging_dock`, `multi_charging_zone`)
- Spring-loaded dual copper **charging contact assembly** aligned with Stage 04.2 AMR nose paddles (`groundClearanceFt + 0.16 ft`)
- Industrial steel rectifier **equipment housing**, side vents, LED **status indicators**, and HMI readout
- Steel floor wheel-guide **robot docking position** with wheel stops
- Main electrical switchgear cabinet, overhead DC busway tray, conduit drops & E-Stop (**power infrastructure placeholders**)
- Dedicated off-highway **dock approach (`APP`), queue (`Q01..QN`), dock (`DOCK-01..N`), and departure (`DEP`) barcodes**

### Maintenance, Recovery, Parking & Diagnostic Areas
- Heavy-duty ESD **service workbenches** (`worktopEsd`) & engineering consoles
- Articulating dual/triple **diagnostic monitors**
- Multi-drawer red rolling **tool cabinets**
- **Spare robot parking** stalls & trickle-charge conduit rails
- Multi-tier **component storage** shelves with blue/amber parts bins
- Green protected **maintenance access paths**, amber fault quarantine staging pads, and LiDAR/barcode **calibration target fixtures**

---

## 3. Configurable Assumptions & Distributed Support
- `chargerQuantity`, `chargingDurationMin`, `chargingPowerKw`, `robotCompatibility` (`Heavy Pallet AMR`, `Mobile Rack AMR`, `Dual Fleet`), `queueCapacity`, `maintenanceBayCapacity`, `distributionMode` (`Distributed Pods` vs `Consolidated Bank`), and `highwayOffsetFt`.
- All charging queues (`Z = -4.6 ft`) remain strictly separated from the main facility highway (`highwayCenterZ = queueLaneZ - highwayOffsetFt`).

*Do not finalize charger-to-robot ratios until full fleet demand and battery discharge behavior are simulated.*
