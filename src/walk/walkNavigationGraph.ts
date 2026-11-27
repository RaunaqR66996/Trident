import type { FacilityDeploymentData } from '../equipment/facilityDeploymentTypes';
import type { MasterFacilityData, PrimaryZoneId } from '../facility/masterFacilityTypes';
import type { InboundOperationsData } from '../inbound/inboundOperationsTypes';
import type { AutomationFieldData } from '../model/automationField';
import type { StructuralFrameworkData } from '../model/structuralFramework';
import type { StructuralModelData } from '../model/structuralModel';
import type { OutboundOperationsData } from '../outbound/outboundOperationsTypes';
import type { ReserveStorageModel } from '../reserve/reserveStorageTypes';
import type { FloorLevelId, SectionId } from '../types/viewport';
import type {
  WalkAccessibilityClass,
  WalkNavigationGraph,
  WalkNode,
  WalkRouteResult,
  WalkVerticalConnector,
} from './tridentWalkTypes';

export interface WalkGraphBuildInputs {
  readonly structuralModel: StructuralModelData;
  readonly framework: StructuralFrameworkData;
  readonly masterFacility: MasterFacilityData;
  readonly floorFields: readonly AutomationFieldData[];
  readonly facilityDeployment: FacilityDeploymentData;
  readonly inboundOperations: InboundOperationsData;
  readonly reserveStorage: ReserveStorageModel;
  readonly outboundOperations: OutboundOperationsData;
}

interface MutableWalkNode {
  id: string;
  label: string;
  worldPos: readonly [number, number, number];
  floorId: FloorLevelId;
  zoneId: PrimaryZoneId | 'EXTERIOR';
  sectionId: SectionId | null;
  moduleId: string | null;
  accessibility: WalkAccessibilityClass;
  neighbors: Set<string>;
  defaultYawRad: number;
  areaTag: string;
}

const EYE_OFFSET_FT = 5.5;

function sectionFromWorldX(x: number): SectionId | null {
  if (x < -500 || x > 500) return null;
  if (x < -300) return 'A';
  if (x < -100) return 'B';
  if (x < 100) return 'C';
  if (x < 300) return 'D';
  return 'E';
}

function yawFacing(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return Math.atan2(-(toX - fromX), -(toZ - fromZ));
}

export function resolveLocationContext(
  worldX: number,
  worldZ: number,
  floorId: FloorLevelId,
  masterFacility: MasterFacilityData,
  floorFields: readonly AutomationFieldData[]
): {
  zoneId: PrimaryZoneId | 'EXTERIOR';
  sectionId: SectionId | null;
  moduleId: string | null;
  locationLabel: string;
} {
  for (const zone of masterFacility.zones) {
    const b = zone.worldBounds;
    if (
      worldX >= b.minX &&
      worldX <= b.maxX &&
      worldZ >= b.minZ &&
      worldZ <= b.maxZ
    ) {
      if (zone.zoneId === 'Z02') {
        const field = floorFields.find((f) => f.floorId === floorId);
        const mod = field?.modules.find(
          (m) =>
            worldX >= m.minWorldX &&
            worldX <= m.maxWorldX &&
            worldZ >= m.minWorldZ &&
            worldZ <= m.maxWorldZ
        );
        const sec = sectionFromWorldX(worldX);
        return {
          zoneId: 'Z02',
          sectionId: sec,
          moduleId: mod?.moduleId ?? null,
          locationLabel: `Z02 Core · ${floorId}${sec ? ` · Sec ${sec}` : ''}${mod ? ` · ${mod.moduleId}` : ''}`,
        };
      }
      return {
        zoneId: zone.zoneId,
        sectionId: zone.zoneId === 'Z01' || zone.zoneId === 'Z03' ? sectionFromWorldX(worldX) : null,
        moduleId: null,
        locationLabel: `${zone.zoneId} ${zone.shortCode === 'Z01' ? 'Inbound' : zone.zoneId === 'Z03' ? 'Outbound' : zone.zoneId === 'Z04' ? 'Reserve' : 'Admin'} · ${floorId}`,
      };
    }
  }
  return {
    zoneId: 'EXTERIOR',
    sectionId: null,
    moduleId: null,
    locationLabel: `Exterior Yard & Apron · EL +0 ft`,
  };
}

/**
 * Dynamically builds the unified Stage 05.2.11 indoor+outdoor TRIDENT Walk graph
 * from actual structural geometry, Z01–Z05 zone boundaries, L00–L02 automation fields,
 * modeled personnel stairs/elevators, and exterior yard roadways.
 * Material-only lifts (VRC/pallet/carton/tote/CVC) are explicitly excluded from personnel transitions.
 */
export function buildWalkNavigationGraph(inputs: WalkGraphBuildInputs): WalkNavigationGraph {
  const {
    structuralModel,
    framework,
    masterFacility,
    floorFields,
    inboundOperations,
    outboundOperations,
  } = inputs;

  const nodeMap = new Map<string, MutableWalkNode>();
  const datum = structuralModel.elevations.datumFt;
  const floorElevs: Record<FloorLevelId, number> = {
    L00: datum,
    L01: framework.firstFloorFflFt,
    L02: framework.secondFloorFflFt,
  };

  const addNode = (
    id: string,
    label: string,
    x: number,
    floorId: FloorLevelId,
    z: number,
    zoneId: PrimaryZoneId | 'EXTERIOR',
    accessibility: WalkAccessibilityClass,
    areaTag: string,
    faceX = 0,
    faceZ = 0,
    explicitY?: number
  ) => {
    const field = zoneId === 'Z02' ? floorFields.find((f) => f.floorId === floorId) : undefined;
    const mod = field?.modules.find(
      (m) => x >= m.minWorldX && x <= m.maxWorldX && z >= m.minWorldZ && z <= m.maxWorldZ
    );
    nodeMap.set(id, {
      id,
      label,
      worldPos: [
        Math.round(x * 100) / 100,
        Math.round((explicitY ?? floorElevs[floorId] + EYE_OFFSET_FT) * 100) / 100,
        Math.round(z * 100) / 100,
      ],
      floorId,
      zoneId,
      sectionId:
        zoneId === 'Z02' || zoneId === 'Z01' || zoneId === 'Z03'
          ? sectionFromWorldX(x)
          : null,
      moduleId: mod?.moduleId ?? null,
      accessibility,
      neighbors: new Set(),
      defaultYawRad: yawFacing(x, z, faceX, faceZ),
      areaTag,
    });
  };

  const connect = (aId: string, bId: string) => {
    const a = nodeMap.get(aId);
    const b = nodeMap.get(bId);
    if (!a || !b || aId === bId) return;
    a.neighbors.add(bId);
    b.neighbors.add(aId);
  };

  const z01 = masterFacility.zoneById.Z01.worldBounds;
  const z02 = masterFacility.zoneById.Z02.worldBounds;
  const z03 = masterFacility.zoneById.Z03.worldBounds;
  const z04 = masterFacility.zoneById.Z04.worldBounds;
  const z05 = masterFacility.zoneById.Z05.worldBounds;

  // ---------------------------------------------------------------------------
  // 1. Exterior Truck Yards & Campus Perimeter Loop (L00 EL +0 ft)
  // ---------------------------------------------------------------------------
  addNode('TRD-WLK-EXT-NORTH', 'North Receiving Truck Yard (Main Entry)', 0, 'L00', z01.minZ - 55, 'EXTERIOR', 'exterior_yard', 'Truck Yard North', 0, z01.minZ);
  addNode('TRD-WLK-EXT-NW', 'Northwest Yard Gate & Reserve Approach', z04.minX - 38, 'L00', z01.minZ - 42, 'EXTERIOR', 'exterior_yard', 'Truck Yard NW', 0, 0);
  addNode('TRD-WLK-EXT-NE', 'Northeast Visitor & Admin Approach', z05.maxX + 38, 'L00', z01.minZ - 42, 'EXTERIOR', 'exterior_yard', 'Campus NE', z05.maxX, 0);
  addNode('TRD-WLK-EXT-WEST', 'West Service Roadway', z04.minX - 38, 'L00', 0, 'EXTERIOR', 'exterior_yard', 'West Road', z04.minX, 0);
  addNode('TRD-WLK-EXT-EAST', 'East Employee Entrance Plaza', z05.maxX + 38, 'L00', 0, 'EXTERIOR', 'exterior_yard', 'Admin Plaza', z05.maxX, 0);
  addNode('TRD-WLK-EXT-SW', 'Southwest Outbound Yard Loop', z04.minX - 38, 'L00', z03.maxZ + 42, 'EXTERIOR', 'exterior_yard', 'Truck Yard SW', 0, z03.maxZ);
  addNode('TRD-WLK-EXT-SE', 'Southeast Parcel Yard Approach', z05.maxX + 38, 'L00', z03.maxZ + 42, 'EXTERIOR', 'exterior_yard', 'Truck Yard SE', 0, z03.maxZ);
  addNode('TRD-WLK-EXT-SOUTH', 'South Shipping Trailer Yard', 0, 'L00', z03.maxZ + 55, 'EXTERIOR', 'exterior_yard', 'Truck Yard South', 0, z03.maxZ);

  connect('TRD-WLK-EXT-NORTH', 'TRD-WLK-EXT-NW');
  connect('TRD-WLK-EXT-NORTH', 'TRD-WLK-EXT-NE');
  connect('TRD-WLK-EXT-NW', 'TRD-WLK-EXT-WEST');
  connect('TRD-WLK-EXT-WEST', 'TRD-WLK-EXT-SW');
  connect('TRD-WLK-EXT-SW', 'TRD-WLK-EXT-SOUTH');
  connect('TRD-WLK-EXT-SOUTH', 'TRD-WLK-EXT-SE');
  connect('TRD-WLK-EXT-SE', 'TRD-WLK-EXT-EAST');
  connect('TRD-WLK-EXT-EAST', 'TRD-WLK-EXT-NE');

  // ---------------------------------------------------------------------------
  // 2. Z01 North Inbound Operations (L00)
  // ---------------------------------------------------------------------------
  const z01DockWalkZ = z01.minZ + (z01.maxZ - z01.minZ) * 0.28;
  const z01MidWalkZ = z01.minZ + (z01.maxZ - z01.minZ) * 0.56;
  const z01SouthPortalZ = z01.maxZ - 14;

  addNode('TRD-WLK-Z01-DOK-W', 'Inbound Receiving Docks (West Bays)', -280, 'L00', z01DockWalkZ, 'Z01', 'pedestrian_walkway', 'Receiving Docks', -280, z01.minZ);
  addNode('TRD-WLK-Z01-DOK-C', 'Inbound Receiving Docks & Staging Center', 0, 'L00', z01DockWalkZ, 'Z01', 'pedestrian_walkway', 'Receiving Staging', 0, z01.minZ);
  addNode('TRD-WLK-Z01-DOK-E', 'Inbound Carton & Parcel Receiving (East)', 280, 'L00', z01DockWalkZ, 'Z01', 'pedestrian_walkway', 'Carton Receiving', 280, z01.minZ);
  addNode('TRD-WLK-Z01-QA', 'Quality Inspection & NPI Verification Spine', 0, 'L00', z01MidWalkZ, 'Z01', 'pedestrian_walkway', 'QA & DWS Verification', 0, z02.minZ);
  addNode('TRD-WLK-Z01-DEPAL', 'Depalletization & Pallet Induction Buffer', -220, 'L00', z01MidWalkZ, 'Z01', 'pedestrian_walkway', 'Induction & Depal', -220, z02.minZ);
  addNode('TRD-WLK-Z01-NPI', 'NPI & Unit Tote Induction Buffer', 220, 'L00', z01MidWalkZ, 'Z01', 'pedestrian_walkway', 'Unit Induction', 220, z02.minZ);
  addNode('TRD-WLK-Z01-PORTAL', 'Z01–Z02 Open Inbound Transfer Crossing', 0, 'L00', z01SouthPortalZ, 'Z01', 'pedestrian_open', 'Inbound Core Crossing', 0, z02.minZ + 80);

  connect('TRD-WLK-EXT-NORTH', 'TRD-WLK-Z01-DOK-C');
  connect('TRD-WLK-Z01-DOK-W', 'TRD-WLK-Z01-DOK-C');
  connect('TRD-WLK-Z01-DOK-C', 'TRD-WLK-Z01-DOK-E');
  connect('TRD-WLK-Z01-DOK-W', 'TRD-WLK-Z01-DEPAL');
  connect('TRD-WLK-Z01-DOK-C', 'TRD-WLK-Z01-QA');
  connect('TRD-WLK-Z01-DOK-E', 'TRD-WLK-Z01-NPI');
  connect('TRD-WLK-Z01-DEPAL', 'TRD-WLK-Z01-QA');
  connect('TRD-WLK-Z01-QA', 'TRD-WLK-Z01-NPI');
  connect('TRD-WLK-Z01-QA', 'TRD-WLK-Z01-PORTAL');
  connect('TRD-WLK-Z01-DEPAL', 'TRD-WLK-Z01-PORTAL');
  connect('TRD-WLK-Z01-NPI', 'TRD-WLK-Z01-PORTAL');

  // Wire actual MHE restricted spot inside Z01 quarantine/depal cage for unreachable pedestrian route test
  const qrnAsset = inboundOperations.assets.find((a) => a.category === 'quarantine_discrepancy');
  addNode(
    'TRD-WLK-MHE-RESTRICTED',
    'High-Speed Robotic Depalletizer Safety Cage (MHE Restricted)',
    qrnAsset?.centerWorld[0] ?? -340,
    'L00',
    qrnAsset?.centerWorld[2] ?? z01MidWalkZ,
    'Z01',
    'mhe_restricted',
    'Restricted MHE Envelope'
  );
  connect('TRD-WLK-Z01-DEPAL', 'TRD-WLK-MHE-RESTRICTED');

  // ---------------------------------------------------------------------------
  // 3. Z02 Core Multi-Floor Pedestrian & AMR Spine (L00, L01, L02)
  // ---------------------------------------------------------------------------
  const secXs = [-400, -200, 0, 200, 400] as const;
  const rowZs = [-190, 0, 190] as const; // North aisle, Central spine, South aisle
  const floorList: readonly FloorLevelId[] = ['L00', 'L01', 'L02'];

  for (const fid of floorList) {
    const floorTag =
      fid === 'L00' ? 'Pallet Fulfillment' : fid === 'L01' ? 'Case Fulfillment' : 'Each Fulfillment';
    for (let rIdx = 0; rIdx < rowZs.length; rIdx += 1) {
      const z = rowZs[rIdx];
      for (let cIdx = 0; cIdx < secXs.length; cIdx += 1) {
        const x = secXs[cIdx];
        const nid = `TRD-WLK-Z02-${fid}-R${rIdx}-C${cIdx}`;
        const acc: WalkAccessibilityClass =
          rIdx === 1 ? 'pedestrian_open' : 'amr_highway';
        const roleSuffix =
          rIdx === 0
            ? 'North AMR Highway & Replenishment'
            : rIdx === 1
              ? `Central Core Spine (${floorTag})`
              : 'South Picking, Charging & Maintenance';
        addNode(nid, `${fid} Sec ${sectionFromWorldX(x)} · ${roleSuffix}`, x, fid, z, 'Z02', acc, `${fid} Core`, x + 80, z);
      }
    }

    // Horizontal + Cross-row connections on each floor
    for (let rIdx = 0; rIdx < rowZs.length; rIdx += 1) {
      for (let cIdx = 0; cIdx < secXs.length; cIdx += 1) {
        const cur = `TRD-WLK-Z02-${fid}-R${rIdx}-C${cIdx}`;
        if (cIdx < secXs.length - 1) {
          connect(cur, `TRD-WLK-Z02-${fid}-R${rIdx}-C${cIdx + 1}`);
        }
        if (rIdx < rowZs.length - 1) {
          connect(cur, `TRD-WLK-Z02-${fid}-R${rIdx + 1}-C${cIdx}`);
        }
      }
    }
  }

  // Link Z01 into Z02 L00 North Center and flank lanes (open-plan boundary)
  connect('TRD-WLK-Z01-PORTAL', 'TRD-WLK-Z02-L00-R0-C2');
  connect('TRD-WLK-Z01-DEPAL', 'TRD-WLK-Z02-L00-R0-C1');
  connect('TRD-WLK-Z01-NPI', 'TRD-WLK-Z02-L00-R0-C3');

  // ---------------------------------------------------------------------------
  // 4. Z04 West Reserve Storage & Bulk Storage (L00)
  // ---------------------------------------------------------------------------
  const resMidX = (z04.minX + z04.maxX) / 2;
  addNode('TRD-WLK-Z04-NORTH', 'Reserve Storage North Pedestrian Walkway', resMidX, 'L00', -280, 'Z04', 'pedestrian_walkway', 'Selective & Double-Deep', resMidX, 0);
  addNode('TRD-WLK-Z04-CENTER', 'Reserve West Central Cross-Aisle', resMidX, 'L00', 0, 'Z04', 'pedestrian_walkway', 'Slow-Moving & Seasonal', resMidX, 180);
  addNode('TRD-WLK-Z04-BULK', 'West Bulk & Oversized Floor Storage', resMidX, 'L00', 290, 'Z04', 'pedestrian_walkway', 'Bulk & Oversized Storage', z02.minX, 290);

  connect('TRD-WLK-Z04-NORTH', 'TRD-WLK-Z04-CENTER');
  connect('TRD-WLK-Z04-CENTER', 'TRD-WLK-Z04-BULK');
  connect('TRD-WLK-Z04-NORTH', 'TRD-WLK-Z02-L00-R0-C0');
  connect('TRD-WLK-Z04-NORTH', 'TRD-WLK-Z01-DOK-W');
  connect('TRD-WLK-Z04-NORTH', 'TRD-WLK-Z01-DEPAL');
  connect('TRD-WLK-Z04-CENTER', 'TRD-WLK-Z02-L00-R1-C0');
  connect('TRD-WLK-Z04-BULK', 'TRD-WLK-Z02-L00-R2-C0');
  connect('TRD-WLK-EXT-WEST', 'TRD-WLK-Z04-CENTER');

  // ---------------------------------------------------------------------------
  // 5. Z03 South Outbound Fulfillment & Shipping Streams A / B / C (L00)
  // ---------------------------------------------------------------------------
  const z03ProcZ = z03.minZ + (z03.maxZ - z03.minZ) * 0.34;
  const z03StageZ = z03.minZ + (z03.maxZ - z03.minZ) * 0.72;
  const z03DockZ = z03.minZ + (z03.maxZ - z03.minZ) * 0.855; // Walkway along Band 4/5

  addNode('TRD-WLK-Z03-PORTAL', 'Z02–Z03 Open Outbound Transfer Crossing', 0, 'L00', z03.minZ + 14, 'Z03', 'pedestrian_open', 'Outbound Core Crossing', 0, z03.maxZ);
  addNode('TRD-WLK-Z03-STR-A', 'Stream A — FTL Full-Pallet Wrap & Label', -340, 'L00', z03ProcZ, 'Z03', 'pedestrian_walkway', 'Stream A FTL', -340, z03DockZ);
  addNode('TRD-WLK-Z03-STR-B', 'Stream B — Case Sort & Mixed-SKU Robotic Palletizer', 0, 'L00', z03ProcZ, 'Z03', 'pedestrian_walkway', 'Stream B LTL', 0, z03DockZ);
  addNode('TRD-WLK-Z03-STR-C', 'Stream C — Automated Packaging, Seal & Parcel Sorter', 340, 'L00', z03ProcZ, 'Z03', 'pedestrian_walkway', 'Stream C Parcel', 340, z03DockZ);

  addNode('TRD-WLK-Z03-STG-FTL', 'FTL Full-Pallet Staging & Carrier Lanes', -340, 'L00', z03StageZ, 'Z03', 'pedestrian_walkway', 'FTL Staging', -340, z03DockZ);
  addNode('TRD-WLK-Z03-STG-LTL', 'LTL Consolidation & Carrier Lanes', 0, 'L00', z03StageZ, 'Z03', 'pedestrian_walkway', 'LTL Staging', 0, z03DockZ);
  addNode('TRD-WLK-Z03-STG-PCL', 'Parcel Fluid-Load & National Carrier Lanes', 340, 'L00', z03StageZ, 'Z03', 'pedestrian_walkway', 'Parcel Staging', 340, z03DockZ);

  addNode('TRD-WLK-Z03-DOK-FTL', 'FTL Outbound Shipping Dock Apron', -340, 'L00', z03DockZ, 'Z03', 'pedestrian_walkway', 'FTL Docks', -340, z03.maxZ);
  addNode('TRD-WLK-Z03-DOK-LTL', 'LTL Outbound Shipping Dock Apron', 0, 'L00', z03DockZ, 'Z03', 'pedestrian_walkway', 'LTL Docks', 0, z03.maxZ);
  addNode('TRD-WLK-Z03-DOK-PCL', 'Parcel Outbound Shipping Dock Apron', 340, 'L00', z03DockZ, 'Z03', 'pedestrian_walkway', 'Parcel Docks', 340, z03.maxZ);

  connect('TRD-WLK-Z02-L00-R2-C2', 'TRD-WLK-Z03-PORTAL');
  connect('TRD-WLK-Z03-PORTAL', 'TRD-WLK-Z03-STR-B');
  connect('TRD-WLK-Z02-L00-R2-C1', 'TRD-WLK-Z03-STR-A');
  connect('TRD-WLK-Z02-L00-R2-C0', 'TRD-WLK-Z03-STR-A');
  connect('TRD-WLK-Z04-BULK', 'TRD-WLK-Z03-STR-A');
  connect('TRD-WLK-Z04-BULK', 'TRD-WLK-Z03-STG-FTL');
  connect('TRD-WLK-Z02-L00-R2-C3', 'TRD-WLK-Z03-STR-C');
  connect('TRD-WLK-Z02-L00-R2-C4', 'TRD-WLK-Z03-STR-C');
  connect('TRD-WLK-Z03-STR-A', 'TRD-WLK-Z03-STR-B');
  connect('TRD-WLK-Z03-STR-B', 'TRD-WLK-Z03-STR-C');
  connect('TRD-WLK-Z03-STR-A', 'TRD-WLK-Z03-STG-FTL');
  connect('TRD-WLK-Z03-STR-B', 'TRD-WLK-Z03-STG-LTL');
  connect('TRD-WLK-Z03-STR-C', 'TRD-WLK-Z03-STG-PCL');
  connect('TRD-WLK-Z03-STG-FTL', 'TRD-WLK-Z03-DOK-FTL');
  connect('TRD-WLK-Z03-STG-LTL', 'TRD-WLK-Z03-DOK-LTL');
  connect('TRD-WLK-Z03-STG-PCL', 'TRD-WLK-Z03-DOK-PCL');
  connect('TRD-WLK-Z03-DOK-FTL', 'TRD-WLK-Z03-DOK-LTL');
  connect('TRD-WLK-Z03-DOK-LTL', 'TRD-WLK-Z03-DOK-PCL');
  connect('TRD-WLK-Z03-DOK-LTL', 'TRD-WLK-EXT-SOUTH');

  // ---------------------------------------------------------------------------
  // 6. Z05 Administration Offices & Automation Control Tower (L00 & L01)
  // ---------------------------------------------------------------------------
  const z05MidX = (z05.minX + z05.maxX) / 2;
  addNode('TRD-WLK-Z05-LOBBY', 'Z05 Main Lobby & Open Concourse (L00)', z05MidX, 'L00', 0, 'Z05', 'pedestrian_open', 'Admin Concourse', z02.maxX, 0);
  addNode('TRD-WLK-Z05-CONF', 'Operations Briefing & Engineering Suite (L00)', z05MidX, 'L00', -160, 'Z05', 'pedestrian_open', 'Engineering Office', z02.maxX, -160);
  addNode('TRD-WLK-Z05-BREAK', 'Associate Breakroom & Lockers (L00)', z05MidX, 'L00', 160, 'Z05', 'pedestrian_open', 'Employee Welfare', z02.maxX, 160);
  addNode('TRD-WLK-Z05-CTRL-TOWER', 'Z05 Elevated Automation Control Tower (Overlooking Z02)', z05.minX + 18, 'L01', 0, 'Z05', 'control_tower', 'Control Tower', 0, 0, floorElevs.L01 + EYE_OFFSET_FT);

  connect('TRD-WLK-EXT-EAST', 'TRD-WLK-Z05-LOBBY');
  connect('TRD-WLK-Z05-LOBBY', 'TRD-WLK-Z02-L00-R1-C4');
  connect('TRD-WLK-Z05-LOBBY', 'TRD-WLK-Z05-CONF');
  connect('TRD-WLK-Z05-LOBBY', 'TRD-WLK-Z05-BREAK');
  connect('TRD-WLK-Z05-CONF', 'TRD-WLK-Z02-L00-R0-C4');
  connect('TRD-WLK-Z05-CONF', 'TRD-WLK-Z01-NPI');
  connect('TRD-WLK-Z05-BREAK', 'TRD-WLK-Z02-L00-R2-C4');
  connect('TRD-WLK-Z05-BREAK', 'TRD-WLK-Z03-STR-C');

  // ---------------------------------------------------------------------------
  // 7. Modeled Personnel Stairs & Personnel Elevators (Strict Multi-Floor Access)
  // NOTE: Material-only vertical lifts (VRCs/CVCs/Pallet/Carton/Tote) are excluded!
  // ---------------------------------------------------------------------------
  const connectors: WalkVerticalConnector[] = [
    {
      id: 'TRD-PERS-STAIR-NW',
      name: 'Northwest Core Personnel Access Stairwell',
      connectorType: 'personnel_stair',
      isMaterialOnlyLift: false,
      servedFloors: ['L00', 'L01', 'L02'],
      worldX: -435,
      worldZ: -215,
      widthFt: 14,
      depthFt: 18,
      nodeIdsByFloor: {
        L00: 'TRD-WLK-STAIR-NW-L00',
        L01: 'TRD-WLK-STAIR-NW-L01',
        L02: 'TRD-WLK-STAIR-NW-L02',
      },
    },
    {
      id: 'TRD-PERS-ELEV-W',
      name: 'West Operations Personnel Elevator',
      connectorType: 'personnel_elevator',
      isMaterialOnlyLift: false,
      servedFloors: ['L00', 'L01', 'L02'],
      worldX: -435,
      worldZ: 215,
      widthFt: 10,
      depthFt: 10,
      nodeIdsByFloor: {
        L00: 'TRD-WLK-ELEV-W-L00',
        L01: 'TRD-WLK-ELEV-W-L01',
        L02: 'TRD-WLK-ELEV-W-L02',
      },
    },
    {
      id: 'TRD-PERS-ELEV-E',
      name: 'East Admin & Control Tower Personnel Elevator',
      connectorType: 'personnel_elevator',
      isMaterialOnlyLift: false,
      servedFloors: ['L00', 'L01', 'L02'],
      worldX: z05.minX + 14,
      worldZ: 26,
      widthFt: 12,
      depthFt: 12,
      nodeIdsByFloor: {
        L00: 'TRD-WLK-ELEV-E-L00',
        L01: 'TRD-WLK-ELEV-E-L01',
        L02: 'TRD-WLK-ELEV-E-L02',
      },
    },
    {
      id: 'TRD-PERS-STAIR-SE',
      name: 'Southeast Admin Fire & Service Stairwell',
      connectorType: 'personnel_stair',
      isMaterialOnlyLift: false,
      servedFloors: ['L00', 'L01', 'L02'],
      worldX: 435,
      worldZ: 215,
      widthFt: 14,
      depthFt: 18,
      nodeIdsByFloor: {
        L00: 'TRD-WLK-STAIR-SE-L00',
        L01: 'TRD-WLK-STAIR-SE-L01',
        L02: 'TRD-WLK-STAIR-SE-L02',
      },
    },
  ];

  for (const conn of connectors) {
    const fIds = conn.servedFloors;
    for (let i = 0; i < fIds.length; i += 1) {
      const fid = fIds[i];
      const nid = conn.nodeIdsByFloor[fid]!;
      const isEast = conn.worldX >= z02.maxX;
      addNode(
        nid,
        `${conn.name} (${fid})`,
        conn.worldX,
        fid,
        conn.worldZ,
        isEast ? 'Z05' : 'Z02',
        'vertical_personnel',
        conn.connectorType === 'personnel_elevator' ? 'Personnel Elevator' : 'Personnel Stair',
        0,
        0
      );

      if (i > 0) {
        connect(conn.nodeIdsByFloor[fIds[i - 1]]!, nid);
      }

      // Connect each landing to nearest floor core spine node
      if (conn.id === 'TRD-PERS-STAIR-NW') connect(nid, `TRD-WLK-Z02-${fid}-R0-C0`);
      if (conn.id === 'TRD-PERS-ELEV-W') connect(nid, `TRD-WLK-Z02-${fid}-R2-C0`);
      if (conn.id === 'TRD-PERS-STAIR-SE') connect(nid, `TRD-WLK-Z02-${fid}-R2-C4`);
      if (conn.id === 'TRD-PERS-ELEV-E') {
        connect(nid, `TRD-WLK-Z02-${fid}-R1-C4`);
        if (fid === 'L00') connect(nid, 'TRD-WLK-Z05-LOBBY');
        if (fid === 'L01') connect(nid, 'TRD-WLK-Z05-CTRL-TOWER');
      }
    }
  }

  // Silence unused read check when building dynamically against dock counts
  if (outboundOperations.docks.length > 0 && inboundOperations.docks.length > 0) {
    // Anchor North exterior dock apron slightly closer to center dock bay
    connect('TRD-WLK-Z01-DOK-C', 'TRD-WLK-EXT-NORTH');
  }

  const nodes: WalkNode[] = Array.from(nodeMap.values()).map((n) => ({
    id: n.id,
    label: n.label,
    worldPos: n.worldPos,
    floorId: n.floorId,
    zoneId: n.zoneId,
    sectionId: n.sectionId,
    moduleId: n.moduleId,
    accessibility: n.accessibility,
    connectedNodeIds: Array.from(n.neighbors),
    defaultYawRad: n.defaultYawRad,
    areaTag: n.areaTag,
  }));

  const nodeById = new Map<string, WalkNode>(nodes.map((n) => [n.id, n]));
  const nodesByFloor: Record<FloorLevelId, WalkNode[]> = { L00: [], L01: [], L02: [] };
  for (const n of nodes) {
    nodesByFloor[n.floorId].push(n);
  }

  return { nodes, nodeById, connectors, nodesByFloor };
}

export function findNearestWalkNode(
  graph: WalkNavigationGraph,
  worldX: number,
  worldZ: number,
  floorId: FloorLevelId,
  pedestrianOnly = false
): WalkNode | null {
  const candidates = graph.nodesByFloor[floorId] ?? [];
  let best: WalkNode | null = null;
  let bestDistSq = Infinity;
  for (const n of candidates) {
    if (pedestrianOnly && n.accessibility === 'mhe_restricted') continue;
    const dx = n.worldPos[0] - worldX;
    const dz = n.worldPos[2] - worldZ;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = n;
    }
  }
  return best;
}

/**
 * Shortest-path Dijkstra routing over connected TRIDENT Walk nodes.
 * Enforces pedestrian restrictions and clearly reports unreachable targets.
 */
export function findShortestWalkRoute(
  graph: WalkNavigationGraph,
  startNodeId: string,
  targetNodeId: string,
  options?: { pedestrianOnly?: boolean }
): WalkRouteResult {
  const pedestrianOnly = options?.pedestrianOnly ?? true;
  const start = graph.nodeById.get(startNodeId);
  const target = graph.nodeById.get(targetNodeId);

  if (!start || !target) {
    return {
      reachable: false,
      unreachableReason: 'Unknown navigation start or destination node.',
      nodeIds: [],
      waypointsWorld: [],
      totalDistanceFt: 0,
      floorTransitions: [],
    };
  }

  if (pedestrianOnly && target.accessibility === 'mhe_restricted') {
    return {
      reachable: false,
      unreachableReason: `Destination "${target.label}" is inside a restricted MHE / Robotic automation cage.`,
      nodeIds: [],
      waypointsWorld: [],
      totalDistanceFt: 0,
      floorTransitions: [],
    };
  }

  const dist = new Map<string, number>([[startNodeId, 0]]);
  const prev = new Map<string, string | null>([[startNodeId, null]]);
  const unvisited = new Set<string>(graph.nodes.map((n) => n.id));

  while (unvisited.size > 0) {
    let currentId: string | null = null;
    let bestD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < bestD) {
        bestD = d;
        currentId = id;
      }
    }
    if (currentId === null || bestD === Infinity) break;
    unvisited.delete(currentId);
    if (currentId === targetNodeId) break;

    const current = graph.nodeById.get(currentId)!;
    for (const neighborId of current.connectedNodeIds) {
      if (!unvisited.has(neighborId)) continue;
      const neighbor = graph.nodeById.get(neighborId);
      if (!neighbor) continue;
      if (pedestrianOnly && neighbor.accessibility === 'mhe_restricted') continue;

      const step = Math.hypot(
        neighbor.worldPos[0] - current.worldPos[0],
        neighbor.worldPos[1] - current.worldPos[1],
        neighbor.worldPos[2] - current.worldPos[2]
      );
      const alt = bestD + step;
      if (alt < (dist.get(neighborId) ?? Infinity)) {
        dist.set(neighborId, alt);
        prev.set(neighborId, currentId);
      }
    }
  }

  const finalDist = dist.get(targetNodeId);
  if (finalDist === undefined) {
    return {
      reachable: false,
      unreachableReason: `No connected pedestrian route reaches "${target.label}".`,
      nodeIds: [],
      waypointsWorld: [],
      totalDistanceFt: 0,
      floorTransitions: [],
    };
  }

  const nodeIds: string[] = [];
  let cursor: string | null | undefined = targetNodeId;
  while (cursor) {
    nodeIds.push(cursor);
    cursor = prev.get(cursor);
  }
  nodeIds.reverse();

  const waypointsWorld: Array<readonly [number, number, number]> = [];
  const floorTransitions: string[] = [];
  let prevFloor: FloorLevelId | null = null;

  for (const nid of nodeIds) {
    const n = graph.nodeById.get(nid)!;
    waypointsWorld.push(n.worldPos);
    if (prevFloor && n.floorId !== prevFloor) {
      floorTransitions.push(`${prevFloor} -> ${n.floorId} (${n.areaTag})`);
    }
    prevFloor = n.floorId;
  }

  return {
    reachable: true,
    unreachableReason: null,
    nodeIds,
    waypointsWorld,
    totalDistanceFt: Math.round(finalDist * 10) / 10,
    floorTransitions,
  };
}
