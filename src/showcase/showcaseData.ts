import type { FacilityDeploymentData } from '../equipment/facilityDeploymentTypes';
import type { MasterFacilityData } from '../facility/masterFacilityTypes';
import type { InboundOperationsData } from '../inbound/inboundOperationsTypes';
import type { AutomationFieldData } from '../model/automationField';
import type { StructuralFrameworkData } from '../model/structuralFramework';
import type { StructuralModelData } from '../model/structuralModel';
import type { OutboundOperationsData } from '../outbound/outboundOperationsTypes';
import type { ReserveStorageModel } from '../reserve/reserveStorageTypes';
import type { FloorLevelId } from '../types/viewport';
import type { VerticalTransportModel } from '../vertical/verticalTransportTypes';
import type {
  WalkNavigationGraph,
  WalkSpatialCollisionGrid,
} from '../walk/tridentWalkTypes';
import type { MasterZoningAnalysis } from '../zoning/facilityZoningTypes';
import type {
  ShowcaseFloorSpecRow,
  ShowcaseGalleryMetadata,
  ShowcaseLiveSpecs,
  ShowcasePresentationSlide,
  ShowcaseTimelineMilestone,
} from './showcaseTypes';

export interface ShowcaseSpecInputs {
  readonly model: StructuralModelData;
  readonly framework: StructuralFrameworkData;
  readonly masterFacility: MasterFacilityData;
  readonly floorFields: readonly AutomationFieldData[];
  readonly facilityDeployment: FacilityDeploymentData;
  readonly zoningAnalysis: MasterZoningAnalysis;
  readonly inboundOperations: InboundOperationsData;
  readonly reserveStorage: ReserveStorageModel;
  readonly outboundOperations: OutboundOperationsData;
  readonly verticalTransport: VerticalTransportModel;
  readonly walkGraph: WalkNavigationGraph;
  readonly walkCollisionGrid: WalkSpatialCollisionGrid;
}

const FLOOR_META: ReadonlyArray<{
  id: FloorLevelId;
  label: string;
  handlingUnit: string;
}> = [
  { id: 'L00', label: 'L00 · Ground Fulfillment', handlingUnit: 'MPU (Pallets)' },
  { id: 'L01', label: 'L01 · Elevated Mid Level', handlingUnit: 'MCU (Cases / Totes)' },
  { id: 'L02', label: 'L02 · Upper Level', handlingUnit: 'MSU (Individual Units)' },
];

/**
 * Derives the live Showcase specification snapshot directly from active TRIDENT
 * engineering models with zero hardcoded facility geometry or capacity claims.
 */
export function buildShowcaseLiveSpecs(inputs: ShowcaseSpecInputs): ShowcaseLiveSpecs {
  const {
    model,
    framework,
    masterFacility,
    floorFields,
    facilityDeployment,
    zoningAnalysis,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
    walkGraph,
    walkCollisionGrid,
  } = inputs;

  const depSum = facilityDeployment.summary;
  const bayW = Math.round(model.config.building.lengthFt / Math.max(1, model.baysX));
  const bayD = Math.round(model.config.building.widthFt / Math.max(1, model.baysY));

  const floorRows: ShowcaseFloorSpecRow[] = FLOOR_META.map((fm) => {
    const depFloor = facilityDeployment.floors[fm.id];
    const field = floorFields.find((f) => f.floorId === fm.id);
    const elevFt =
      fm.id === 'L01'
        ? framework.firstFloorFflFt
        : fm.id === 'L02'
          ? framework.secondFloorFflFt
          : model.elevations.datumFt;

    return {
      floorId: fm.id,
      label: fm.label,
      handlingUnit: fm.handlingUnit,
      elevationFt: elevFt,
      grossAreaSqFt: depFloor.areaBreakdown.grossFloorSqFt,
      racks: depFloor.placedRackCount,
      robots: depFloor.placedRobotCount,
      inductionStations: depFloor.inductionCount,
      outboundStations: depFloor.outboundCount,
      chargers: depFloor.chargerCount,
      maintenanceBays: depFloor.maintenanceBayCount,
      navigationNodes: field?.nodes.length ?? 0,
    };
  });

  const totalNavigationNodes = floorFields.reduce((sum, f) => sum + f.nodes.length, 0);

  return {
    generatedFromLiveModel: true,
    isValidatedOperatingCapacity: false,
    facility: {
      facilityId: masterFacility.facilityId,
      buildingId: masterFacility.buildingId,
      totalLengthFt: masterFacility.coordinateSystem.totalLengthFt,
      totalWidthFt: masterFacility.coordinateSystem.totalWidthFt,
      maxRoofElevationFt: masterFacility.coordinateSystem.maxRoofElevationFt,
      totalFootprintSqFt: masterFacility.totals.footprintSqFt,
      totalGrossAreaSqFt: masterFacility.totals.grossAreaSqFt,
      totalUsableAreaSqFt: masterFacility.totals.usableAreaSqFt,
      totalAllocatedAreaSqFt: masterFacility.totals.allocatedAreaSqFt,
      zoneCount: masterFacility.zones.length,
      retainedEnclosureCount: masterFacility.retainedEnclosures.length,
      interfaceCount: masterFacility.interfaces.length,
      openPlanDefault: masterFacility.interfaces.every((i) => i.openPlanByDefault),
    },
    zones: masterFacility.zones.map((z) => ({
      zoneId: z.zoneId,
      uniqueId: z.uniqueId,
      name: z.name,
      lengthXFt: z.lengthXFt,
      widthZFt: z.widthZFt,
      clearHeightFt: z.clearHeightFt,
      footprintSqFt: z.areaMetrics.footprintSqFt,
      grossAreaSqFt: z.areaMetrics.grossAreaSqFt,
      usableAreaSqFt: z.areaMetrics.usableAreaSqFt,
      allocatedAreaSqFt: z.areaMetrics.allocatedAreaSqFt,
      levelCount: z.areaMetrics.levelCount,
    })),
    structure: {
      coreLengthFt: model.config.building.lengthFt,
      coreWidthFt: model.config.building.widthFt,
      baySizeFt: `${bayW} × ${bayD} ft`,
      baysPerFloor: model.baysX * model.baysY,
      columnsCount: model.columns.length,
      framingMembersCount: framework.members.length,
      slabShaftsCount: framework.shafts.length,
      coreFloorCount: model.config.building.plannedFloors,
      zoningCoreGrossSqFt: zoningAnalysis.totalGrossAreaSqFt,
    },
    floors: floorRows,
    automation: {
      totalRacks: depSum.racksByType.total,
      racksMpu: depSum.racksByType.mpu,
      racksMcu: depSum.racksByType.mcu,
      racksMsu: depSum.racksByType.msu,
      totalRobots: depSum.robotsByType.total,
      robotsHeavyPallet: depSum.robotsByType.heavy_pallet_amr,
      robotsMobileRack: depSum.robotsByType.mobile_rack_amr,
      totalInductionStations: depSum.totalInductionStations,
      totalOutboundStations: depSum.totalOutboundStations,
      totalChargers: depSum.totalChargers,
      totalMaintenanceBays: depSum.totalMaintenanceBays,
      totalNavigationNodes,
      allPilotChecksPassed: depSum.allPilotChecksPassed,
    },
    operations: {
      inboundDockCount: inboundOperations.summary.dockCount,
      inboundPathwayCount: inboundOperations.pathways.length,
      inboundAssetsCount: inboundOperations.summary.totalAssets,
      reserveSystemsCount: reserveStorage.systemBreakdown.length,
      reserveTheoreticalPositions: reserveStorage.summary.theoreticalPositions,
      reserveUsablePositions: reserveStorage.summary.usablePositions,
      reserveOccupiedPositions: reserveStorage.summary.occupiedPositions,
      reserveUsableDensityPer1000SqFt: reserveStorage.summary.usableDensityPer1000SqFt,
      outboundDockCount: outboundOperations.summary.totalDockDoors,
      outboundFtlDocks: outboundOperations.summary.ftlDockCount,
      outboundLtlDocks: outboundOperations.summary.ltlDockCount,
      outboundParcelDocks: outboundOperations.summary.parcelDockCount,
      outboundExceptionHospitals: outboundOperations.summary.exceptionHospitalCount,
      outboundAssetsCount: outboundOperations.summary.totalAssets,
      verticalLiftCount: verticalTransport.summary.verticalLiftCount,
      verticalTransferConveyorCount: verticalTransport.summary.transferConveyorCount,
      verticalFloorOpeningsCount: verticalTransport.summary.totalFloorOpenings,
      walkNodesCount: walkGraph.nodes.length,
      walkPersonnelConnectorsCount: walkGraph.connectors.length,
      walkCollidersCount: walkCollisionGrid.totalColliders,
    },
    disclaimers: {
      overall:
        'Modeled digital-twin specifications reflect conceptual parametric geometry and layouts. Operational throughput, structural load ratings, and final lift/fleet counts require simulation and PE verification.',
      reserve: reserveStorage.summary.disclaimer,
      outbound: outboundOperations.summary.disclaimer,
      vertical: verticalTransport.summary.nonFinalizedDisclaimer,
    },
  };
}

export const SHOWCASE_GALLERY_METADATA: readonly ShowcaseGalleryMetadata[] = [
  {
    id: 'img-facility-iso',
    targetId: 'facility_isometric',
    filename: '01-facility-isometric.png',
    title: 'Complete Facility Isometric Overview',
    subtitle: 'All 5 Primary Zones (Z01–Z05) & 3-Level Core',
    category: 'Overview',
    stageTag: 'Stage 05.2.1 · Open-Plan',
    caption:
      'Unified 1,360 × 860 ft distribution center envelope showing Z01 North Inbound, Z02 Central 3-Level Automation Core, Z03 South Outbound, Z04 West Reserve, and Z05 East Admin inside one open-plan structure.',
    cameraNote: 'Orthographic Isometric · All Levels · Fit Facility',
  },
  {
    id: 'img-master-top',
    targetId: 'master_layout_top',
    filename: '02-master-layout-top.png',
    title: 'Top-Down Master Facility Layout',
    subtitle: 'Unified Plan Coordinate System & Open-Plan Circulation',
    category: 'Overview',
    stageTag: 'Stage 05.0 / 05.2.11.2',
    caption:
      'Plan view detailing non-overlapping spatial allocations across all five wings, open-plan painted boundary markings, crosswalks, dock aprons, and retained Z05 enclosed rooms.',
    cameraNote: 'Top Plan Orthographic · Fit Facility',
  },
  {
    id: 'img-exploded-floors',
    targetId: 'exploded_floors',
    filename: '03-exploded-floor-architecture.png',
    title: 'Exploded Composite Floor Architecture',
    subtitle: 'Structural Assembly Stack & Barcode Surface Layers',
    category: 'Structure',
    stageTag: 'Stage 02.2 / Composite Slab',
    caption:
      'Vertical exploded assembly isolating columns, primary steel girders, secondary infill beams, corrugated metal deck flutes, rebar mesh, concrete topping, and surface fiducial barcodes.',
    cameraNote: 'Exploded Cutaway Assembly View',
  },
  {
    id: 'img-level-l00',
    targetId: 'level_l00',
    filename: '04-level-l00-pallet.png',
    title: 'L00 — Pallet Fulfillment Level (EL +0.0 ft)',
    subtitle: 'MPU Heavy Pallet Automation Core',
    category: 'Levels',
    stageTag: 'Stage 04.6 · Level L00',
    caption:
      'Ground-floor MPU fulfillment grid integrated with north receiving buffers, west reserve cross-aisles, and south FTL pallet dispatch pathways.',
    cameraNote: 'Core L00 Isometric Focus',
  },
  {
    id: 'img-level-l01',
    targetId: 'level_l01',
    filename: '05-level-l01-case.png',
    title: 'L01 — Case Fulfillment Level (EL +27.0 ft)',
    subtitle: 'MCU Elevated Case & Tote Automation',
    category: 'Levels',
    stageTag: 'Stage 04.6 · Level L01',
    caption:
      'Elevated second level hosting high-density MCU racks, mobile AMRs, charging spurs, L01 fall-protection guardrails, and enclosed control tower overlook.',
    cameraNote: 'Core L01 (+27 ft) Isometric Focus',
  },
  {
    id: 'img-level-l02',
    targetId: 'level_l02',
    filename: '06-level-l02-each.png',
    title: 'L02 — Each Fulfillment Level (EL +54.0 ft)',
    subtitle: 'MSU High-Velocity Unit Picking Level',
    category: 'Levels',
    stageTag: 'Stage 04.6 · Level L02',
    caption:
      'Third fulfillment level at +54 ft elevation featuring MSU shelving, pick stations, vertical lift shafts, and perimeter fall-protection guardrails.',
    cameraNote: 'Core L02 (+54 ft) Isometric Focus',
  },
  {
    id: 'img-structural-steel',
    targetId: 'structural_steel',
    filename: '07-structural-steel-framework.png',
    title: 'Structural Steel Grid & Framing',
    subtitle: '66 Columns · 100 × 100 ft Structural Bays',
    category: 'Structure',
    stageTag: 'Stage 01 / 02.1 Framing',
    caption:
      'Continuous steel skeleton across L00–L02 showing primary girders, secondary beams, structural connection nodes, and vertical shaft penetrations.',
    cameraNote: 'Perspective Steel Frame · Translucent Slabs',
  },
  {
    id: 'img-automation-eq',
    targetId: 'automation_equipment',
    filename: '08-automation-equipment-racks.png',
    title: 'Parametric Racks, AMRs & Workstations',
    subtitle: 'Deployed Z02 Automation Cell & Charging Infrastructure',
    category: 'Automation',
    stageTag: 'Stage 03.1 / 04.6',
    caption:
      'Dense GPU-instanced rack arrays paired with under-ride AMRs, ergonomic induction/pick workstations, battery charging stalls, and robot maintenance bays.',
    cameraNote: 'Perspective Close-Up · Bay M12 Focus',
  },
  {
    id: 'img-inbound-z01',
    targetId: 'inbound_zone',
    filename: '09-inbound-operations-z01.png',
    title: 'Z01 North Inbound & Receiving Operations',
    subtitle: 'Dock Doors, DWS Verification & Pathways A/B/C',
    category: 'Operations',
    stageTag: 'Stage 05.2.2 · Zone Z01',
    caption:
      'North receiving docks with trailer aprons, pit levelers, QA/NPI verification benches, open-frame quarantine guarding, depalletizers, and L00/L01/L02 induction risers.',
    cameraNote: 'Z01 North Wing Isometric Focus',
  },
  {
    id: 'img-outbound-z03',
    targetId: 'outbound_zone',
    filename: '10-outbound-operations-z03.png',
    title: 'Z03 South Outbound & Shipping Operations',
    subtitle: 'Streams A (FTL), B (LTL) & C (Parcel) + Exceptions',
    category: 'Operations',
    stageTag: 'Stage 05.2.4 · Zone Z03',
    caption:
      'Dedicated south fulfillment wing with automated pallet wrap, robotic mixed-SKU palletizing, carton erection/sealing, exception hospitals, and carrier staging lanes.',
    cameraNote: 'Z03 South Wing Isometric Focus',
  },
  {
    id: 'img-reserve-z04',
    targetId: 'reserve_storage',
    filename: '11-reserve-storage-z04.png',
    title: 'Z04 West Reserve & Bulk Storage Spine',
    subtitle: 'Selective, Double-Deep, Bulk & Replenishment Buffers',
    category: 'Operations',
    stageTag: 'Stage 05.2.3 · Zone Z04',
    caption:
      'West storage spine combining eight rack and floor-bulk modes with separated forklift, AMR, and pedestrian corridors feeding Z02 L00/L01/L02 replenishment links.',
    cameraNote: 'Z04 West Wing Isometric Focus',
  },
  {
    id: 'img-amr-highways',
    targetId: 'amr_highways',
    filename: '12-amr-highways-navigation.png',
    title: 'Single-Lane AMR Highway & Barcode Grid',
    subtitle: 'Section C Fiducial Floor Topology & Turning Zones',
    category: 'Automation',
    stageTag: 'Stage 02.4 / 04.7',
    caption:
      'Optimized single-lane navigation field highlighting primary/secondary AMR highways, intersection reservation cells, rotational turning clearances, and storage barcode pads.',
    cameraNote: 'Top Plan Orthographic · Section C Closeup',
  },
  {
    id: 'img-equipment-lab',
    targetId: 'equipment_inspection',
    filename: '13-equipment-lab-inspection.png',
    title: 'Parametric Equipment Inspection Lab',
    subtitle: 'Dimension Callouts, Envelopes & Turning Radii',
    category: 'Automation',
    stageTag: 'Stage 03.1 / 04.1–04.5',
    caption:
      'Isolated workbench inspecting parametric rack geometry, loaded pallets, AMR docking tunnels, and dimensional callouts before full-building deployment.',
    cameraNote: 'Equipment Lab Workbench View',
  },
  {
    id: 'img-street-view',
    targetId: 'walk_street_view',
    filename: '14-trident-walk-street-view.png',
    title: 'TRIDENT Walk — Human-Scale Street View',
    subtitle: 'Eye-Level Indoor Exploration Across All 3 Levels',
    category: 'Immersive',
    stageTag: 'Stage 05.2.11 / 05.2.11.1',
    caption:
      'Standing inside Z02 Level L00 at human eye height with directional Street View navigation chevrons, overhead L01 soffit structure, luminaires, racks, and AMRs.',
    cameraNote: 'TRIDENT Walk · Street View · L00 Spine',
  },
  {
    id: 'img-fly-mode',
    targetId: 'walk_fly_mode',
    filename: '15-trident-walk-fly-mode.png',
    title: 'TRIDENT Walk — Free-Flight Inspection Mode',
    subtitle: 'Unrestricted 3D Perspective Over Full Campus Envelope',
    category: 'Immersive',
    stageTag: 'Stage 05.2.11 · Fly Mode',
    caption:
      'Free 3D perspective inspection hovering above the north approach overlooking Z01 receiving docks, roof planes, Z04 reserve spine, Z05 admin tower, and Z02 steel structure.',
    cameraNote: 'TRIDENT Walk · Free-Flight Perspective',
  },
  {
    id: 'img-open-plan',
    targetId: 'open_plan_interior',
    filename: '16-open-plan-facility-interior.png',
    title: 'Open-Plan Interior Sightlines & Markings',
    subtitle: 'Continuous Z01–Z05 Crossing with Safety Guardrails',
    category: 'Immersive',
    stageTag: 'Stage 05.2.11.2 · Open-Plan',
    caption:
      'Human-scale walk perspective at the Z01–Z02 crossing confirming removed solid partitions, zebra crosswalks, yellow safety rails, and unobstructed sightlines beneath L01/L02.',
    cameraNote: 'TRIDENT Walk · Z01–Z02 Open Crossing',
  },
  {
    id: 'img-walk-minimap',
    targetId: 'walk_minimap',
    filename: '17-interactive-minimap-routing.png',
    title: 'Interactive Minimap & Multi-Floor Routing',
    subtitle: 'Personnel-Only Vertical Access & Shortest Path Ribbon',
    category: 'Immersive',
    stageTag: 'Stage 05.2.11 / 05.2.11.2',
    caption:
      'HUD overlay displaying the synced SVG facility minimap (solid compound walls, dashed open-plan zones, retained Z05 enclosures), FOV cone, and L00→L02 Dijkstra route.',
    cameraNote: 'TRIDENT Walk · Minimap & Route HUD',
  },
];

export const TRIDENT_DEVELOPMENT_TIMELINE: readonly ShowcaseTimelineMilestone[] = [
  {
    stage: 'Stage 01–01.4',
    phase: 'Phase 01',
    title: 'Foundation, Column Grid & Automation Field',
    summary:
      'Established 1,000 × 500 ft Z02 structural grid (66 columns, 50 bays @ 100×100 ft) and L00 optical fiducial storage/travel navigation grid.',
    docFile: 'docs/STAGE_01_4_AUTOMATION_FIELD.md',
    status: 'Implemented',
  },
  {
    stage: 'Stage 02.1–02.5',
    phase: 'Phase 01',
    title: '3-Level Composite Steel, Explorer & GPU Pipeline',
    summary:
      'Added L01 (+27 ft) & L02 (+54 ft) slabs/framing systems, Floor & Section Explorer, single-lane nav optimization, and WebGL instancing/LOD.',
    docFile: 'docs/STAGE_02_5_GPU_OPTIMIZATION_REPORT.md',
    status: 'Implemented',
  },
  {
    stage: 'Stage 03.1–04.7',
    phase: 'Phase 02',
    title: 'Parametric Equipment Library, 3-Level Deployment & Audit',
    summary:
      'Engineered racks (MPU/MCU/MSU), AMRs, induction/outbound stations, chargers, turning clearances, and 9 pilot compatibility checks.',
    docFile: 'docs/STAGE_04_7_ENGINEERING_COMPATIBILITY_REMEDIATION.md',
    status: 'Implemented',
  },
  {
    stage: 'Stage 05.0',
    phase: 'Phase 02',
    title: 'Master Facility Zoning & CAD Workspace',
    summary:
      'Built 500,000 sq ft/floor mutually exclusive Z02 zoning editor and streamlined CAD top toolbar, flyouts, and docked Right Inspector.',
    docFile: 'docs/STAGE_05_0_MASTER_FACILITY_ZONING.md',
    status: 'Implemented',
  },
  {
    stage: 'Stage 05.2.1–05.2.5',
    phase: 'Phase 03',
    title: 'Full DC Footprint & Subsystems (Z01–Z05 + VMT)',
    summary:
      'Expanded to 1,360 × 860 ft facility with Z01 Inbound, Z03 Outbound, Z04 Reserve, Z05 Admin/Control Tower, and 3-level Vertical Transport.',
    docFile: 'docs/STAGE_05_2_5_VERTICAL_TRANSPORT.md',
    status: 'Implemented',
  },
  {
    stage: 'Stage 05.2.11–05.2.11.2',
    phase: 'Phase 03',
    title: 'TRIDENT Walk, Multi-Floor Fidelity & Open-Plan DC',
    summary:
      'Delivered Street View/Walk/Fly/Robot POV/Tours, continuous 3-floor overhead rendering, and open-plan Z01–Z05 warehouse architecture.',
    docFile: 'docs/STAGE_05_2_11_TRIDENT_WALK.md',
    status: 'Implemented',
  },
];

export const TRIDENT_ROADMAP_PHASES: readonly ShowcaseTimelineMilestone[] = [
  {
    stage: 'Phase 03 (Next)',
    phase: 'Architecture & Perf',
    title: 'Worker Offload & Bundle Modularization',
    summary:
      'Offload full equipment deployment to the Web Worker, split domain UI modules cleanly, and configure Vite manual chunks + WebGL recovery.',
    docFile: 'docs/audit/TRIDENT_REMAINING_DEVELOPMENT.md',
    status: 'Planned',
  },
  {
    stage: 'Phase 04 (DES)',
    phase: 'Simulation',
    title: 'Multi-Agent Fleet, Battery & Order Wave Engine',
    summary:
      'Connect discrete-event A*/CBS traffic dispatch, charger queue sizing, SKU ABC slotting, and throughput validation to finalize lift/AMR counts.',
    docFile: 'docs/audit/TRIDENT_REMAINING_DEVELOPMENT.md',
    status: 'Planned',
  },
  {
    stage: 'Phase 05 (PE)',
    phase: 'Certification',
    title: 'Structural PE, NFPA 13 ESFR & MEP Sign-Off',
    summary:
      'Export point-load matrices to ETABS/RAM, validate NFPA 13 high-piled sprinkler clearances, and finalize stamped electrical/HVAC engineering.',
    docFile: 'docs/audit/TRIDENT_REMAINING_DEVELOPMENT.md',
    status: 'Planned',
  },
];

export const SHOWCASE_PRESENTATION_SLIDES: readonly ShowcasePresentationSlide[] = [
  {
    id: 'slide-01-hero',
    slideNumber: 1,
    eyebrow: 'BLUE SHIP SYNC LLC · ENTERPRISE DIGITAL TWIN',
    title: 'Project TRIDENT — Automated Distribution Center Architecture',
    subtitle:
      'A unified 3-level robotics fulfillment core wrapped in integrated inbound, reserve storage, outbound shipping, and open-plan logistics wings.',
    targetId: 'facility_isometric',
    targetLabel: 'Open Full Facility in 3D',
    layout: 'hero',
    bullets: [
      'Unified engineering coordinate system anchored at the Z02 Central Core (L00 EL +0.0 ft).',
      '1,360 × 860 ft open-plan compound uniting five operational zones (Z01–Z05) in one continuous scene.',
      'Interactive 3D engineering workspace, equipment inspection lab, TRIDENT Walk, and live audit metrics.',
    ],
    imageIds: ['img-facility-iso'],
  },
  {
    id: 'slide-02-specs',
    slideNumber: 2,
    eyebrow: 'LIVE MODELED SPECIFICATIONS',
    title: 'Real-Time Model Quantities vs. Conceptual Assumptions',
    subtitle:
      'Every count and area below is computed dynamically from the live TRIDENT scene graph—never hardcoded or represented as PE-certified throughput.',
    targetId: 'master_layout_top',
    targetLabel: 'Inspect Master Plan in 3D',
    layout: 'metrics',
    bullets: [
      'Separate accounting of gross, usable, and allocated square footage across every primary zone.',
      'Exact collision-checked rack, AMR, station, dock, and vertical lift inventories.',
      'Explicit flags distinguishing conceptual engineering parameters from simulation-validated capacity.',
    ],
    imageIds: ['img-master-top'],
  },
  {
    id: 'slide-03-levels',
    slideNumber: 3,
    eyebrow: 'MULTI-LEVEL FULFILLMENT ENGINE',
    title: 'Three Synchronized Handling Levels: MPU, MCU & MSU',
    subtitle:
      'Segregating pallet (L00), case (L01 +27 ft), and each-picking (L02 +54 ft) tiers maximizes vertical density over one 500,000 sq ft core footprint.',
    targetId: 'level_l01',
    targetLabel: 'Inspect L01 Case Level in 3D',
    layout: 'gallery',
    bullets: [
      'L00 (EL +0.0 ft): Heavy pallet storage racks paired with high-payload pallet AMRs and FTL induction/dispatch.',
      'L01 (EL +27.0 ft) & L02 (EL +54.0 ft): Case and each fulfillment racks with elevated steel perimeter guardrails.',
      'Connected end-to-end by bidirectional vertical reciprocating lifts, spirals, and continuous conveyors.',
    ],
    imageIds: ['img-level-l00', 'img-level-l01', 'img-level-l02'],
  },
  {
    id: 'slide-04-structure',
    slideNumber: 4,
    eyebrow: 'STRUCTURAL ENGINEERING & OPEN-PLAN DESIGN',
    title: '100 × 100 ft Structural Steel Grid & Composite Decks',
    subtitle:
      'Continuous architectural shell with 66 core steel columns, 3 framing options, open-plan zone crossings, and 4 retained Z05 enclosed suites.',
    targetId: 'structural_steel',
    targetLabel: 'Inspect Structural Frame in 3D',
    layout: 'architecture',
    bullets: [
      'Stage 05.2.11.2 open-plan conversion removes redundant internal walls between Z01–Z05 across L00–L02.',
      'Replaced solid zone dividers with painted safety borders, green pedestrian crosswalks, and yellow guardrails.',
      'Retains the 2-hr fire-rated Z05 MEP room, office/welfare suites, L01 glazed control tower, and compound envelope.',
    ],
    imageIds: ['img-structural-steel', 'img-exploded-floors'],
  },
  {
    id: 'slide-05-automation',
    slideNumber: 5,
    eyebrow: 'PARAMETRIC AUTOMATION & SINGLE-LANE NAV',
    title: 'Dense Rack Arrays, Autonomous Robots & Fiducial Grid',
    subtitle:
      'Single-lane optical highway topology recovers storage slots while preserving rotational clearances and charging infrastructure.',
    targetId: 'automation_equipment',
    targetLabel: 'Inspect Automation Cell in 3D',
    layout: 'gallery',
    bullets: [
      'Dedicated rotational turning zones carved at highway intersections, workstation approaches, and lift handovers.',
      'Parametric Equipment Lab inspects rack bays, AMR docking tunnels, stations, and battery chargers in isolation.',
      '100% pass rate across Stage 04.6 pilot compatibility checks with zero column or shaft clashes.',
    ],
    imageIds: ['img-automation-eq', 'img-amr-highways', 'img-equipment-lab'],
  },
  {
    id: 'slide-06-inbound-reserve',
    slideNumber: 6,
    eyebrow: 'Z01 INBOUND & Z04 RESERVE STORAGE',
    title: 'Receiving Verification Pathways & 8-System Reserve Spine',
    subtitle:
      'Three segregated receiving streams route directly to L00/L01/L02 while high-bay reserve storage buffers bulk replenishment.',
    targetId: 'inbound_zone',
    targetLabel: 'Inspect Z01 Inbound in 3D',
    layout: 'operations',
    bullets: [
      'Z01 Receiving: Configurable docks, trailer aprons, LPN/DWS scan arches, QA/COO/lot inspection, and depalletizers.',
      'Z04 Reserve: Selective, double-deep, bulk, seasonal, oversized, slow-moving, empty pool, and replenishment buffers.',
      'Modeled separation between heavy forklift aisles, AMR transfer lanes, and protected pedestrian walkways.',
    ],
    imageIds: ['img-inbound-z01', 'img-reserve-z04'],
  },
  {
    id: 'slide-07-outbound',
    slideNumber: 7,
    eyebrow: 'Z03 OUTBOUND & VERTICAL MATERIAL FLOW',
    title: 'Full Pallet FTL, Case LTL & Unit Parcel Dispatch Streams',
    subtitle:
      'Synchronized extraction, robotic mixed-SKU palletization, automated packaging, and 5 exception diversion pathways.',
    targetId: 'outbound_zone',
    targetLabel: 'Inspect Z03 Outbound in 3D',
    layout: 'operations',
    bullets: [
      'Stream A (L00 -> FTL), Stream B (L01 -> LTL robotic palletizing), and Stream C (L02 -> Parcel cartonization).',
      'Full lot/origin custody traceability from storage bin through stretch-wrap, weighing, labeling, and dock door.',
      'Seven vertical transport equipment types modeled across L00/L01/L02 with downtime queue stress testing.',
    ],
    imageIds: ['img-outbound-z03'],
    demoKey: 'overview',
  },
  {
    id: 'slide-08-walk',
    slideNumber: 8,
    eyebrow: 'IMMERSIVE DIGITAL TWIN — TRIDENT WALK',
    title: 'Google Street View-Inspired Multi-Floor Facility Walkthrough',
    subtitle:
      'Experience the full 3-story structure at eye level with continuous L00–L02 ceilings, Street View chevrons, Fly inspection, and live minimap routing.',
    targetId: 'open_plan_interior',
    targetLabel: 'Launch Open-Plan Walk in 3D',
    layout: 'walk',
    bullets: [
      'Six unified navigation modes: Engineering View, Street View, Walk, Fly, Robot POV, and 9 Guided Tours.',
      'Personnel-only stairwells & elevators separated cleanly from material-only VRCs and restricted MHE cages.',
      'Spatial-hash collision detection with axis sliding across columns, racks, equipment, and compound walls.',
    ],
    imageIds: ['img-street-view', 'img-open-plan', 'img-walk-minimap'],
    demoKey: 'walk',
  },
  {
    id: 'slide-09-architecture',
    slideNumber: 9,
    eyebrow: 'REAL-TIME WEBGL & SOFTWARE ARCHITECTURE',
    title: 'GPU-First Instancing, Web Worker Offload & Test Rigor',
    subtitle:
      'Single continuous React Three Fiber canvas rendering tens of thousands of structural and automation elements smoothly in-browser.',
    targetId: 'walk_fly_mode',
    targetLabel: 'Open Fly Inspection in 3D',
    layout: 'architecture',
    bullets: [
      'Shared unit geometries, InstancedMesh batching, texture atlasing, and 5-section spatial frustum culling.',
      'Off-thread Web Worker topology rebuild keeps CAD parameter adjustments responsive.',
      'Automated Vitest suite validates geometry bounds, zoning conservation, walk routing, and zero collider leaks.',
    ],
    imageIds: ['img-fly-mode'],
    demoKey: 'overview',
  },
  {
    id: 'slide-10-roadmap',
    slideNumber: 10,
    eyebrow: 'ENGINEERING ROADMAP — STAGES 05 TO 07',
    title: 'Path to Fleet Simulation, Throughput Proof & PE Sign-Off',
    subtitle:
      'From architectural digital twin to discrete-event multi-agent validation and stamped structural/fire-protection engineering.',
    targetId: 'facility_isometric',
    targetLabel: 'Return to Full 3D Facility',
    layout: 'roadmap',
    bullets: [
      'Phase 03: Complete worker deployment offload, manual bundle chunking, and UI domain separation.',
      'Phase 04: Multi-agent DES AMR traffic & battery charging simulation + WMS/WCS order-wave validation.',
      'Phase 05: Structural PE punching-shear/seismic sign-off and NFPA 13 ESFR high-piled sprinkler design.',
    ],
    imageIds: ['img-facility-iso'],
  },
];
