import type { FacilityDeploymentData } from '../equipment/facilityDeploymentTypes';
import type { MasterFacilityData } from '../facility/masterFacilityTypes';
import type { InboundOperationsData } from '../inbound/inboundOperationsTypes';
import type { AutomationFieldData } from '../model/automationField';
import type { OutboundOperationsData } from '../outbound/outboundOperationsTypes';
import type { ReserveStorageModel } from '../reserve/reserveStorageTypes';
import type { FloorLevelId, SectionId } from '../types/viewport';
import type { VerticalTransportModel } from '../vertical/verticalTransportTypes';
import type {
  WalkNavigationGraph,
  WalkSearchCategory,
  WalkSearchItem,
} from './tridentWalkTypes';
import { findNearestWalkNode } from './walkNavigationGraph';

function secFromIndex(col: number): SectionId {
  if (col <= 1) return 'A';
  if (col <= 3) return 'B';
  if (col <= 5) return 'C';
  if (col <= 7) return 'D';
  return 'E';
}

/**
 * Builds the unified searchable directory across all 12 TRIDENT facility categories
 * without duplicating underlying model/equipment records.
 */
export function buildFacilitySearchIndex(inputs: {
  graph: WalkNavigationGraph;
  masterFacility: MasterFacilityData;
  floorFields: readonly AutomationFieldData[];
  facilityDeployment: FacilityDeploymentData;
  inboundOperations: InboundOperationsData;
  reserveStorage: ReserveStorageModel;
  outboundOperations: OutboundOperationsData;
  verticalTransport: VerticalTransportModel;
}): readonly WalkSearchItem[] {
  const {
    graph,
    masterFacility,
    floorFields,
    facilityDeployment,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
  } = inputs;

  const items: WalkSearchItem[] = [];

  const nearestInfo = (x: number, z: number, floorId: FloorLevelId) => {
    const n = findNearestWalkNode(graph, x, z, floorId, true);
    return {
      nearestWalkNodeId: n?.id ?? null,
      reachablePedestrian: Boolean(n),
      unreachableReason: n ? null : 'No connected pedestrian access node on target floor.',
    };
  };

  // 1. Structural Bays (50 bays on primary L00 + elevated reference) & Floor Sections (A-E x 3 floors)
  const l00Field = floorFields.find((f) => f.floorId === 'L00') ?? floorFields[0];
  for (const mod of l00Field.modules) {
    const sec = secFromIndex(mod.bayCol);
    const nav = nearestInfo(mod.centerX, mod.centerZ, 'L00');
    items.push({
      id: `BAY-${mod.moduleId}`,
      title: `Structural Bay ${mod.moduleId} (${mod.operationType.replace('_', ' ')})`,
      subtitle: `Section ${sec} · Grid ${mod.gridBoundsLabel}`,
      category: 'structural_bay',
      floorId: 'L00',
      zoneId: 'Z02',
      sectionId: sec,
      moduleId: mod.moduleId,
      worldPos: [mod.centerX, 5.5, mod.centerZ],
      ...nav,
      inspectKind: 'module',
      inspectId: mod.moduleId,
      manufacturer: null,
      modelCode: mod.gridBoundsLabel,
      dimensionsLabel: `${mod.spanXFt} × ${mod.spanZFt} ft`,
      capacityLabel: `${mod.counts.ST.toLocaleString()} storage cells`,
      specsSummary: `${mod.counts.HW} HW · ${mod.counts.TR} TR · ${mod.counts.BF} buffers`,
    });
  }

  for (const fid of ['L00', 'L01', 'L02'] as const) {
    const elevY = fid === 'L00' ? 5.5 : fid === 'L01' ? 32.5 : 59.5;
    (['A', 'B', 'C', 'D', 'E'] as const).forEach((sec, idx) => {
      const cx = -400 + idx * 200;
      const nav = nearestInfo(cx, 0, fid);
      items.push({
        id: `SEC-${fid}-${sec}`,
        title: `Floor ${fid} · Section ${sec}`,
        subtitle: `Bays ${idx * 2 + 1}–${idx * 2 + 2} Spine (${fid === 'L00' ? 'MPU' : fid === 'L01' ? 'MCU' : 'MSU'})`,
        category: 'floor_section',
        floorId: fid,
        zoneId: 'Z02',
        sectionId: sec,
        moduleId: `M${21 + idx * 2}`,
        worldPos: [cx, elevY, 0],
        ...nav,
        inspectKind: 'module',
        inspectId: `M${21 + idx * 2}`,
        manufacturer: null,
        modelCode: `${fid}-SEC-${sec}`,
        dimensionsLabel: `200 × 500 ft section`,
        capacityLabel: `10 structural bays (100,000 sq ft)`,
        specsSummary: `Single-lane optimized AMR navigation grid · Connected via personnel stair/elevator`,
      });
    });
  }

  // 2. Deployed Racks (indexed representative sample across sections & floors to keep search instantaneous)
  for (const fid of ['L00', 'L01', 'L02'] as const) {
    const fd = facilityDeployment.floors[fid];
    const step = Math.max(1, Math.floor(fd.racks.length / 40));
    for (let i = 0; i < fd.racks.length; i += step) {
      const r = fd.racks[i];
      const nav = nearestInfo(r.worldX, r.worldZ, fid);
      items.push({
        id: r.id,
        title: `Rack ${r.id}`,
        subtitle: `${fid} · Bay ${r.moduleId} · Sec ${r.sectionId} (${r.family})`,
        category: 'rack',
        floorId: fid,
        zoneId: 'Z02',
        sectionId: r.sectionId,
        moduleId: r.moduleId,
        worldPos: [r.worldX, fd.elevationFt + 5.5, r.worldZ],
        ...nav,
        inspectKind: 'deployed_rack',
        inspectId: r.id,
        manufacturer: 'Blue Ship Sync Spec',
        modelCode: r.family.toUpperCase(),
        dimensionsLabel: `${r.widthFt} × ${r.depthFt} × ${r.heightFt} ft`,
        capacityLabel: `Floor ${fid} storage rack`,
        specsSummary: `Anchored at navigation node ${r.nodeId}`,
      });
    }

    // 3. AMRs (all 216 deployed robots)
    for (const amr of fd.robots) {
      const nav = nearestInfo(amr.worldX, amr.worldZ, fid);
      items.push({
        id: amr.id,
        title: `AMR ${amr.id}`,
        subtitle: `${fid} · Bay ${amr.moduleId} · ${amr.amrKey}`,
        category: 'amr',
        floorId: fid,
        zoneId: 'Z02',
        sectionId: amr.sectionId,
        moduleId: amr.moduleId,
        worldPos: [amr.worldX, fd.elevationFt + 1.8, amr.worldZ],
        ...nav,
        inspectKind: 'deployed_robot',
        inspectId: amr.id,
        manufacturer: 'TRIDENT Mobility Systems',
        modelCode: amr.amrKey,
        dimensionsLabel: `${fd.navigationEnvelope.straightLine.loadedWidthFt.toFixed(1)} ft loaded envelope`,
        capacityLabel: amr.amrKey.includes('heavy') ? '3,500 lb pallet AMR' : '1,500 lb rack AMR',
        specsSummary: `Single-lane corridor margin +${fd.navigationEnvelope.straightLine.marginFt.toFixed(2)} ft`,
      });
    }

    // 4. Induction, Picking (Outbound), Charging & Maintenance Stations
    for (const st of fd.stations) {
      const nav = nearestInfo(st.worldX, st.worldZ, fid);
      const cat: WalkSearchCategory =
        st.kind === 'induction'
          ? 'induction_station'
          : st.kind === 'outbound'
            ? 'picking_station'
            : st.kind === 'charging'
              ? 'charging_station'
              : 'maintenance_bay';
      items.push({
        id: st.id,
        title: `${st.label} (${st.id})`,
        subtitle: `${fid} · Bay ${st.moduleId} · Sec ${st.sectionId}`,
        category: cat,
        floorId: fid,
        zoneId: 'Z02',
        sectionId: st.sectionId,
        moduleId: st.moduleId,
        worldPos: [st.worldX, fd.elevationFt + 5.5, st.worldZ],
        ...nav,
        inspectKind: 'deployed_station',
        inspectId: st.id,
        manufacturer: 'Blue Ship Automation',
        modelCode: st.subKey,
        dimensionsLabel: `${st.widthFt} × ${st.depthFt} ft (${st.footprintSqFt} sq ft)`,
        capacityLabel: `${st.kind.toUpperCase()} station`,
        specsSummary: `Deployed in ${fid} module ${st.moduleId}`,
      });
    }
  }

  // 5. Z04 Reserve Storage Locations & Blocks
  for (const block of reserveStorage.blocks) {
    const nav = nearestInfo(block.centerWorld[0], block.centerWorld[2], 'L00');
    items.push({
      id: block.blockId,
      title: block.name,
      subtitle: `Z04 West Reserve · ${block.usablePositions.toLocaleString()} usable positions`,
      category: 'equipment',
      floorId: 'L00',
      zoneId: 'Z04',
      sectionId: null,
      moduleId: null,
      worldPos: [block.centerWorld[0], 5.5, block.centerWorld[2]],
      ...nav,
      inspectKind: 'reserve_block',
      inspectId: block.blockId,
      manufacturer: 'Industrial Selective Spec',
      modelCode: block.shortCode,
      dimensionsLabel: `${block.widthFt} × ${block.lengthFt} × ${block.heightFt} ft`,
      capacityLabel: `${block.occupiedPositions}/${block.usablePositions} occupied (Unverified est)`,
      specsSummary: `${block.fittedRows} rows × ${block.baysPerRow} bays × ${block.storageLevels} levels`,
    });

    const locStep = Math.max(1, Math.floor(block.positions.length / 20));
    for (let i = 0; i < block.positions.length; i += locStep) {
      const pos = block.positions[i];
      items.push({
        id: pos.locationId,
        title: `Reserve Slot ${pos.locationId}`,
        subtitle: `${block.name} · Level ${pos.levelIndex} (+${pos.elevationFt} ft)`,
        category: 'storage_location',
        floorId: 'L00',
        zoneId: 'Z04',
        sectionId: null,
        moduleId: null,
        worldPos: [pos.worldX, 5.5, pos.worldZ],
        ...nav,
        inspectKind: 'reserve_block',
        inspectId: block.blockId,
        manufacturer: null,
        modelCode: block.shortCode,
        dimensionsLabel: `${pos.palletSizeFt[0]} × ${pos.palletSizeFt[2]} × ${pos.palletSizeFt[1]} ft`,
        capacityLabel: pos.occupied ? `Occupied (${pos.skuClass})` : 'Empty Available',
        specsSummary: `Row ${pos.rowIndex}, Bay ${pos.bayIndex}, Level ${pos.levelIndex}, Slot ${pos.slotIndex}`,
      });
    }
  }

  // 6. Z01 Inbound Docks & Equipment (including Restricted Quarantine/Depal MHE test target)
  for (const asset of inboundOperations.assets) {
    const isRestricted = asset.category === 'quarantine_discrepancy';
    const nav = isRestricted
      ? {
          nearestWalkNodeId: 'TRD-WLK-MHE-RESTRICTED',
          reachablePedestrian: false,
          unreachableReason: 'Quarantine & Robotic MHE enclosure is restricted from open pedestrian walk.',
        }
      : nearestInfo(asset.centerWorld[0], asset.centerWorld[2], 'L00');

    const cat: WalkSearchCategory =
      asset.category === 'receiving_dock' ? 'dock_door' : 'equipment';

    items.push({
      id: asset.id,
      title: asset.name,
      subtitle: `Z01 North Inbound · ${asset.categoryLabel}`,
      category: cat,
      floorId: 'L00',
      zoneId: 'Z01',
      sectionId: null,
      moduleId: null,
      worldPos: [asset.centerWorld[0], 5.5, asset.centerWorld[2]],
      ...nav,
      inspectKind: 'inbound_asset',
      inspectId: asset.id,
      manufacturer: asset.dockSpecs ? 'Rite-Hite / Kelley Spec' : 'TRIDENT MHE',
      modelCode: asset.code,
      dimensionsLabel: `${asset.envelopeFt.lengthX} × ${asset.envelopeFt.depthZ} × ${asset.envelopeFt.heightY} ft`,
      capacityLabel: asset.processingRateValue
        ? `${asset.processingRateValue.toLocaleString()} ${asset.processingRateUnit}`
        : `${asset.bufferCapacityValue ?? 0} ${asset.bufferCapacityUnit ?? ''}`.trim() || 'Inbound asset',
      specsSummary: asset.engineeringNote,
    });
  }

  // 7. Z03 Outbound Docks & Equipment
  for (const asset of outboundOperations.assets) {
    const nav = nearestInfo(asset.centerWorld[0], asset.centerWorld[2], 'L00');
    const cat: WalkSearchCategory =
      asset.category === 'outbound_dock_door' ? 'dock_door' : 'equipment';
    items.push({
      id: asset.id,
      title: asset.name,
      subtitle: `Z03 South Outbound · ${asset.categoryLabel}`,
      category: cat,
      floorId: 'L00',
      zoneId: 'Z03',
      sectionId: null,
      moduleId: null,
      worldPos: [asset.centerWorld[0], 5.5, asset.centerWorld[2]],
      ...nav,
      inspectKind: 'outbound_asset',
      inspectId: asset.id,
      manufacturer: 'TRIDENT Fulfillment Systems',
      modelCode: asset.code,
      dimensionsLabel: `${asset.envelopeFt.lengthX} × ${asset.envelopeFt.depthZ} × ${asset.envelopeFt.heightY} ft`,
      capacityLabel: `${asset.effectiveCapacityPerHr.toLocaleString()} ${asset.rateUnit} (Cycle ${asset.cycleTimeSec}s)`,
      specsSummary: asset.engineeringNote,
    });
  }

  // 8. Stage 05.2.5 Vertical Lifts & Transfer Conveyors
  for (const vmt of verticalTransport.assets) {
    const nav = nearestInfo(vmt.centerWorld[0], vmt.centerWorld[2], vmt.originFloor);
    items.push({
      id: vmt.equipmentId,
      title: vmt.name,
      subtitle: `Vertical Transport · ${vmt.originFloor} -> ${vmt.destinationFloor}`,
      category: 'equipment',
      floorId: vmt.originFloor,
      zoneId: 'Z02',
      sectionId: null,
      moduleId: vmt.hostModuleId,
      worldPos: [vmt.centerWorld[0], vmt.shaftBounds.minY + 5.5, vmt.centerWorld[2]],
      ...nav,
      inspectKind: 'vertical_asset',
      inspectId: vmt.equipmentId,
      manufacturer: 'TRIDENT Vertical Conveyance',
      modelCode: vmt.code,
      dimensionsLabel: `${(vmt.shaftBounds.maxX - vmt.shaftBounds.minX).toFixed(1)} × ${(vmt.shaftBounds.maxZ - vmt.shaftBounds.minZ).toFixed(1)} ft shaft`,
      capacityLabel: `${vmt.nominalThroughputPerHr.toLocaleString()} ${vmt.rateUnit} · ${vmt.nominalPayloadLb.toLocaleString()} lb`,
      specsSummary: vmt.engineeringNote,
    });
  }

  // 9. Z05 Administration Office Rooms & Control Tower
  const z05 = masterFacility.zoneById.Z05.worldBounds;
  const z05MidX = (z05.minX + z05.maxX) / 2;
  const offices: Array<{
    id: string;
    title: string;
    sub: string;
    floorId: FloorLevelId;
    pos: readonly [number, number, number];
    nodeId: string;
  }> = [
    {
      id: 'TRD-Z05-LOBBY',
      title: 'Z05 Main Admin Lobby & Reception',
      sub: 'East Wing Ground Level (+0 ft)',
      floorId: 'L00',
      pos: [z05MidX, 5.5, 0],
      nodeId: 'TRD-WLK-Z05-LOBBY',
    },
    {
      id: 'TRD-Z05-ENG-SUITE',
      title: 'Engineering & Industrial Ops Suite',
      sub: 'East Wing Ground Level (+0 ft)',
      floorId: 'L00',
      pos: [z05MidX, 5.5, -160],
      nodeId: 'TRD-WLK-Z05-CONF',
    },
    {
      id: 'TRD-Z05-BREAKROOM',
      title: 'Associate Welfare & Breakroom',
      sub: 'East Wing South (+0 ft)',
      floorId: 'L00',
      pos: [z05MidX, 5.5, 160],
      nodeId: 'TRD-WLK-Z05-BREAK',
    },
    {
      id: 'TRD-Z05-CTRL-TOWER',
      title: 'Elevated Automation Control Tower',
      sub: 'Overlooking Z02 Core (+27 ft)',
      floorId: 'L01',
      pos: [z05.minX + 18, 32.5, 0],
      nodeId: 'TRD-WLK-Z05-CTRL-TOWER',
    },
  ];
  for (const off of offices) {
    items.push({
      id: off.id,
      title: off.title,
      subtitle: off.sub,
      category: 'office_room',
      floorId: off.floorId,
      zoneId: 'Z05',
      sectionId: null,
      moduleId: null,
      worldPos: off.pos,
      nearestWalkNodeId: off.nodeId,
      reachablePedestrian: true,
      unreachableReason: null,
      inspectKind: 'office',
      inspectId: off.id,
      manufacturer: null,
      modelCode: 'Z05-ADMIN',
      dimensionsLabel: `${masterFacility.assumptions.eastAdminWidthFt} ft wing`,
      capacityLabel: 'Personnel Access Open',
      specsSummary: 'Connected directly via East Personnel Elevator TRD-PERS-ELEV-E',
    });
  }

  return items;
}

export function searchFacilityLocations(
  items: readonly WalkSearchItem[],
  query: string,
  category?: WalkSearchCategory | 'all',
  limit = 40
): readonly WalkSearchItem[] {
  const q = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (category && category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.id.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      (item.moduleId?.toLowerCase().includes(q) ?? false) ||
      item.zoneId.toLowerCase().includes(q)
    );
  });

  if (q) {
    filtered.sort((a, b) => {
      const aExact = a.id.toLowerCase() === q ? 0 : a.id.toLowerCase().startsWith(q) ? 1 : 2;
      const bExact = b.id.toLowerCase() === q ? 0 : b.id.toLowerCase().startsWith(q) ? 1 : 2;
      return aExact - bExact;
    });
  }

  return filtered.slice(0, limit);
}
