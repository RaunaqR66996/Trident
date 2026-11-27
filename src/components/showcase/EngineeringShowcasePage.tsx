import {
  SHOWCASE_GALLERY_ITEMS,
  SHOWCASE_HERO_IMAGE,
  SHOWCASE_OVERVIEW_DEMO_GIF,
  SHOWCASE_WALK_DEMO_GIF,
} from '../../showcase/showcaseAssets';
import {
  TRIDENT_DEVELOPMENT_TIMELINE,
  TRIDENT_ROADMAP_PHASES,
} from '../../showcase/showcaseData';
import type { ShowcaseLiveSpecs, ShowcaseTargetId } from '../../showcase/showcaseTypes';
import { ShowcaseGallery } from './ShowcaseGallery';

interface EngineeringShowcasePageProps {
  specs: ShowcaseLiveSpecs;
  onClose: () => void;
  onOpenPresentation: () => void;
  onExploreIn3D: (targetId: ShowcaseTargetId) => void;
}

const fmtInt = (val: number): string => Math.round(val).toLocaleString('en-US');

const ZONE_ROLE_NOTES: Readonly<Record<string, { focus: string; targetId: ShowcaseTargetId }>> = {
  Z01: {
    focus: 'Trailer aprons, receiving docks, LPN/DWS scan arches, QA/NPI benches & Path A/B/C risers',
    targetId: 'inbound_zone',
  },
  Z02: {
    focus: 'Three-level robotics automation core (L00 MPU, L01 MCU, L02 MSU) & vertical lift shafts',
    targetId: 'level_l00',
  },
  Z03: {
    focus: 'Streams A (FTL), B (LTL mixed-SKU palletizing) & C (Parcel cartonization) + 5 exception hospitals',
    targetId: 'outbound_zone',
  },
  Z04: {
    focus: 'Eight reserve storage modes (selective, double-deep, bulk, seasonal) & Z02 replenishment cross-aisles',
    targetId: 'reserve_storage',
  },
  Z05: {
    focus: 'Main lobby, welfare & breakrooms, MEP utilities, 2-hr enclosed rooms & L01 overlook control tower',
    targetId: 'master_layout_top',
  },
};

const LEVEL_TARGETS: Readonly<Record<string, ShowcaseTargetId>> = {
  L00: 'level_l00',
  L01: 'level_l01',
  L02: 'level_l02',
};

/**
 * Full-screen scrollable Blue Ship Sync LLC engineering showcase integrated directly
 * inside the active Project TRIDENT workspace and driven by live scene data.
 */
export function EngineeringShowcasePage({
  specs,
  onClose,
  onOpenPresentation,
  onExploreIn3D,
}: EngineeringShowcasePageProps) {
  return (
    <section
      className="tsw-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Project TRIDENT Engineering Showcase"
    >
      <header className="tsw-topbar">
        <div className="tsw-brand">
          <div className="tsw-brand-mark" aria-hidden="true">
            T
          </div>
          <div>
            <div className="tsw-brand-eyebrow">BLUE SHIP SYNC LLC</div>
            <div className="tsw-brand-name">Project TRIDENT — Engineering Showcase</div>
          </div>
        </div>

        <nav className="tsw-nav" aria-label="Showcase Sections">
          <a href="#tsw-overview">Overview</a>
          <a href="#tsw-specs">Live Specs</a>
          <a href="#tsw-gallery">Gallery</a>
          <a href="#tsw-levels">L00–L02</a>
          <a href="#tsw-structure">Structure</a>
          <a href="#tsw-operations">Operations</a>
          <a href="#tsw-walk">TRIDENT Walk</a>
          <a href="#tsw-timeline">Timeline</a>
          <a href="#tsw-roadmap">Roadmap</a>
        </nav>

        <div className="tsw-topbar-actions">
          <button
            type="button"
            className="tsw-btn-secondary"
            onClick={onOpenPresentation}
          >
            Presentation Mode
          </button>
          <button type="button" className="tsw-btn-primary" onClick={onClose}>
            Return to 3D Workspace
          </button>
        </div>
      </header>

      <div className="tsw-scroll">
        {/* HERO SECTION */}
        <section id="tsw-overview" className="tsw-section tsw-hero">
          <div className="tsw-hero-copy">
            <div className="tsw-pill-row">
              <span className="tsw-pill tsw-pill-cyan">
                BLUE SHIP SYNC LLC · LOGISTICS DIGITAL TWIN
              </span>
              <span className="tsw-pill tsw-pill-warn">
                Modeled Conceptual Twin · Unvalidated Operating Capacity
              </span>
            </div>

            <h1 className="tsw-hero-title">
              Project TRIDENT — Three-Level Automated Distribution Center
            </h1>
            <p className="tsw-hero-lead">
              An integrated spatial, structural, automation, and immersive walkthrough digital twin
              uniting inbound receiving, a three-story robotics fulfillment core (L00–L02), reserve
              rack storage, outbound parcel/LTL/FTL dispatch, and human-scale exploration inside one
              continuous open-plan facility model.
            </p>

            <div className="tsw-vision-box">
              <div className="tsw-vision-label">ENGINEERING VISION</div>
              <p>
                Eliminate fragmented 2D layouts and siloed spreadsheet models by anchoring structural
                steel, optical fiducial navigation, vertical transport, parametric racks/AMRs, and
                stakeholder walkthroughs on one live single-source coordinate datum (
                <code>Z02 L00 EL +0.0 ft</code>).
              </p>
            </div>

            <div className="tsw-hero-ctas">
              <button
                type="button"
                className="tsw-btn-primary tsw-btn-lg"
                onClick={() => onExploreIn3D('facility_isometric')}
              >
                Explore Live 3D Model
              </button>
              <button
                type="button"
                className="tsw-btn-secondary tsw-btn-lg"
                onClick={onOpenPresentation}
              >
                Launch Presentation Mode
              </button>
              <button
                type="button"
                className="tsw-btn-ghost tsw-btn-lg"
                onClick={() => onExploreIn3D('walk_street_view')}
              >
                Enter TRIDENT Walk
              </button>
            </div>
          </div>

          <div className="tsw-hero-media">
            <img
              src={SHOWCASE_HERO_IMAGE}
              alt="Project TRIDENT Complete Facility Isometric View"
              className="tsw-hero-image"
            />
            <div className="tsw-kpi-strip">
              <div className="tsw-kpi-card">
                <span className="tsw-kpi-value">
                  {fmtInt(specs.facility.totalLengthFt)} × {fmtInt(specs.facility.totalWidthFt)} ft
                </span>
                <span className="tsw-kpi-label">Campus Envelope</span>
              </div>
              <div className="tsw-kpi-card">
                <span className="tsw-kpi-value">{fmtInt(specs.facility.totalGrossAreaSqFt)}</span>
                <span className="tsw-kpi-label">Total Gross Sq Ft</span>
              </div>
              <div className="tsw-kpi-card">
                <span className="tsw-kpi-value">{fmtInt(specs.structure.zoningCoreGrossSqFt)}</span>
                <span className="tsw-kpi-label">Core 3-Level Sq Ft</span>
              </div>
              <div className="tsw-kpi-card">
                <span className="tsw-kpi-value">{fmtInt(specs.automation.totalRacks)}</span>
                <span className="tsw-kpi-label">Deployed Racks</span>
              </div>
              <div className="tsw-kpi-card">
                <span className="tsw-kpi-value">{fmtInt(specs.automation.totalRobots)}</span>
                <span className="tsw-kpi-label">Deployed AMRs</span>
              </div>
              <div className="tsw-kpi-card">
                <span className="tsw-kpi-value">
                  {fmtInt(specs.operations.inboundDockCount)} / {fmtInt(specs.operations.outboundDockCount)}
                </span>
                <span className="tsw-kpi-label">Inb / Outb Docks</span>
              </div>
            </div>
          </div>
        </section>

        {/* LIVE FACILITY SPECIFICATIONS */}
        <section id="tsw-specs" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">LIVE TELEMETRY & AREA ACCOUNTING</div>
              <h2 className="tsw-section-title">Live Facility Specifications</h2>
              <p className="tsw-section-desc">
                Computed in real time from active TRIDENT scene assemblies ({specs.facility.facilityId}{' '}
                / {specs.facility.buildingId}). Modeled parametric quantities are explicitly separated
                from PE-stamped or simulation-validated capacities.
              </p>
            </div>
            <button
              type="button"
              className="tsw-btn-secondary"
              onClick={() => onExploreIn3D('master_layout_top')}
            >
              Inspect Master Plan in 3D
            </button>
          </div>

          <div className="tsw-stat-grid">
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Total Footprint Area</span>
              <strong className="tsw-stat-val">
                {fmtInt(specs.facility.totalFootprintSqFt)} sq ft
              </strong>
              <span className="tsw-stat-sub">
                {specs.facility.zoneCount} Primary Zones · {specs.facility.interfaceCount} Inter-Zone
                Interfaces
              </span>
            </div>
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Usable / Allocated Floor Area</span>
              <strong className="tsw-stat-val">
                {fmtInt(specs.facility.totalUsableAreaSqFt)} sq ft
              </strong>
              <span className="tsw-stat-sub">
                Allocated across L00–L02 & wings: {fmtInt(specs.facility.totalAllocatedAreaSqFt)} sq ft
              </span>
            </div>
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Peak Structural Envelope Height</span>
              <strong className="tsw-stat-val">+{specs.facility.maxRoofElevationFt} ft</strong>
              <span className="tsw-stat-sub">
                {specs.facility.openPlanDefault ? 'Open-Plan Interior Default' : 'Partitioned'} ·{' '}
                {specs.facility.retainedEnclosureCount} Retained Z05 Enclosures
              </span>
            </div>
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Pilot Compatibility Verification</span>
              <strong className="tsw-stat-val">
                {specs.automation.allPilotChecksPassed ? 'All Checks Passed' : 'Review Required'}
              </strong>
              <span className="tsw-stat-sub">
                {fmtInt(specs.automation.totalNavigationNodes)} Navigation Nodes across 3 Core Floors
              </span>
            </div>
          </div>

          <div className="tsw-table-wrap">
            <table className="tsw-table">
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Engineering Role</th>
                  <th>Plan Envelope (L × W)</th>
                  <th>Clear Height</th>
                  <th>Footprint</th>
                  <th>Gross Sq Ft</th>
                  <th>Usable Sq Ft</th>
                  <th>Levels</th>
                  <th>3D View</th>
                </tr>
              </thead>
              <tbody>
                {specs.zones.map((z) => {
                  const meta = ZONE_ROLE_NOTES[z.zoneId];
                  return (
                    <tr key={z.zoneId}>
                      <td>
                        <strong>{z.zoneId}</strong>
                        <div className="tsw-td-sub">{z.name}</div>
                      </td>
                      <td className="tsw-td-wrap">{meta?.focus ?? z.uniqueId}</td>
                      <td>
                        {fmtInt(z.lengthXFt)} × {fmtInt(z.widthZFt)} ft
                      </td>
                      <td>{z.clearHeightFt} ft</td>
                      <td>{fmtInt(z.footprintSqFt)}</td>
                      <td>{fmtInt(z.grossAreaSqFt)}</td>
                      <td>{fmtInt(z.usableAreaSqFt)}</td>
                      <td>{z.levelCount}</td>
                      <td>
                        <button
                          type="button"
                          className="tsw-btn-mini"
                          onClick={() => onExploreIn3D(meta?.targetId ?? 'facility_isometric')}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="tsw-disclaimer-box" role="note" aria-label="Engineering Validation Boundary">
            <div className="tsw-disclaimer-title">
              MODELED SPECIFICATION BOUNDARY (NOT VALIDATED OPERATING CAPACITY)
            </div>
            <ul>
              <li>{specs.disclaimers.overall}</li>
              <li>{specs.disclaimers.reserve}</li>
              <li>{specs.disclaimers.outbound}</li>
              <li>{specs.disclaimers.vertical}</li>
            </ul>
          </div>
        </section>

        {/* INTERACTIVE VISUAL GALLERY & ANIMATED DEMOS */}
        <section id="tsw-gallery" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">ACTUAL WEBGL CAPTURES · ZERO MOCKUPS</div>
              <h2 className="tsw-section-title">Interactive Visual Gallery & Animated Demos</h2>
              <p className="tsw-section-desc">
                All 17 screenshots and both animated sequences below were captured directly from the live
                Project TRIDENT WebGL renderer. Click any image to zoom up to 300% or jump directly
                into that exact 3D camera state.
              </p>
            </div>
          </div>

          <div className="tsw-demo-grid">
            <article className="tsw-demo-card">
              <img
                src={SHOWCASE_OVERVIEW_DEMO_GIF}
                alt="Project TRIDENT Animated Facility & Subsystem Overview"
                className="tsw-demo-gif"
              />
              <div className="tsw-demo-body">
                <h3>Animated Multi-Subsystem Tour (L00–L02 & Z01–Z05)</h3>
                <p>
                  Cycles across campus isometric overview, master plan zoning, cutaway slab layers,
                  all three fulfillment levels, steel frame, inbound, reserve, outbound, and Equipment
                  Lab.
                </p>
                <button
                  type="button"
                  className="tsw-btn-primary"
                  onClick={() => onExploreIn3D('facility_isometric')}
                >
                  Open Interactive Campus in 3D
                </button>
              </div>
            </article>

            <article className="tsw-demo-card">
              <img
                src={SHOWCASE_WALK_DEMO_GIF}
                alt="TRIDENT Walk Continuous Three-Floor Street View & Fly Navigation"
                className="tsw-demo-gif"
              />
              <div className="tsw-demo-body">
                <h3>TRIDENT Walk — Continuous Multi-Floor Navigation</h3>
                <p>
                  Real-time walkthrough transitioning from north exterior truck yard through the Z01
                  open-plan crossing, across L00/L01/L02 automated aisles with overhead steel ceilings,
                  into Fly inspection.
                </p>
                <button
                  type="button"
                  className="tsw-btn-primary"
                  onClick={() => onExploreIn3D('walk_street_view')}
                >
                  Enter TRIDENT Street View
                </button>
              </div>
            </article>
          </div>

          <ShowcaseGallery items={SHOWCASE_GALLERY_ITEMS} onExploreIn3D={onExploreIn3D} />
        </section>

        {/* THREE-LEVEL FULFILLMENT ARCHITECTURE */}
        <section id="tsw-levels" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">Z02 CENTRAL AUTOMATION CORE</div>
              <h2 className="tsw-section-title">Three-Level Fulfillment Architecture (L00–L02)</h2>
              <p className="tsw-section-desc">
                Segregating handling units by structural tier unlocks three synchronized fulfillment
                layers above one {fmtInt(specs.structure.coreLengthFt)} ×{' '}
                {fmtInt(specs.structure.coreWidthFt)} ft core slab.
              </p>
            </div>
          </div>

          <div className="tsw-three-col">
            {specs.floors.map((floor) => (
              <article key={floor.floorId} className="tsw-card">
                <div className="tsw-card-top">
                  <span className="tsw-pill tsw-pill-cyan">EL +{floor.elevationFt}.0 ft</span>
                  <span className="tsw-card-tag">{floor.handlingUnit}</span>
                </div>
                <h3>{floor.label}</h3>
                <dl className="tsw-kv-list">
                  <div>
                    <dt>Gross Floor Area</dt>
                    <dd>{fmtInt(floor.grossAreaSqFt)} sq ft</dd>
                  </div>
                  <div>
                    <dt>Deployed Racks</dt>
                    <dd>{fmtInt(floor.racks)}</dd>
                  </div>
                  <div>
                    <dt>Assigned AMRs</dt>
                    <dd>{fmtInt(floor.robots)}</dd>
                  </div>
                  <div>
                    <dt>Induction / Outbound</dt>
                    <dd>
                      {fmtInt(floor.inductionStations)} / {fmtInt(floor.outboundStations)}
                    </dd>
                  </div>
                  <div>
                    <dt>Chargers / Maint Bays</dt>
                    <dd>
                      {fmtInt(floor.chargers)} / {fmtInt(floor.maintenanceBays)}
                    </dd>
                  </div>
                  <div>
                    <dt>Fiducial Nodes</dt>
                    <dd>{fmtInt(floor.navigationNodes)}</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  className="tsw-btn-primary tsw-btn-block"
                  onClick={() => onExploreIn3D(LEVEL_TARGETS[floor.floorId] ?? 'facility_isometric')}
                >
                  Inspect {floor.floorId} in 3D
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* STRUCTURAL ENGINEERING & FACILITY ZONING */}
        <section id="tsw-structure" className="tsw-section">
          <div className="tsw-two-col">
            <div className="tsw-card">
              <div className="tsw-eyebrow">STAGE 01–02.2 · STAGE 05.2.11.2 OPEN-PLAN</div>
              <h2 className="tsw-card-title">Structural Steel & Open-Plan Architecture</h2>
              <p className="tsw-card-text">
                A continuous three-level steel grid spans {fmtInt(specs.structure.coreLengthFt)} ×{' '}
                {fmtInt(specs.structure.coreWidthFt)} ft with {specs.structure.baysPerFloor} structural
                bays ({specs.structure.baySizeFt}), supported by {specs.structure.columnsCount} full-height
                columns and {fmtInt(specs.structure.framingMembersCount)} steel framing members. Three
                configurable elevated framing concepts (Deep Steel Girder, Long-Span Truss, and Hybrid)
                support composite metal decking and concrete slabs with {specs.structure.slabShaftsCount}{' '}
                slab penetrations.
              </p>
              <p className="tsw-card-text">
                Stage 05.2.11.2 converted the interior between Z01–Z05 into a continuous open-plan
                warehouse across L00, L01, and L02—replacing solid inter-zone partitions with painted floor
                boundaries, green pedestrian crosswalks, yellow safety guardrails, and {specs.facility.retainedEnclosureCount}{' '}
                retained fire/utility enclosures in Z05.
              </p>
              <div className="tsw-btn-row">
                <button
                  type="button"
                  className="tsw-btn-primary"
                  onClick={() => onExploreIn3D('structural_steel')}
                >
                  Inspect Steel Frame
                </button>
                <button
                  type="button"
                  className="tsw-btn-secondary"
                  onClick={() => onExploreIn3D('exploded_floors')}
                >
                  Open Exploded Cutaway
                </button>
              </div>
            </div>

            <div className="tsw-card">
              <div className="tsw-eyebrow">STAGE 02.4–04.7 · AUTOMATION & FIDUCIAL TOPOLOGY</div>
              <h2 className="tsw-card-title">Facility Zoning & Automation Equipment</h2>
              <p className="tsw-card-text">
                Single-lane directional AMR highways replace dual-lane corridors across all 50 automation
                bays, reclaiming rack storage slots while carving explicit rotational turning zones at
                highway intersections, station buffers, and lift interfaces.
              </p>
              <dl className="tsw-kv-list">
                <div>
                  <dt>Racks by Type (MPU / MCU / MSU)</dt>
                  <dd>
                    {fmtInt(specs.automation.racksMpu)} / {fmtInt(specs.automation.racksMcu)} /{' '}
                    {fmtInt(specs.automation.racksMsu)}
                  </dd>
                </div>
                <div>
                  <dt>AMR Fleet (Heavy Pallet / Mobile Rack)</dt>
                  <dd>
                    {fmtInt(specs.automation.robotsHeavyPallet)} /{' '}
                    {fmtInt(specs.automation.robotsMobileRack)}
                  </dd>
                </div>
                <div>
                  <dt>Stations (Induction / Outbound)</dt>
                  <dd>
                    {fmtInt(specs.automation.totalInductionStations)} /{' '}
                    {fmtInt(specs.automation.totalOutboundStations)}
                  </dd>
                </div>
                <div>
                  <dt>Charging & Maintenance Infrastructure</dt>
                  <dd>
                    {fmtInt(specs.automation.totalChargers)} chargers ·{' '}
                    {fmtInt(specs.automation.totalMaintenanceBays)} maint bays
                  </dd>
                </div>
              </dl>
              <div className="tsw-btn-row">
                <button
                  type="button"
                  className="tsw-btn-primary"
                  onClick={() => onExploreIn3D('equipment_inspection')}
                >
                  Open Equipment Lab
                </button>
                <button
                  type="button"
                  className="tsw-btn-secondary"
                  onClick={() => onExploreIn3D('amr_highways')}
                >
                  Inspect AMR Highways
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* INBOUND, RESERVE, OUTBOUND & MATERIAL FLOW */}
        <section id="tsw-operations" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">STAGES 05.2.2 – 05.2.5 · INTEGRATED SUBSYSTEMS</div>
              <h2 className="tsw-section-title">
                Inbound, Reserve Storage, Outbound & Material Flow Architecture
              </h2>
              <p className="tsw-section-desc">
                End-to-end physical material routing connecting receiving docks, verification benches,
                high-bay reserve storage, vertical transportation shafts, and multi-stream fulfillment
                shipping.
              </p>
            </div>
          </div>

          <div className="tsw-flow-schematic" aria-label="End-to-End Material Flow Diagram">
            <div className="tsw-flow-node">
              <span className="tsw-flow-badge">Z01 · NORTH</span>
              <h4>Inbound Receiving</h4>
              <p>
                {specs.operations.inboundDockCount} Docks · {specs.operations.inboundPathwayCount}{' '}
                Independent Streams (A→L00, B→L01, C→L02) · {specs.operations.inboundAssetsCount} Assets
              </p>
            </div>
            <div className="tsw-flow-arrow" aria-hidden="true">
              →
            </div>
            <div className="tsw-flow-node is-accent">
              <span className="tsw-flow-badge">Z02 + VMT · CORE</span>
              <h4>L00 / L01 / L02 & Vertical Lifts</h4>
              <p>
                {fmtInt(specs.automation.totalRacks)} Racks · {specs.operations.verticalLiftCount}{' '}
                Lifts · {specs.operations.verticalTransferConveyorCount} Transfers ·{' '}
                {specs.operations.verticalFloorOpeningsCount} Floor Openings
              </p>
            </div>
            <div className="tsw-flow-arrow" aria-hidden="true">
              ⇄
            </div>
            <div className="tsw-flow-node">
              <span className="tsw-flow-badge">Z04 · WEST</span>
              <h4>Reserve & Replenishment</h4>
              <p>
                {specs.operations.reserveSystemsCount} Systems ·{' '}
                {fmtInt(specs.operations.reserveUsablePositions)} Usable /{' '}
                {fmtInt(specs.operations.reserveTheoreticalPositions)} Theoretical Pos (
                {specs.operations.reserveUsableDensityPer1000SqFt.toFixed(1)}/1k sf)
              </p>
            </div>
            <div className="tsw-flow-arrow" aria-hidden="true">
              →
            </div>
            <div className="tsw-flow-node">
              <span className="tsw-flow-badge">Z03 · SOUTH</span>
              <h4>Outbound Dispatch</h4>
              <p>
                {specs.operations.outboundDockCount} Docks ({specs.operations.outboundFtlDocks} FTL /{' '}
                {specs.operations.outboundLtlDocks} LTL / {specs.operations.outboundParcelDocks} Parcel)
                · {specs.operations.outboundExceptionHospitals} Exception Hospitals
              </p>
            </div>
          </div>

          <div className="tsw-three-col">
            <article className="tsw-card">
              <h3>Z01 Inbound Engineering</h3>
              <p className="tsw-card-text">
                Full trailer unloading aprons, pit levelers, LPN barcode scanning, DWS arches, NPI and
                QA/lot/COO verification stations, quarantined discrepancy fencing, depalletizers, and empty
                pallet return loops.
              </p>
              <button
                type="button"
                className="tsw-btn-secondary tsw-btn-block"
                onClick={() => onExploreIn3D('inbound_zone')}
              >
                Explore Z01 Inbound in 3D
              </button>
            </article>

            <article className="tsw-card">
              <h3>Z04 Reserve Storage</h3>
              <p className="tsw-card-text">
                Parametric rack generator spanning selective, double-deep, bulk floor-stack, oversized,
                slow-moving, seasonal overflow, empty pallet pool, and reserve-to-core replenishment with
                separated forklift/AMR/pedestrian lanes.
              </p>
              <button
                type="button"
                className="tsw-btn-secondary tsw-btn-block"
                onClick={() => onExploreIn3D('reserve_storage')}
              >
                Explore Z04 Reserve in 3D
              </button>
            </article>

            <article className="tsw-card">
              <h3>Z03 Outbound & VMT</h3>
              <p className="tsw-card-text">
                Segregated FTL full-pallet, LTL mixed-SKU robotic palletizing, and automated parcel
                cartonization streams with custody traceability and 5 exception diversion pathways.
              </p>
              <button
                type="button"
                className="tsw-btn-secondary tsw-btn-block"
                onClick={() => onExploreIn3D('outbound_zone')}
              >
                Explore Z03 Outbound in 3D
              </button>
            </article>
          </div>
        </section>

        {/* TRIDENT WALK */}
        <section id="tsw-walk" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">STAGES 05.2.11 – 05.2.11.2 · IMMERSIVE FACILITY ENGINE</div>
              <h2 className="tsw-section-title">
                TRIDENT Walk — Google Street View-Inspired Digital Twin
              </h2>
              <p className="tsw-section-desc">
                Human-scale exploration inside the same live 3D warehouse scene—with full overhead L01
                and L02 structural ceilings, directional waypoint chevrons, spatial-hash collision, and
                shortest-path multi-floor personnel routing.
              </p>
            </div>
          </div>

          <div className="tsw-stat-grid">
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Navigation Nodes</span>
              <strong className="tsw-stat-val">{fmtInt(specs.operations.walkNodesCount)}</strong>
              <span className="tsw-stat-sub">Linked exterior + Z01–Z05 + L00–L02 graph</span>
            </div>
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Personnel Stair / Elevator Connectors</span>
              <strong className="tsw-stat-val">
                {fmtInt(specs.operations.walkPersonnelConnectorsCount)}
              </strong>
              <span className="tsw-stat-sub">Strict separation from material-only VRC lifts</span>
            </div>
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Spatial Collision Volumes</span>
              <strong className="tsw-stat-val">{fmtInt(specs.operations.walkCollidersCount)}</strong>
              <span className="tsw-stat-sub">Columns, racks, perimeter walls & enclosed suites</span>
            </div>
            <div className="tsw-stat-box">
              <span className="tsw-stat-label">Navigation Modes & Guided Tours</span>
              <strong className="tsw-stat-val">6 Modes · 9 Tours</strong>
              <span className="tsw-stat-sub">
                Engineering, Street View, Walk, Fly, Robot POV & Tours
              </span>
            </div>
          </div>

          <div className="tsw-btn-row">
            <button
              type="button"
              className="tsw-btn-primary"
              onClick={() => onExploreIn3D('walk_street_view')}
            >
              Launch Street View (L00)
            </button>
            <button
              type="button"
              className="tsw-btn-secondary"
              onClick={() => onExploreIn3D('open_plan_interior')}
            >
              Walk Open-Plan Z01–Z02 Crossing
            </button>
            <button
              type="button"
              className="tsw-btn-secondary"
              onClick={() => onExploreIn3D('walk_minimap')}
            >
              Show Multi-Floor Route & Minimap
            </button>
            <button
              type="button"
              className="tsw-btn-secondary"
              onClick={() => onExploreIn3D('walk_fly_mode')}
            >
              Enter Free-Flight Fly Mode
            </button>
          </div>
        </section>

        {/* TECHNICAL ARCHITECTURE */}
        <section id="tsw-tech" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">SOFTWARE & WEBGL ENGINE</div>
              <h2 className="tsw-section-title">Technical Architecture</h2>
              <p className="tsw-section-desc">
                Built to sustain smooth frame rates across {fmtInt(specs.automation.totalRacks)} racks,{' '}
                {fmtInt(specs.automation.totalRobots)} AMRs, structural framing, and multi-zone overlays
                inside standard desktop browsers.
              </p>
            </div>
          </div>

          <div className="tsw-three-col">
            <article className="tsw-card">
              <h3>Rendering & Instancing Pipeline</h3>
              <p className="tsw-card-text">
                React 18 + TypeScript + Three.js / React Three Fiber sharing unit primitive geometries,
                GPU InstancedMesh batching, procedural fiducial barcode canvas textures, 3-tier LOD
                culling, and 5-section spatial visibility windows.
              </p>
            </article>
            <article className="tsw-card">
              <h3>Parametric Domain Engine</h3>
              <p className="tsw-card-text">
                Pure TypeScript deterministic builders compute structure, 3-floor navigation fields,
                facility deployment, Z01/Z03/Z04/VMT subsystems, and TRIDENT Walk topology with optional
                Web Worker background calculation.
              </p>
            </article>
            <article className="tsw-card">
              <h3>Engineering Verification Suite</h3>
              <p className="tsw-card-text">
                Automated Vitest suite verifies structural coordinates, conservation of gross/usable
                zoning area, equipment-to-slab compatibility, open-plan barrier removal, and multi-floor
                Walk shortest-path routing.
              </p>
            </article>
          </div>
        </section>

        {/* DEVELOPMENT TIMELINE & ROADMAP */}
        <section id="tsw-timeline" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">DELIVERED ENGINEERING STAGES</div>
              <h2 className="tsw-section-title">Project Development Timeline</h2>
            </div>
          </div>

          <div className="tsw-timeline">
            {TRIDENT_DEVELOPMENT_TIMELINE.map((m) => (
              <article key={m.stage} className="tsw-timeline-item">
                <div className="tsw-timeline-meta">
                  <span className="tsw-pill tsw-pill-cyan">{m.stage}</span>
                  <span className="tsw-timeline-phase">{m.phase}</span>
                  <span className="tsw-timeline-status">{m.status}</span>
                </div>
                <h3>{m.title}</h3>
                <p>{m.summary}</p>
                <code className="tsw-timeline-doc">{m.docFile}</code>
              </article>
            ))}
          </div>
        </section>

        <section id="tsw-roadmap" className="tsw-section">
          <div className="tsw-section-head">
            <div>
              <div className="tsw-eyebrow">NEXT ENGINEERING HORIZONS</div>
              <h2 className="tsw-section-title">Development Roadmap (Phases 03–05)</h2>
              <p className="tsw-section-desc">
                Tracked directly from <code>docs/audit/TRIDENT_REMAINING_DEVELOPMENT.md</code> to bridge
                from modeled conceptual digital twin to simulation-validated operations and PE stamp.
              </p>
            </div>
          </div>

          <div className="tsw-three-col">
            {TRIDENT_ROADMAP_PHASES.map((phase) => (
              <article key={phase.stage} className="tsw-card tsw-card-roadmap">
                <div className="tsw-card-top">
                  <span className="tsw-pill tsw-pill-steel">{phase.stage}</span>
                  <span className="tsw-card-tag">{phase.phase}</span>
                </div>
                <h3>{phase.title}</h3>
                <p className="tsw-card-text">{phase.summary}</p>
                <code className="tsw-timeline-doc">{phase.docFile}</code>
              </article>
            ))}
          </div>
        </section>

        <footer className="tsw-footer">
          <div>
            <strong>Blue Ship Sync LLC · Project TRIDENT</strong>
            <p>
              Conceptual Digital Twin for Multi-Level Logistics Architecture. Geometric & layout metrics
              reflect active model parameters; not for construction or PE certification without
              licensed review.
            </p>
          </div>
          <div className="tsw-topbar-actions">
            <button type="button" className="tsw-btn-secondary" onClick={onOpenPresentation}>
              Launch Presentation Mode
            </button>
            <button type="button" className="tsw-btn-primary" onClick={onClose}>
              Return to 3D Workspace
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
