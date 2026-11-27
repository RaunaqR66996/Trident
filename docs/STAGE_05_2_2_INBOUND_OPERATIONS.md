# PROJECT TRIDENT — STAGE 05.2.2 INBOUND OPERATIONS ENGINEERING
**Client:** Blue Ship Sync LLC  
**Stage:** Phase 02 / Stage 05.2.2 — North-Side Inbound Operations Subsystem (`Z01`)  
**Scope:** Configurable Receiving Docks & Levelers, Unloading Aprons, Staging, LPN/DWS/NPI/QA Verification, Damaged/Quarantine Segregation, Depalletizers, Empty Pallet Handling, Three Independent Core Pathways (`A->L00`, `B->L01`, `C->L02`), Contextual 3D Selection & Visibility Controls  

> [!IMPORTANT]
> Stage 05.2.2 builds strictly inside **`Z01` — North Inbound Operations** (`X: -500..+500`, `Z: -430..-250` default) without modifying any `Z02` structural column, floor slab elevation, navigation barcode, or automation rack coordinate. Independent visibility (`Z01`, `inboundOperations`, `inboundPathways`, `inboundMaintenanceEnvelopes`) updates only the inbound subsystem without rebuilding `Z02–Z05`.

---

## 1. Subsystem Equipment Inventory (`src/inbound/inboundOperationsModel.ts`)

| Functional Category | Identifier Prefix / IDs | Count | Key Engineering Specs (Configurable Preliminary Assumptions) |
| :--- | :--- | :---: | :--- |
| Receiving Dock Doors & Levelers | `TRD-Z01-DOCK-01..24` | `24` (8–36) | `9×10 ft` overhead doors, `7×8 ft` hydraulic pit levelers (`40,000 lbs`), exterior `54 ft` trailer stalls |
| Trailer Unloading Aprons | `TRD-Z01-UNLOAD-A/B/C` | `3` | Sector-aligned unloading pads feeding Pathways A (`L00`), B (`L01`), C (`L02`) |
| Full-Pallet Staging Lanes | `TRD-Z01-PSTG-01..06` | `6` (4–10) | `16` pallets/lane floor-striped queue cells (`96` staging spots total) |
| Loose Carton Receiving | `TRD-Z01-LCR-01/02` | `2` | Telescopic belt take-away & tote decant receiving lines |
| Barcode & LPN Verification | `TRD-Z01-LPN-01/02` | `2` | 4-sided pallet optical portal + print-and-apply case LPN gate |
| Dimension, Weigh & Scan (DWS) | `TRD-Z01-DWS-01/02` | `2` | In-motion laser cubing, checkweigher & 5-sided barcode tunnel |
| New Product Intro (NPI) | `TRD-Z01-NPI-01` | `1` | Cubing hood, scale, imaging & master-data capture (`180 SKUs/hr`) |
| Receiving QA & Compliance | `TRD-Z01-QA-01/02` | `2` | Lot #, Serial #, Country-of-Origin (COO), Expiration & QA sampling |
| Depalletization Equipment | `TRD-Z01-DEPAL-01..02` | `2` (1–4) | Robotic/semi-auto depalletizers breaking pallets into L01 case flow |
| Empty Pallet Collection | `TRD-Z01-EPAL-01` | `1` | Automated pallet magazine capturing stripped GMA pallets (`96` cap) |
| Damaged Product Segregation | `TRD-Z01-DMG-01` | `1` | Segregated forklift hazard bay (`20` pallet positions) |
| Discrepancy & Quarantine Cage | `TRD-Z01-QRN-01` | `1` | Security wire enclosure (`24` hold bins) for PO/QA/expired-lot holds |
| Core Induction Buffers | `TRD-Z01-BUF-L00/L01/L02` | `3` | `48` plt (`L00`), `320` cs incline (`L01 +27 ft`), `480` totes spiral lift (`L02 +54 ft`) |

---

## 2. Three Independent Receiving-to-Induction Material Pathways

| Pathway | Material Flow | Docks | Stations & Screening | Induction Buffer | Target Core Floor (`Z02`) | Rate / Residency |
| :---: | :--- | :---: | :--- | :---: | :---: | :---: |
| **`PATH_A_L00`** | Unitized Full Pallets | Docks `01–12` | `UNLOAD-A` -> `PSTG-01..06` -> `LPN-01` -> `QA-01` | `TRD-Z01-BUF-L00` | **`L00` (`+0 ft`)** | `90 plt/hr` · `48` plt (`32.0 min`) |
| **`PATH_B_L01`** | Corrugated Cases | Docks `13–18` | `UNLOAD-B` -> `LCR-01` / `DEPAL-01..02` -> `DWS-01` -> `LPN-02` | `TRD-Z01-BUF-L01` | **`L01` (`+27 ft`)** | `720 cs/hr` · `320` cs (`26.7 min`) |
| **`PATH_C_L02`** | Individual Units & Totes | Docks `19–24` | `UNLOAD-C` -> `LCR-02` / `NPI-01` -> `DWS-02` -> `QA-02` | `TRD-Z01-BUF-L02` | **`L02` (`+54 ft`)** | `1,800 u/hr` · `480` totes (`16.0 min`) |

---

## 3. Circulation, Maintenance Envelopes & Interactive Controls
- **MHE & Pedestrian Circulation (`corridors`):** North & South E-W MHE spines (`14–15 ft` wide), West cross-corridor (`>16 ft`), and a South green pedestrian walkway (`~6 ft`) separating associate traffic from forklifts.
- **Maintenance Access:** Every workstation and equipment cell carries a configurable perimeter maintenance clearance (`5.0 ft` default, toggleable in 3D via **`Facility` -> `Maintenance Access Envelopes`**).
- **3D Contextual Inspection (`InboundAssetInspector.tsx`):** Clicking any dock door, unloading apron, lane, station, quarantine cage, or induction buffer selects it in 3D and opens its engineering properties panel (envelope, maintenance clearance, rate, buffer capacity, dock leveler specs, Lot/Serial/COO/Expiration verification flags, downstream links, and `Focus`).
