# Project Trident — Phase 01, Stage 01.1: Foundation and Vertical Columns
**Client:** Blue Ship Sync LLC  
**Document Purpose:** Preliminary Architectural & Structural Visualization Assumptions  
**Configuration Source:** `src/config/buildingConfig.ts`

> **ENGINEERING DISCLAIMER:** All structural dimensions below marked as *Placeholder* are preliminary 3D BIM visualization assumptions established to anchor spatial coordination and parametric geometry. They are **not** validated structural engineering specifications and must not be used for permitting, procurement, or construction without stamped structural and geotechnical engineering design.

---

## 1. Stage 01 Scope & Exclusions

### Included in Stage 01
- Flat site grade plane surrounding the building footprint
- Exact rectangular building footprint (`1,000 ft × 500 ft`)
- Conceptual concrete base slab and underlying foundation pad/footing volume
- Ground-level Finished Floor Level (FFL) elevation datum (`EL. +0'-0"`)
- Parametric X–Y structural column grid (`50 ft × 50 ft` default bay spacing)
- Vertical structural columns + conceptual base plates at every grid intersection
- Unique, deterministic column identification system (`A-01` through `K-21`)
- Technical grid lines, grid bubbles, overall dimensions, and elevation datum tags
- Interactive 3D BIM viewport (Isometric, Orthographic Top, Front Elevation, Side Elevation, orbit/pan/zoom, layer toggles, and column inspection)

### Explicitly Excluded from Stage 01
- Warehouse racking, robots, conveyors, or automation stations
- Exterior walls, curtain walls, dock doors, or roof structure
- Upper operational floor slabs (Floors 2 and 3)
- WMS software, operational dashboards, or decorative equipment

---

## 2. Building Program & Spatial Metrics

| Parameter | Default Value | Notes |
|---|---:|---|
| Building Length (X-Axis, West → East) | `1,000 ft` | `1,000'-0"` |
| Building Width (Y-Axis, North → South) | `500 ft` | `500'-0"` |
| Ground Footprint Area | `500,000 sq ft` | `1,000 × 500 ft` |
| Planned Operational Floors | `3` | Vertical alignment preserved in Stage 01 |
| Planned Gross Floor Area (GFA) | `1,500,000 sq ft` | `3 × 500,000 sq ft` |

---

## 3. Coordinate System & Elevation Datum Convention

1. **Units:** `1 Three.js world unit = 1.00 architectural foot (ft)`.
2. **Plan Origin & World Centering:**
   - Plan `X` runs `0 ft` (West / Grid `1`) to `1,000 ft` (East / Grid `21`), mapped to centered Three.js `worldX = planX - lengthFt / 2` (`-500 ft` to `+500 ft`).
   - Plan `Y` runs `0 ft` (North / Grid `A`) to `500 ft` (South / Grid `K`), mapped to centered Three.js `worldZ = planY - widthFt / 2` (`-250 ft` to `+250 ft`).
3. **Ground-Level Elevation Datum (`EL. +0'-0"`):**
   - `datumElevationFt = 0.00 ft` is anchored to **Top of Concrete Base Slab / Finished Floor Level (FFL)** (`Three.js Y = 0`).
   - All vertical column axes run strictly perpendicular to the datum plane from `Y = 0.00 ft` upward, guaranteeing exact vertical alignment for future Floor 2 and Floor 3 slabs and framing.

---

## 4. Preliminary Modeling Assumptions (Configurable Placeholders)

| Parameter | Config Key | Default | Status |
|---|---|---:|---|
| X-Axis Bay Spacing | `grid.spacingXFt` | `100.00 ft` | Configurable Structural Bay (`10` bays × `100 ft`) |
| Y-Axis Bay Spacing | `grid.spacingYFt` | `100.00 ft` | Configurable Structural Bay (`5` bays × `100 ft`) |
| Column Section Width (X) | `column.widthXFt` | `3.00 ft` | Configurable Placeholder |
| Column Section Depth (Y) | `column.depthYFt` | `3.00 ft` | Configurable Placeholder |
| Column Height (Vertical Placeholder) | `column.heightFt` | `40.00 ft` | Configurable Placeholder (`EL. +0'-0"` to `+40'-0"`) |
| Column Material | `column.materialLabel` | Dark grey concrete | Preliminary Visualization Placeholder |
| Base Plate Thickness | `column.basePlateThicknessFt` | `0.25 ft` | Configurable Placeholder (`3 in`) |
| Base Plate Margin | `column.basePlateMarginFt` | `0.50 ft` | Configurable Placeholder |
| Concrete Base Slab Thickness | `foundation.slabThicknessFt` | `1.00 ft` | Configurable Placeholder (`EL. 0'-0"` to `-1'-0"`) |
| Conceptual Foundation Depth | `foundation.foundationDepthFt` | `4.00 ft` | Configurable Placeholder (`EL. -1'-0"` to `-5'-0"`) |
| Foundation Step Overhang | `foundation.foundationOverhangFt` | `2.50 ft` | Configurable Placeholder |

---

## 5. Structural Grid & Column Identification System

- **X-Axis Grid Lines (West → East):** Numeric labels `1` through `21` (`20` bays × `50 ft = 1,000 ft`).
- **Y-Axis Grid Lines (North → South):** Alphabetic labels `A` through `K` (`10` bays × `50 ft = 500 ft`). Beyond `Z`, labels continue automatically (`AA`, `AB`, ...).
- **Non-Divisible Span Behavior:** If building dimensions are modified to a span not evenly divisible by the bay spacing, interior bays step at the configured spacing and the final bay closes cleanly onto the exact perimeter footprint boundary.
- **Column ID Format:** `<Prefix><RowLetter>-<ZeroPaddedColNumber>`
  - Default range: `A-01` (North-West corner) through `K-21` (South-East corner).
  - Total default column count: `21 × 11 = 231 columns`.
- **Tributary Footprint Area:** Computed per column using exact half-bay midpoints to adjacent grid lines (`625 sq ft` for standard corners, `1,250 sq ft` for perimeter columns, `2,500 sq ft` for interior columns; sum across all 231 columns = `500,000 sq ft`).

---

## 6. Validations Required in Subsequent Structural Engineering Phases

1. **Geotechnical Investigation:** Soil bearing capacity, settlement limits for automated AS/RS / AMR slab flatness (`FF`/`FL`), groundwater table, and footing/pile depth selection.
2. **Gravity & Lateral Framing System:** Structural steel vs. precast/cast-in-place concrete column sizing across 3 operational levels, braced frames or shear walls for wind/seismic loads.
3. **Thermal Expansion & Slab Jointing:** Evaluation of structural expansion joints across the `1,000 ft` building length and shrinkage control joints for automation guidepaths.
4. **Column Base & Foundation Detailing:** Anchor bolt patterns, pier/grade-beam geometry, and uplift resistance.
