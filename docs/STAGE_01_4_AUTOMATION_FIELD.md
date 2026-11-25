# Project Trident — Stage 01.4: Modular Automation Field Design
**Client:** Blue Ship Sync LLC  
**Model Files:** `src/config/buildingConfig.ts`, `src/model/automationField.ts`, `src/components/scene/AutomationFieldLayer.tsx`

> **ENGINEERING DISCLAIMER:** All rack dimensions, robot footprints, turning envelopes, and pillar clearance buffers are configurable preliminary visualization placeholders. No proprietary robot or rack manufacturer specifications are assumed.

---

## 1. Separation of Structural Grid & Navigation Grid

| Layer | Purpose | Default Geometry | Source |
|---|---|---|---|
| **Structural Grid** | Columns, base slab, foundation, bay boundaries | `100 ft × 100 ft` bays (`10 × 5 = 50` bays, `66` columns of `3 × 3 × 40 ft`) | `src/model/structuralModel.ts` |
| **Navigation Grid** | Rack storage, buffers, robot corridors, highways, exclusion zones | Configurable `5.0 ft × 5.0 ft` pitch (`20 × 20 = 400` nodes/bay, `20,000` nodes total) | `src/model/automationField.ts` |

Cell pitch is derived parametrically from placeholder equipment envelopes:
- `cellPitchXFt = max(rackLengthXFt + rackClearanceFt, robotWidthFt + equipmentClearanceFt)` (`5.0 ft` default)
- `cellPitchZFt = max(rackDepthZFt + rackClearanceFt, robotLengthFt + equipmentClearanceFt)` (`5.0 ft` default)

---

## 2. Node Naming Convention & Graph Schema

Every navigation node across the ground floor (`L00`) receives a unique, deterministic ID:

| Classification | Prefix | Subtypes | Barcode Type |
|---|---|---|---|
| Storage | `L00-M##-ST-####` | `rack_storage` | `storage` |
| Travel Corridor | `L00-M##-TR-####` | `secondary_corridor`, `corridor_intersection`, `maintenance_recovery`, `picking_aisle`, `maintenance_bay` | `travel` |
| Primary Highway | `L00-M##-HW-####` | `primary_highway`, `highway_intersection` | `travel` |
| Temporary Buffer | `L00-M##-BF-####` | `temporary_buffer`, `picking_station`, `replenishment_buffer`, `lift_handover_buffer`, `diagnostic_buffer` | `storage` |
| Restricted Zone | `L00-M##-RS-####` | `pillar_exclusion`, `vertical_lift_shaft` | `none` |

Each `NavigationNode` stores: `id`, `floorId`, `moduleId`, `worldX`, `worldZ`, `planXFt`, `planYFt`, `localCol`, `localRow`, `classification`, `subType`, `barcodeType`, `isIntersection`, `isTurningLocation`, `isMaintenanceAccess`, `allowedDirections` (`N/S/E/W`), `neighbors` (connected node IDs), `obstructed`, and `rackEligible`.

---

## 3. Single-Module Prototype (`M01`) & Pillar Exclusion Rules

- **Pillar Exclusion Zones (`RS`)**: Computed from `(column.widthXFt / 2 + pillarClearanceBufferFt)` combined with `max(loadedTurningDiameterFt / 2, rackLengthXFt / 2, rackDepthZFt / 2)`. Any intersecting cell is permanently marked `obstructed: true`, `rackEligible: false`, `barcodeType: 'none'`, with `0` travel edges.
- **Primary Highways (`HW`)**: Dual-lane central N–S (`cols 10–11`) and E–W (`rows 10–11`) spines connecting flush to all four module edges (`N`, `S`, `E`, `W`).
- **Secondary Corridors & Maintenance Ring (`TR`)**: Perimeter maintenance/recovery ring plus internal aisles spaced every `rackBlockDepth + 1` (`3`) cells so every 2-deep storage/buffer cell has direct orthogonal aisle access.
- **Validation (`validateAutomationModule`)**: Confirms unique IDs, regex naming compliance, zero travel barcodes or paths inside pillar clearance zones, navigable BFS connectivity across all `HW`/`TR` nodes, 100% rack/buffer accessibility, and all 4 cardinal highway ports open.

---

## 4. 50-Bay Field Replication & Operational Reassignment

- `generateAutomationField` replicates the validated template across all `50` bays (`M01`–`M50`) and stitches every East–West and North–South seam (`85` inter-module boundaries) so primary highways and boundary corridors form one globally connected floor graph (`20,000` nodes).
- Individual modules can be reassigned via the **Modules** drawer (`Automated Storage`, `Picking Operations`, `Replenishment / Inbound`, `Vertical Transport (VRC)`, `Maintenance & Recovery`) while preserving the primary highway spine and pillar exclusion zones.
