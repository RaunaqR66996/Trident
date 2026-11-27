# STAGE 05.2.5 — Vertical Material Transportation System

## Scope & Floor Connections
Stage 05.2.5 engineers the multi-floor material transportation interfaces linking **`L00 (+0 ft)`**, **`L01 (+27 ft)`**, and **`L02 (+54 ft)`** strictly within `Z02` structural bays (`M13`/`M18` Inbound, `M33`/`M38` Outbound, and central `M25` Service), without finalizing equipment counts ahead of dynamic fulfillment throughput validation.

## Seven-Type Equipment Library
Defined in [verticalTransportLibrary.ts](file:///c:/Users/Raunaq/Downloads/Trident/src/vertical/verticalTransportLibrary.ts):
1. **Vertical Reciprocating Conveyor (`vrc`)** — `3,500 lb` unitized pallet lifts (`L00 <-> L01`).
2. **Pallet Lift (`pallet_lift`)** — `4,000 lb` AMR P&D hydraulic/traction transfer (`L01 -> L00`).
3. **Carton Lift (`carton_lift`)** — `110 lb` reciprocating case lifts (`L00 <-> L01`).
4. **Tote Lift (`tote_lift`)** — `85 lb` high-speed dual-carrier GTP tote lift (`L00 -> L02`).
5. **Continuous Vertical Conveyor (`continuous_vertical_conveyor`)** — `100 lb`, `~1,800 units/hr` continuous case/tote elevation & decline (`L00 <-> L01/L02`).
6. **Transfer Conveyor (`transfer_conveyor`)** — Horizontal interface roller bridges connecting AMR P&D buffers to vertical shaft mouths.
7. **Service Lift (`service_lift`)** — `6,000 lb` bidirectional freight/AMR recovery lift (`M25` center `L00–L02`).

## Physical Separation, Alignment & Asset Properties
- **Inbound vs. Outbound Separation**: North shafts (`M13`/`M18`, `Z < 0`) carry exclusively upward inbound flow; South shafts (`M33`/`M38`, `Z > 0`) carry exclusively downward outbound flow.
- **Every Asset Tracks All 10 Fields**: Equipment ID, origin/destination floors, supported handling unit, nominal payload, loading/unloading interface, travel distance, cycle time, buffer capacity, availability assumption, and nominal throughput.
- **Geometric Validation**: All vertical shafts maintain `<= 0.1 ft` cross-floor alignment deviation, zero structural column clashes, and zero shaft overlaps across all 3 comparison presets (`baseline_balanced`, `high_throughput_cvc`, `redundant_n_plus_1`).

## Non-Finalized Engineering Status
`summary.isLiftCountFinalized === false`. Preset counts (`8 / 10 / 12` lifts) are comparative planning baselines subject to final discrete-event fulfillment wave simulation.
