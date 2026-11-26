import type { FloorLevelId } from '../types/viewport';
import type {
  FacilityZoneDefinition,
  FacilityZoneType,
  FacilityZoneTypeMetadata,
  FloorZoningPlan,
  MasterFacilityZoningConfig,
  ZoneRectPlanFt,
} from './facilityZoningTypes';

export const FACILITY_ZONE_TYPE_META: Readonly<Record<FacilityZoneType, FacilityZoneTypeMetadata>> =
  {
    automated_rack_storage: {
      id: 'automated_rack_storage',
      label: 'Automated Rack Storage',
      shortCode: 'ARS',
      category: 'automation_storage',
      fillColor: '#bbf7d0',
      strokeColor: '#15803d',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: true,
      description: 'High-density AMR rack storage cells with single-lane travel aisles & turning buffers.',
    },
    induction_stations: {
      id: 'induction_stations',
      label: 'Induction Stations',
      shortCode: 'IND',
      category: 'automation_stations',
      fillColor: '#fed7aa',
      strokeColor: '#c2410c',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Inbound replenishment workstations, decant conveyors & AMR presentation loops.',
    },
    outbound_picking_stations: {
      id: 'outbound_picking_stations',
      label: 'Outbound Picking Stations',
      shortCode: 'PCK',
      category: 'automation_stations',
      fillColor: '#bae6fd',
      strokeColor: '#0369a1',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Goods-to-person pallet, case & each-pick fulfillment workstations.',
    },
    packing_consolidation: {
      id: 'packing_consolidation',
      label: 'Packing & Consolidation',
      shortCode: 'PAK',
      category: 'automation_stations',
      fillColor: '#a5f3fc',
      strokeColor: '#0e7490',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Put-wall consolidation, cartonization, stretch wrapping & label manifest zone.',
    },
    internal_robot_highways: {
      id: 'internal_robot_highways',
      label: 'Internal Robot Highways',
      shortCode: 'IHW',
      category: 'robot_circulation',
      fillColor: '#93c5fd',
      strokeColor: '#1d4ed8',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'High-speed interior cross-aisle AMR arterial corridors bisecting storage quadrants.',
    },
    external_robot_highways: {
      id: 'external_robot_highways',
      label: 'External Robot Highways',
      shortCode: 'EHW',
      category: 'robot_circulation',
      fillColor: '#bfdbfe',
      strokeColor: '#2563eb',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Perimeter loop AMR highways linking storage blocks to induction, picking, VRC & charging.',
    },
    inbound_staging: {
      id: 'inbound_staging',
      label: 'Inbound Staging',
      shortCode: 'IST',
      category: 'staging_and_bulk',
      fillColor: '#fde68a',
      strokeColor: '#b45309',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Received unit-load queue, QA hold & buffer ahead of induction stations.',
    },
    outbound_staging: {
      id: 'outbound_staging',
      label: 'Outbound Staging',
      shortCode: 'OST',
      category: 'staging_and_bulk',
      fillColor: '#c7d2fe',
      strokeColor: '#4338ca',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Route-sequenced pallet/container marshaling lanes feeding outbound dispatch.',
    },
    bulk_reserve_storage: {
      id: 'bulk_reserve_storage',
      label: 'Bulk & Reserve Storage',
      shortCode: 'BLK',
      category: 'staging_and_bulk',
      fillColor: '#d9f99d',
      strokeColor: '#4d7c0f',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Non-pod bulk pallet / overstock reserve staging with high-bay clearance.',
    },
    vertical_transportation: {
      id: 'vertical_transportation',
      label: 'Vertical Transportation',
      shortCode: 'VRC',
      category: 'support_and_vrc',
      fillColor: '#ddd6fe',
      strokeColor: '#6d28d9',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: '20×20 ft vertical lift/VRC shafts and cardinal AMR handover transfer aprons.',
    },
    charging_infrastructure: {
      id: 'charging_infrastructure',
      label: 'Charging Infrastructure',
      shortCode: 'CHG',
      category: 'support_and_vrc',
      fillColor: '#fef08a',
      strokeColor: '#a16207',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Off-highway AMR opportunity & fast-charging banks + DC power switchgear.',
    },
    maintenance_recovery: {
      id: 'maintenance_recovery',
      label: 'Maintenance & Recovery',
      shortCode: 'MNT',
      category: 'support_and_vrc',
      fillColor: '#cbd5e1',
      strokeColor: '#334155',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'AMR service bays, fault quarantine recovery, diagnostic consoles & offline parking.',
    },
    inventory_exception: {
      id: 'inventory_exception',
      label: 'Inventory Exception Handling',
      shortCode: 'EXC',
      category: 'support_and_vrc',
      fillColor: '#fbcfe8',
      strokeColor: '#be185d',
      groundFloorOnly: false,
      isRobotZone: true,
      isPedestrianOrVehicleZone: false,
      allowsAutomatedRacks: false,
      description: 'Damaged carton rework, weight/dimension exception spur & inventory audit station.',
    },
    office_employee_facilities: {
      id: 'office_employee_facilities',
      label: 'Office & Employee Facilities',
      shortCode: 'OFC',
      category: 'non_automation',
      fillColor: '#e2e8f0',
      strokeColor: '#475569',
      groundFloorOnly: false,
      isRobotZone: false,
      isPedestrianOrVehicleZone: true,
      allowsAutomatedRacks: false,
      description: 'Operations control room, breakrooms, lockers & restrooms (no robot travel).',
    },
    pedestrian_circulation: {
      id: 'pedestrian_circulation',
      label: 'Pedestrian Circulation',
      shortCode: 'PED',
      category: 'non_automation',
      fillColor: '#fecdd3',
      strokeColor: '#be123c',
      groundFloorOnly: false,
      isRobotZone: false,
      isPedestrianOrVehicleZone: true,
      allowsAutomatedRacks: false,
      description: 'Bollard-protected human walkways & life-safety egress strictly isolated from AMRs.',
    },
    building_services: {
      id: 'building_services',
      label: 'Building Services',
      shortCode: 'SRV',
      category: 'non_automation',
      fillColor: '#e5e7eb',
      strokeColor: '#374151',
      groundFloorOnly: false,
      isRobotZone: false,
      isPedestrianOrVehicleZone: true,
      allowsAutomatedRacks: false,
      description: 'Main electrical rooms, MDF/IDF telecom, fire pump / sprinkler risers & HVAC.',
    },
    inbound_dock_doors: {
      id: 'inbound_dock_doors',
      label: 'Inbound Dock Doors',
      shortCode: 'IDK',
      category: 'ground_dock_truck',
      fillColor: '#fdba74',
      strokeColor: '#9a3412',
      groundFloorOnly: true,
      isRobotZone: false,
      isPedestrianOrVehicleZone: true,
      allowsAutomatedRacks: false,
      description: 'L00 North perimeter dock levelers, trailer restraints & receiving doors.',
    },
    outbound_dock_doors: {
      id: 'outbound_dock_doors',
      label: 'Outbound Dock Doors',
      shortCode: 'ODK',
      category: 'ground_dock_truck',
      fillColor: '#fca5a5',
      strokeColor: '#991b1b',
      groundFloorOnly: true,
      isRobotZone: false,
      isPedestrianOrVehicleZone: true,
      allowsAutomatedRacks: false,
      description: 'L00 South perimeter shipping dock doors, seals & dock locks.',
    },
    truck_loading_unloading: {
      id: 'truck_loading_unloading',
      label: 'Truck Loading & Unloading Areas',
      shortCode: 'TRK',
      category: 'ground_dock_truck',
      fillColor: '#fed7d7',
      strokeColor: '#b91c1c',
      groundFloorOnly: true,
      isRobotZone: false,
      isPedestrianOrVehicleZone: true,
      allowsAutomatedRacks: false,
      description: 'L00 forklift / pallet-jack trailer loading apron isolated from AMR highway traffic.',
    },
  };

export const ALL_FACILITY_ZONE_TYPES: readonly FacilityZoneType[] = Object.keys(
  FACILITY_ZONE_TYPE_META,
) as FacilityZoneType[];

export function getAllowedZoneTypesForFloor(floorId: FloorLevelId): readonly FacilityZoneType[] {
  return ALL_FACILITY_ZONE_TYPES.filter(
    (zType) => floorId === 'L00' || !FACILITY_ZONE_TYPE_META[zType].groundFloorOnly,
  );
}

/** Computes all structural bay IDs (M01..M50) intersected by a 0..1000 × 0..500 ft plan rect. */
export function deriveBayIdsForRect(rect: ZoneRectPlanFt): string[] {
  const minCol = Math.max(0, Math.min(9, Math.floor(rect.minX / 100)));
  const maxCol = Math.max(0, Math.min(9, Math.floor((rect.maxX - 0.01) / 100)));
  const minRow = Math.max(0, Math.min(4, Math.floor(rect.minY / 100)));
  const maxRow = Math.max(0, Math.min(4, Math.floor((rect.maxY - 0.01) / 100)));

  const ids: string[] = [];
  for (let r = minRow; r <= maxRow; r += 1) {
    for (let c = minCol; c <= maxCol; c += 1) {
      const bayNum = r * 10 + c + 1;
      ids.push(`M${String(bayNum).padStart(2, '0')}`);
    }
  }
  return ids;
}

function makeZone(
  floorId: FloorLevelId,
  idSuffix: string,
  name: string,
  zoneType: FacilityZoneType,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): FacilityZoneDefinition {
  const rect: ZoneRectPlanFt = { minX, maxX, minY, maxY };
  return {
    id: `${floorId}-Z-${idSuffix}`,
    floorId,
    name,
    zoneType,
    rect,
    bayIds: deriveBayIdsForRect(rect),
  };
}

/** Shared Core Band (Y = 100..400, 300,000 sq ft) with continuous AMR highways, VRC shafts, ped spine & storage. */
function buildCoreBandZones(floorId: FloorLevelId): FacilityZoneDefinition[] {
  const rackTag = floorId === 'L00' ? 'MPU' : floorId === 'L01' ? 'MCU' : 'MSU';
  return [
    makeZone(floorId, 'PED-WEST', 'West Protected Pedestrian Spine', 'pedestrian_circulation', 0, 100, 20, 400),
    makeZone(floorId, 'BLK-WEST', 'Bulk & Reserve Storage', 'bulk_reserve_storage', 20, 100, 100, 300),
    makeZone(floorId, 'MNT-SW', 'Maintenance & Recovery Zone', 'maintenance_recovery', 20, 300, 100, 400),

    makeZone(floorId, 'EHW-N', 'North External Robot Highway', 'external_robot_highways', 100, 100, 980, 115),
    makeZone(floorId, 'EHW-S', 'South External Robot Highway', 'external_robot_highways', 100, 385, 980, 400),
    makeZone(floorId, 'EHW-E', 'East External Robot Highway', 'external_robot_highways', 980, 100, 1000, 400),

    makeZone(floorId, 'IHW-MID', 'Central E-W Internal Robot Highway', 'internal_robot_highways', 100, 240, 980, 260),
    makeZone(floorId, 'IHW-NS-N', 'North Central N-S Robot Highway', 'internal_robot_highways', 490, 115, 510, 240),
    makeZone(floorId, 'IHW-NS-S', 'South Central N-S Robot Highway', 'internal_robot_highways', 490, 260, 510, 385),

    makeZone(floorId, 'VRC-M13', 'VRC Shaft M13 Transfer Zone', 'vertical_transportation', 220, 115, 280, 240),
    makeZone(floorId, 'VRC-M18', 'VRC Shaft M18 Transfer Zone', 'vertical_transportation', 720, 115, 780, 240),
    makeZone(floorId, 'VRC-M33', 'VRC Shaft M33 Transfer Zone', 'vertical_transportation', 220, 260, 280, 385),
    makeZone(floorId, 'VRC-M38', 'VRC Shaft M38 Transfer Zone', 'vertical_transportation', 720, 260, 780, 385),

    makeZone(floorId, `ARS-${rackTag}-NW1`, `${rackTag} Storage NW-West`, 'automated_rack_storage', 100, 115, 220, 240),
    makeZone(floorId, `ARS-${rackTag}-NW2`, `${rackTag} Storage NW-Inner`, 'automated_rack_storage', 280, 115, 490, 240),
    makeZone(floorId, `ARS-${rackTag}-NE1`, `${rackTag} Storage NE-Inner`, 'automated_rack_storage', 510, 115, 720, 240),
    makeZone(floorId, `ARS-${rackTag}-NE2`, `${rackTag} Storage NE-East`, 'automated_rack_storage', 780, 115, 980, 240),
    makeZone(floorId, `ARS-${rackTag}-SW1`, `${rackTag} Storage SW-West`, 'automated_rack_storage', 100, 260, 220, 385),
    makeZone(floorId, `ARS-${rackTag}-SW2`, `${rackTag} Storage SW-Inner`, 'automated_rack_storage', 280, 260, 490, 385),
    makeZone(floorId, `ARS-${rackTag}-SE1`, `${rackTag} Storage SE-Inner`, 'automated_rack_storage', 510, 260, 720, 385),
    makeZone(floorId, `ARS-${rackTag}-SE2`, `${rackTag} Storage SE-East`, 'automated_rack_storage', 780, 260, 980, 385),
  ];
}

function buildL00FloorPlan(): FloorZoningPlan {
  return {
    floorId: 'L00',
    zones: [
      // North Perimeter (Y = 0..100, 100,000 sq ft)
      makeZone('L00', 'SRV-NW', 'Building Services & MEP Room', 'building_services', 0, 0, 100, 45),
      makeZone('L00', 'OFC-NW', 'Ground Office & Employee Locker Room', 'office_employee_facilities', 0, 45, 100, 100),
      makeZone('L00', 'IDK-N', 'Inbound Receiving Dock Doors', 'inbound_dock_doors', 100, 0, 900, 20),
      makeZone('L00', 'TRK-N', 'Inbound Truck Unloading Apron', 'truck_loading_unloading', 100, 20, 900, 45),
      makeZone('L00', 'IST-N', 'Pallet Inbound Staging', 'inbound_staging', 100, 45, 300, 100),
      makeZone('L00', 'IND-N', 'L00 Pallet Induction Stations', 'induction_stations', 300, 45, 700, 100),
      makeZone('L00', 'EXC-N', 'Inbound Inventory Exception Handling', 'inventory_exception', 700, 45, 900, 100),
      makeZone('L00', 'CHG-NE', 'NE Heavy AMR Charging Bank', 'charging_infrastructure', 900, 0, 1000, 100),

      // Central Core (Y = 100..400, 300,000 sq ft)
      ...buildCoreBandZones('L00'),

      // South Perimeter (Y = 400..500, 100,000 sq ft)
      makeZone('L00', 'CHG-SW', 'SW Heavy AMR Charging Bank', 'charging_infrastructure', 0, 400, 100, 475),
      makeZone('L00', 'PED-SW', 'SW Protected Pedestrian Egress', 'pedestrian_circulation', 0, 475, 100, 500),
      makeZone('L00', 'PCK-S', 'L00 Full-Pallet Outbound Stations', 'outbound_picking_stations', 100, 400, 500, 455),
      makeZone('L00', 'PAK-S', 'Pallet Stretch-Wrap & Consolidation', 'packing_consolidation', 500, 400, 700, 455),
      makeZone('L00', 'OST-S', 'Outbound Carrier Staging Lanes', 'outbound_staging', 700, 400, 900, 455),
      makeZone('L00', 'TRK-S', 'Outbound Truck Loading Apron', 'truck_loading_unloading', 100, 455, 900, 480),
      makeZone('L00', 'ODK-S', 'Outbound Shipping Dock Doors', 'outbound_dock_doors', 100, 480, 900, 500),
      makeZone('L00', 'MNT-SE', 'SE Maint & Offline Robot Parking', 'maintenance_recovery', 900, 400, 1000, 500),
    ],
  };
}

function buildL01FloorPlan(): FloorZoningPlan {
  return {
    floorId: 'L01',
    zones: [
      // North Band (Y = 0..100)
      makeZone('L01', 'SRV-NW', 'L01 Electrical / AHU Services', 'building_services', 0, 0, 100, 45),
      makeZone('L01', 'OFC-NW', 'L01 Supervisor Desk & Welfare', 'office_employee_facilities', 0, 45, 100, 100),
      makeZone('L01', 'PED-N', 'L01 North Pedestrian Catwalk', 'pedestrian_circulation', 100, 0, 900, 20),
      makeZone('L01', 'IST-N', 'Case Replenishment Staging', 'inbound_staging', 100, 20, 250, 100),
      makeZone('L01', 'IND-N', 'L01 Case Induction Stations', 'induction_stations', 250, 20, 750, 100),
      makeZone('L01', 'EXC-N', 'Case Inventory Exception Bay', 'inventory_exception', 750, 20, 900, 100),
      makeZone('L01', 'CHG-NE', 'L01 NE RTR Charging Bank', 'charging_infrastructure', 900, 0, 1000, 100),

      // Core Band (Y = 100..400)
      ...buildCoreBandZones('L01'),

      // South Band (Y = 400..500)
      makeZone('L01', 'CHG-SW', 'L01 SW RTR Charging Bank', 'charging_infrastructure', 0, 400, 100, 480),
      makeZone('L01', 'PED-SW', 'L01 SW Pedestrian Egress', 'pedestrian_circulation', 0, 480, 100, 500),
      makeZone('L01', 'PCK-S', 'L01 Case Picking Stations', 'outbound_picking_stations', 100, 400, 500, 480),
      makeZone('L01', 'PAK-S', 'Mixed-Pallet Build & Wrap', 'packing_consolidation', 500, 400, 700, 480),
      makeZone('L01', 'OST-S', 'Case Outbound Conveyor Buffer', 'outbound_staging', 700, 400, 900, 480),
      makeZone('L01', 'PED-S', 'L01 South Pedestrian Egress', 'pedestrian_circulation', 100, 480, 900, 500),
      makeZone('L01', 'MNT-SE', 'L01 SE Maint & Offline Parking', 'maintenance_recovery', 900, 400, 1000, 500),
    ],
  };
}

function buildL02FloorPlan(): FloorZoningPlan {
  return {
    floorId: 'L02',
    zones: [
      // North Band (Y = 0..100)
      makeZone('L02', 'SRV-NW', 'L02 Building Services & IDF', 'building_services', 0, 0, 100, 45),
      makeZone('L02', 'OFC-NW', 'L02 QA Office & Break Area', 'office_employee_facilities', 0, 45, 100, 100),
      makeZone('L02', 'PED-N', 'L02 North Pedestrian Catwalk', 'pedestrian_circulation', 100, 0, 900, 20),
      makeZone('L02', 'IST-N', 'Each Decant Tote Staging', 'inbound_staging', 100, 20, 250, 100),
      makeZone('L02', 'IND-N', 'L02 Each-Item Induction Stations', 'induction_stations', 250, 20, 750, 100),
      makeZone('L02', 'EXC-N', 'Item Exception & Recount Station', 'inventory_exception', 750, 20, 900, 100),
      makeZone('L02', 'CHG-NE', 'L02 NE RTR Charging Bank', 'charging_infrastructure', 900, 0, 1000, 100),

      // Core Band (Y = 100..400)
      ...buildCoreBandZones('L02'),

      // South Band (Y = 400..500)
      makeZone('L02', 'CHG-SW', 'L02 SW RTR Charging Bank', 'charging_infrastructure', 0, 400, 100, 480),
      makeZone('L02', 'PED-SW', 'L02 SW Pedestrian Egress', 'pedestrian_circulation', 0, 480, 100, 500),
      makeZone('L02', 'PCK-S', 'L02 Each Picking & Put-Wall Stations', 'outbound_picking_stations', 100, 400, 450, 480),
      makeZone('L02', 'PAK-S', 'Auto-Bagging & Parcel Packout', 'packing_consolidation', 450, 400, 750, 480),
      makeZone('L02', 'OST-S', 'Parcel Outbound Sorter Staging', 'outbound_staging', 750, 400, 900, 480),
      makeZone('L02', 'PED-S', 'L02 South Pedestrian Egress', 'pedestrian_circulation', 100, 480, 900, 500),
      makeZone('L02', 'MNT-SE', 'L02 SE Maint & Offline Parking', 'maintenance_recovery', 900, 400, 1000, 500),
    ],
  };
}

export function createDefaultMasterZoningConfig(): MasterFacilityZoningConfig {
  return {
    version: 'stage-05.0-v1',
    name: 'TRIDENT Master 3-Level Operations Zoning',
    floors: {
      L00: buildL00FloorPlan(),
      L01: buildL01FloorPlan(),
      L02: buildL02FloorPlan(),
    },
  };
}
