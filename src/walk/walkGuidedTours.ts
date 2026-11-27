import type {
  WalkNavigationGraph,
  WalkSearchItem,
  WalkTourDefinition,
  WalkTourWaypoint,
} from './tridentWalkTypes';

const CUSTOM_TOURS_STORAGE_KEY = 'trident.walk.customTours.v1';

function wp(
  graph: WalkNavigationGraph,
  id: string,
  title: string,
  caption: string,
  nodeId: string,
  dwellSec = 6,
  highlightSearchId: string | null = null,
  pitchRad = -0.04
): WalkTourWaypoint {
  const node = graph.nodeById.get(nodeId);
  return {
    id,
    title,
    caption,
    worldPos: node?.worldPos ?? [0, 5.5, 0],
    floorId: node?.floorId ?? 'L00',
    nodeId: node?.id ?? null,
    yawRad: node?.defaultYawRad ?? 0,
    pitchRad,
    dwellSec,
    highlightSearchId,
  };
}

/**
 * Generates all 9 mandatory operational guided tours anchored to actual modeled
 * TRIDENT coordinates, structural bays, and process zones.
 */
export function buildPredefinedGuidedTours(
  graph: WalkNavigationGraph,
  _searchItems: readonly WalkSearchItem[]
): readonly WalkTourDefinition[] {
  const build = (
    id: WalkTourDefinition['id'],
    title: string,
    description: string,
    recommendedMode: WalkTourDefinition['recommendedMode'],
    waypoints: WalkTourWaypoint[]
  ): WalkTourDefinition => ({
    id,
    title,
    description,
    isCustom: false,
    recommendedMode,
    estimatedDurationSec: waypoints.reduce((s, w) => s + w.dwellSec + 3, 0),
    waypoints,
  });

  return [
    build(
      'executive_overview',
      'Complete Executive Warehouse Tour',
      'Full end-to-end tour across North truck yard, Z01 Inbound, L00/L01/L02 Core, Z04 Reserve, Z03 Outbound & Control Tower.',
      'guided_tour',
      [
        wp(graph, 'ex-1', 'North Receiving Campus Approach', 'Arrival at the 1,360 × 860 ft Project TRIDENT distribution campus north apron.', 'TRD-WLK-EXT-NORTH', 5),
        wp(graph, 'ex-2', 'Z01 Receiving Docks & Verification', '24 inbound dock doors, 40,000 lb hydraulic levelers, LPN/DWS & QA gates.', 'TRD-WLK-Z01-QA', 6),
        wp(graph, 'ex-3', 'Z02 L00 Pallet Fulfillment Core', 'Ground-level heavy-payload AMR single-lane navigation highway & MPU racks.', 'TRD-WLK-Z02-L00-R1-C2', 6),
        wp(graph, 'ex-4', 'Z04 West Reserve Storage', 'Selective, double-deep, seasonal & bulk pallet reserve storage serving L00–L02.', 'TRD-WLK-Z04-CENTER', 6, 'TRD-Z04-BLK-SEL'),
        wp(graph, 'ex-5', 'Z02 L01 Case Fulfillment (+27 ft)', 'Elevated composite floor level for MCU case replenishment and sortation.', 'TRD-WLK-Z02-L01-R1-C2', 6),
        wp(graph, 'ex-6', 'Z02 L02 Each Fulfillment (+54 ft)', 'Top floor goods-to-person MSU picking field at EL +54 ft.', 'TRD-WLK-Z02-L02-R1-C2', 6),
        wp(graph, 'ex-7', 'Z05 Elevated Control Tower View', 'Panorama of central automation operations from the Z05 Control Tower.', 'TRD-WLK-Z05-CTRL-TOWER', 6, 'TRD-Z05-CTRL-TOWER', -0.14),
        wp(graph, 'ex-8', 'Z03 Outbound Streams A/B/C & Docks', 'Three parallel fulfillment streams feeding 24 FTL, LTL, and Parcel shipping docks.', 'TRD-WLK-Z03-DOK-LTL', 6),
      ]
    ),
    build(
      'inbound_receiving',
      'Inbound Receiving Journey',
      'Follow freight from trailer unloading docks through barcode/LPN/DWS/QA inspection and depalletization into induction.',
      'guided_tour',
      [
        wp(graph, 'in-1', 'Trailer Apron & Dock Levelers', 'Unloading incoming trailers at North dock doors TRD-Z01-DOK-01..24.', 'TRD-WLK-Z01-DOK-W', 6),
        wp(graph, 'in-2', 'Depalletization & Staging', 'Full-pallet lanes and twin automated depalletizers.', 'TRD-WLK-Z01-DEPAL', 6),
        wp(graph, 'in-3', 'Barcode, LPN, DWS & QA Audit', 'Automated dimension/weigh/scan plus lot, serial, COO & expiry inspection.', 'TRD-WLK-Z01-QA', 7),
        wp(graph, 'in-4', 'Unit Tote Induction & Core Portal', 'Split pathways routing pallets (L00), cases (L01), and totes (L02).', 'TRD-WLK-Z01-PORTAL', 6),
      ]
    ),
    build(
      'pallet_fulfillment',
      'Pallet Fulfillment Journey (L00)',
      'Inspect heavy pallet induction, single-lane MPU storage aisles, reserve links, and Stream A FTL extraction.',
      'guided_tour',
      [
        wp(graph, 'pf-1', 'L00 Inbound Portal Entry', 'Pallets enter the +0.0 ft MPU ground automation core.', 'TRD-WLK-Z02-L00-R0-C2', 6),
        wp(graph, 'pf-2', 'West Reserve Interface & Rack Field', 'Single-lane highways separating straight travel from 5.6 ft turning zones.', 'TRD-WLK-Z02-L00-R1-C1', 6),
        wp(graph, 'pf-3', 'South Picking & Dispatch Exit', 'L00 full pallets route south into Stream A wrap & SSCC-18 labeling.', 'TRD-WLK-Z03-STR-A', 6, 'TRD-Z03-A04-WRP'),
      ]
    ),
    build(
      'case_fulfillment',
      'Case Fulfillment Journey (L01)',
      'Ride East personnel elevator up to +27 ft to tour L01 case buffers, AMRs, and Stream B discharge lifts.',
      'guided_tour',
      [
        wp(graph, 'cf-1', 'Personnel Elevator Boarding (L00)', 'Personnel-only vertical access (separately routed from freight VRCs).', 'TRD-WLK-ELEV-E-L00', 5),
        wp(graph, 'cf-2', 'L01 Composite Floor Spine (+27 ft)', 'Deep-girder composite deck supporting dynamic case AMR fleets.', 'TRD-WLK-Z02-L01-R1-C2', 6),
        wp(graph, 'cf-3', 'L01 Outbound Case Discharge Approach', 'Cases feed south-side vertical decline conveyors toward Stream B LTL sortation.', 'TRD-WLK-Z02-L01-R2-C2', 6),
      ]
    ),
    build(
      'each_fulfillment',
      'Each Fulfillment Journey (L02)',
      'Tour the top L02 (+54 ft) goods-to-person MSU layer, high-speed tote highways, and Stream C cartonization.',
      'guided_tour',
      [
        wp(graph, 'ef-1', 'Northwest Stair & L02 Spine (+54 ft)', 'Top-level truss deck hosting dense MSU mobile-rack pods.', 'TRD-WLK-Z02-L02-R1-C1', 6),
        wp(graph, 'ef-2', 'Central Each-Picking Highway', 'High-density AMR picking lanes feeding high-rate unit consolidation.', 'TRD-WLK-Z02-L02-R2-C3', 6),
        wp(graph, 'ef-3', 'Automated Parcel Dispatch Below', 'Picked each orders decline via CVC to Stream C automated carton erectors.', 'TRD-WLK-Z03-STR-C', 6, 'TRD-Z03-C04-ERC'),
      ]
    ),
    build(
      'mixed_sku_palletization',
      'Mixed-SKU Palletization Journey',
      'Follow Stream B from L01 case discharge through sliding-shoe sortation, consolidation, robotic palletization & stability check.',
      'guided_tour',
      [
        wp(graph, 'mp-1', 'Case Sortation & Consolidation', 'Sliding-shoe sorter & zero-pressure multi-line LTL accumulation lanes.', 'TRD-WLK-Z03-STR-B', 6, 'TRD-Z03-B04-PLT'),
        wp(graph, 'mp-2', 'LTL Mixed-Pallet Staging & Wrap', 'Pattern-optimized rainbow pallets wrapped, stability-verified & PRO-labeled.', 'TRD-WLK-Z03-STG-LTL', 6, 'TRD-Z03-STG-LTL'),
        wp(graph, 'mp-3', 'LTL Shipping Docks', 'Carrier dispatch lanes feeding LTL trailers along South dock apron.', 'TRD-WLK-Z03-DOK-LTL', 5),
      ]
    ),
    build(
      'packaging_dispatch',
      'Packaging and Dispatch Journey',
      'Experience Stream C automated carton sizing, erection, void-fill, checkweighing, sealing, print-and-apply labeling, and parcel sort.',
      'guided_tour',
      [
        wp(graph, 'pk-1', 'Each Consolidation & Cartonization', 'Put-wall consolidation, volumetric box sizing & automated carton erectors.', 'TRD-WLK-Z03-STR-C', 6, 'TRD-Z03-C03-BOX'),
        wp(graph, 'pk-2', 'Checkweigh, Seal & Bomb-Bay Sort', 'In-motion weight verification, water-activated tape & carrier sortation.', 'TRD-WLK-Z03-STG-PCL', 6, 'TRD-Z03-C09-SRT'),
        wp(graph, 'pk-3', 'Parcel Manifest Staging & Yard', 'National carrier lanes and South trailer yard dispatch.', 'TRD-WLK-Z03-DOK-PCL', 5),
      ]
    ),
    build(
      'amr_transportation',
      'AMR Transportation Journey (Robot POV)',
      'Automated AMR eye-level perspective gliding along Z02 single-lane highways, turning intersections, and Z04 transfer links.',
      'robot_pov',
      [
        wp(graph, 'rb-1', 'North Inbound AMR Highway Entry', 'Traveling at 1.65 ft chassis eye-height along 5.0 ft single-lane spine.', 'TRD-WLK-Z02-L00-R0-C1', 5, null, 0),
        wp(graph, 'rb-2', 'Section C Cross-Highway Intersection', 'Dedicated turning envelope clearance before entering storage clusters.', 'TRD-WLK-Z02-L00-R0-C2', 5, null, 0),
        wp(graph, 'rb-3', 'East Core to Reserve Handover', 'Navigating east-west trunk connecting Z04 reserve buffers to Z02 racks.', 'TRD-WLK-Z02-L00-R1-C0', 5, null, 0),
      ]
    ),
    build(
      'charging_maintenance',
      'Charging and Maintenance Journey',
      'Tour South quadrant fast-charging stations, recovery bays, battery SOC zones, and Central Service Lift.',
      'guided_tour',
      [
        wp(graph, 'cm-1', 'South-West Charging & Recovery Spine', 'Dedicated L00 AMR charging banks isolated outside primary flow highways.', 'TRD-WLK-Z02-L00-R2-C1', 6),
        wp(graph, 'cm-2', 'Core Freight & AMR Recovery Service Lift', '6,000 lb service elevator transferring disabled AMRs across L00–L02.', 'TRD-WLK-Z02-L00-R1-C2', 6, 'TRD-VMT-SRV-01'),
        wp(graph, 'cm-3', 'South-East Diagnostic & PM Bays', 'Service bays and safe pedestrian emergency egress stairwell.', 'TRD-WLK-STAIR-SE-L00', 5),
      ]
    ),
  ];
}

export function loadCustomWalkTours(): WalkTourDefinition[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TOURS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WalkTourDefinition[];
    return Array.isArray(parsed)
      ? parsed.filter((t) => t && typeof t.id === 'string' && Array.isArray(t.waypoints))
      : [];
  } catch {
    return [];
  }
}

export function saveCustomWalkTours(tours: readonly WalkTourDefinition[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_TOURS_STORAGE_KEY, JSON.stringify(tours));
  } catch {
    // Ignore storage quota errors in headless test runners
  }
}
