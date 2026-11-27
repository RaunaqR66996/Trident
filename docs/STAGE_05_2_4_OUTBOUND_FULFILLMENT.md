# STAGE 05.2.4 — Z03 Outbound Fulfillment & Shipping Engineering

## Scope & Spatial Boundary
Stage 05.2.4 implements the **Z03 — South Outbound Operations** module strictly inside Z03 bounds (`minX = -500` to `maxX = +500`, `minZ = +250` to `maxZ = +250 + southOutboundDepthFt`, `36 ft` clear height) while preserving `Z01`, `Z02` automation core (`L00/L01/L02`), `Z04` reserve storage, and `Z05` administration.

## Three Independent Fulfillment Streams
1. **Stream A — Full Pallet (`L00 +0 ft -> FTL`)**:
   - `TRD-Z03-A01-EXT` (L00 pallet extraction interface)
   - `TRD-Z03-A02-IDV` (Pallet identity verification)
   - `TRD-Z03-A03-WDM` (Weight & dimensional audit)
   - `TRD-Z03-A04-WRP` (Stretch wrapping)
   - `TRD-Z03-A05-LBL` (SSCC-18 shipping label application)
   - `TRD-Z03-BUF-FTL` / `STG-FTL` / `CLN-FTL` -> `TRD-Z03-DOK-FTL-01..NN`
2. **Stream B — Case & LTL (`L01 +27 ft -> LTL`)**:
   - `TRD-Z03-B01-DSC` (L01 case decline interface)
   - `TRD-Z03-B02-SRT` (Automated sliding-shoe case sortation)
   - `TRD-Z03-B03-CON` (Order consolidation buffer)
   - `TRD-Z03-B04-PLT` (Mixed-SKU robotic palletizer)
   - `TRD-Z03-B05-OPT` (Pallet pattern optimization controller)
   - `TRD-Z03-B06-STB` (Pallet stability verification)
   - `TRD-Z03-B07-WRP` (LTL stretch wrap & PRO labeling)
   - `TRD-Z03-BUF-LTL` / `STG-LTL` / `CLN-LTL` -> `TRD-Z03-DOK-LTL-01..NN`
3. **Stream C — Each & Parcel (`L02 +54 ft -> PARCEL`)**:
   - `TRD-Z03-C01-DSC` (L02 each-picking decline interface)
   - `TRD-Z03-C02-CON` (Multi-item order consolidation)
   - `TRD-Z03-C03-BOX` (Automated carton selection)
   - `TRD-Z03-C04-ERC` (Carton erection)
   - `TRD-Z03-C05-PKG` (Protective packaging & dunnage)
   - `TRD-Z03-C06-WGT` (In-motion parcel checkweighing)
   - `TRD-Z03-C07-SEL` (Automated carton sealing)
   - `TRD-Z03-C08-LBL` (Print-and-apply carrier labeling)
   - `TRD-Z03-C09-SRT` (Parcel sortation)
   - `TRD-Z03-BUF-PCL` / `STG-PCL` / `CLN-PCL` -> `TRD-Z03-DOK-PCL-01..NN`

## Dedicated Shipping Areas, Exception Spurs & Traceability
- **Shipping Areas**: Disjoint FTL, LTL, and Parcel columns with configurable dock door counts (`2–14` each), carrier lanes, floor staging lanes, and buffered queues (`ftlBufferCapacityPallets`, `ltlBufferCapacityPallets`, `parcelBufferCapacityCartons`).
- **Exception Diversion Pathways**: All 5 required exception triggers (`EXC_DAMAGED`, `EXC_QTY_MISMATCH`, `EXC_BARCODE_FAIL`, `EXC_WEIGHT_DISCREPANCY`, `EXC_INCOMPLETE_ORDER`) divert cleanly to isolated West (`TRD-Z03-EXC-W`) and East (`TRD-Z03-EXC-E`) exception hospital spurs.
- **Custody Traceability**: Continuous stage codes connect originating storage positions (`TRD-Z02-*` / `TRD-Z04-*`) through every outbound gate to `SSCC-18` pallets or carrier parcel tracking numbers and dock doors.
