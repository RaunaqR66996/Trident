# STAGE 05.2.3 — Z04 Reserve Storage & Replenishment Engineering

## Scope & Spatial Boundary
Stage 05.2.3 implements the **Z04 — West Reserve Storage** operational subsystem strictly inside the Z04 envelope supplied by the Master Facility Model (`minX = -720` to `maxX = -500`, `minZ = -430` to `maxZ = +430`, `189,200 sq ft` default footprint, `40 ft` clear height). Existing `Z01` Inbound, `Z02` Three-Level Automation Core (`L00/L01/L02`), `Z03` South Outbound, and `Z05` East Administration remain untouched.

## Implemented Reserve Storage & Support Systems
1. **Selective Pallet Racking (`TRD-Z04-BLK-SEL`)** — Direct 1-selectivity or configurable single/double-deep pallet storage for Class A/B reserve SKUs.
2. **Double-Deep Racking (`TRD-Z04-BLK-DBL`)** — 2-deep LIFO reach racking (`12%` assumed honeycombing accessibility loss).
3. **Slow-Moving Inventory Storage (`TRD-Z04-BLK-SLW`)** — High-density VNA archive storage (`6.5 ft` aisles) for C-class long-tail inventory.
4. **Seasonal Overflow Storage (`TRD-Z04-BLK-SEA`)** — Reconfigurable seasonal surge block.
5. **Floor-Stacked Bulk Inventory (`TRD-Z04-BLK-BLK`)** — Rackless block-stacked pallet lanes (3-high conceptual stack).
6. **Oversized Product Storage (`TRD-Z04-BLK-OVR`)** — Expanded footprint bays for irregular and bulky loads.
7. **Reserve Inventory Replenishment Buffers (`TRD-Z04-BUF-L00`, `L01`, `L02`)** — Three staged transfer buffers linked horizontally (`L00`) and via vertical reciprocating lifts (`L01 +27 ft`, `L02 +54 ft`) to the `Z02` automation core.
8. **Empty Rack & Pallet Pool (`TRD-Z04-BLK-EMP`)** — Recovery pool excluded from active inventory volume & tonnage valuation.

## Parametric Rack Generator & Location ID Schema
- Configurable parameters: `rackRows`, `baysPerRow`, `storageLevels`, `positionsPerLevel`, `rackDepth` (`single` | `double`), `beamElevationStepFt`, `palletDimensionsFt`, `loadEnvelopeFt`, `aisleType` (`standard_counterbalance` 12.0 ft, `reach_truck` 10.5 ft, `vna_turret` 6.5 ft), `rackFillPct`, and normalized 5-class SKU allocation percentages.
- Every modeled storage position receives a globally unique location identifier:
  `TRD-Z04-{CODE}-R{rr}-B{bb}-L{ll}-P{pp}` (e.g., `TRD-Z04-SEL-R01-B01-L01-P01`).

## Separated Traffic Corridors
- **Pedestrian Walkways (`PED`)**: Disjoint perimeter walkways (`TRD-Z04-COR-PED-NORTH`, `TRD-Z04-COR-PED-WEST`).
- **Forklift Arterials & Cross Aisles (`FORKLIFT`)**: North-South spine and East-West transfer aisles (`TRD-Z04-COR-FLT-MAIN`, `CROSS-N`, `CROSS-S`).
- **AMR Replenishment Corridor (`AMR`)**: Dedicated East transfer spine (`TRD-Z04-COR-AMR-EAST`) connecting replenishment buffers into `Z02`.

## Engineering Boundary & Non-Certified Disclaimer
All computed capacities (`theoreticalPositions`, `usablePositions`, `occupiedPositions`, storage densities, case/unit counts, and tonnage) carry explicit `isVerifiedLoadBearingCapacity: false` and `isVerifiedOperationalCapacity: false` flags. Conceptual numbers are **NOT** certified slab/rack structural load-bearing ratings or verified operational throughput guarantees.
