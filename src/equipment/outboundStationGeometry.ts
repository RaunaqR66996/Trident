import type { RackLabelInstanceSpec, StorageRackModel } from './storageRackTypes';
import type {
  OutboundNavNodeSpec,
  OutboundPrimitiveSpec,
  OutboundStationKey,
  OutboundStationLodGeometry,
  OutboundStationParams,
} from './outboundStationTypes';

const HALF_PI = Math.PI / 2;

/**
 * Generates original 3-tier parametric geometry for L00 Pallet Outbound,
 * L01 Case Picking, and L02 Each Picking fulfillment stations.
 *
 * Coordinate convention (Y = 0 finished concrete floor):
 * - Z = 0: Safety guarding / light-curtain line dividing operator zone & robot aisle
 * - Z in [0, +operatorZoneDepthFt]: Operator Circulation, Put/Pack, Wrapper & Exception Zone
 * - Z in [-robotAisleWidthFt, 0]: Single-lane Robot Travel & Presentation Aisle (center robotLaneZ)
 */
export function buildOutboundStationGeometry(
  key: OutboundStationKey,
  params: OutboundStationParams,
  pairedRack: StorageRackModel,
  navPositions: readonly OutboundNavNodeSpec[],
  robotLaneZ: number,
): {
  geometry: OutboundStationLodGeometry;
  counts: { far: number; medium: number; close: number };
} {
  const isPallet = key === 'pallet_outbound';
  const isCase = key === 'case_picking';
  const isEach = key === 'each_picking';

  const laneZ = robotLaneZ;
  const rackW = pairedRack.params.widthFt;
  const rackD = pairedRack.params.depthFt;

  const opZ = 2.4;
  const wsX = -3.8;
  const dockWinX = 0;
  const excX = -8.4;
  const excZ = 3.2;
  const andonX = -5.6;
  const andonZ = 0.45;
  const andonPoleH = 8.8;

  // Level-specific layout X anchors
  const wrapperX = isPallet ? 9.2 : isCase ? 9.0 : 9.2;
  const buildOrInspectX = isPallet ? 4.4 : isCase ? 4.4 : 5.4; // L00 Inspect / L01 Mixed Build / L02 Packing
  const convStartX = isCase ? 11.6 : 8.2;
  const convEndX = convStartX + params.conveyorLengthFt;
  const convMidX = (convStartX + convEndX) / 2;
  const convDeckY = 2.65;

  const approachNode = navPositions.find((n) => n.role === 'approach');
  const departureNode = navPositions.find((n) => n.role === 'departure');
  const presentationNode = navPositions.find((n) => n.role === 'presentation');

  // Put-wall / Pick-to-light positions for L02 Each Picking
  const ptlPositions: [number, number, number][] = [];
  if (isEach) {
    const cols = Math.min(4, Math.max(2, Math.ceil(params.putWallCubbies / 3)));
    const rows = 3;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const px = -1.65 + (c + 0.5) * (3.3 / cols);
        const py = 2.35 + r * 1.15;
        ptlPositions.push([px, py, opZ - 0.58]);
      }
    }
  }

  // =========================================================================
  // FAR LOD: spatial zones, primary workstation & handling equipment blockouts
  // =========================================================================
  const far: OutboundPrimitiveSpec[] = [
    // Operator circulation floor pad
    {
      shape: 'box',
      role: 'operatorFloor',
      pos: [0, 0.015, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [Math.min(params.stationWidthFt - 2, 32), 0.03, Math.max(4.0, params.operatorZoneDepthFt - 0.5)],
    },
    // Exception handling amber floor zone
    {
      shape: 'box',
      role: 'exceptionAmber',
      pos: [excX, 0.025, excZ],
      scale: [3.6, 0.04, 3.6],
    },
    // Safety barriers flanking central presentation transfer window at Z = 0
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-rackW / 2 - 4.4, 1.8, 0],
      scale: [7.6, 3.6, 0.24],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [rackW / 2 + 4.4, 1.8, 0],
      scale: [7.6, 3.6, 0.24],
    },
    // Operator workstation blockout
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [wsX, 1.65, opZ],
      scale: [3.2, 3.3, 2.2],
    },
    // Status indicator Andon pole
    {
      shape: 'cylinder',
      role: 'andonPole',
      pos: [andonX, andonPoleH / 2, andonZ],
      scale: [0.22, andonPoleH, 0.22],
    },
  ];

  if (isPallet) {
    far.push(
      { shape: 'box', role: 'conveyorFrame', pos: [dockWinX, 0.22, 1.9], scale: [3.8, 0.44, 2.5] },
      { shape: 'box', role: 'worktopSlate', pos: [buildOrInspectX, 0.2, opZ], scale: [3.8, 0.4, 3.8] },
      { shape: 'cylinder', role: 'wrapperSteel', pos: [wrapperX, 0.16, opZ], scale: [4.6, 0.32, 4.6] },
      { shape: 'box', role: 'wrapperSteel', pos: [wrapperX + 2.4, 4.4, opZ], scale: [0.55, 8.8, 0.55] },
      { shape: 'box', role: 'worktopSlate', pos: [14.4, 0.12, opZ], scale: [4.2, 0.24, 4.0] },
    );
  } else if (isCase) {
    far.push(
      { shape: 'box', role: 'worktopSlate', pos: [dockWinX, 1.4, 1.9], scale: [3.4, 2.8, 2.2] },
      { shape: 'box', role: 'worktopSlate', pos: [buildOrInspectX, 0.22, opZ], scale: [3.8, 0.44, 3.8] },
      { shape: 'cylinder', role: 'wrapperSteel', pos: [wrapperX, 0.16, opZ], scale: [4.5, 0.32, 4.5] },
      { shape: 'box', role: 'wrapperSteel', pos: [wrapperX + 2.3, 4.3, opZ], scale: [0.55, 8.6, 0.55] },
      { shape: 'box', role: 'conveyorFrame', pos: [convMidX, convDeckY - 0.1, opZ], scale: [params.conveyorLengthFt, 0.45, 2.8] },
    );
  } else {
    far.push(
      { shape: 'box', role: 'putWallFrame', pos: [dockWinX, 3.1, opZ - 0.1], scale: [3.8, 6.2, 1.3] },
      { shape: 'box', role: 'worktopSlate', pos: [buildOrInspectX, 1.5, opZ], scale: [3.6, 3.0, 2.8] },
      { shape: 'box', role: 'conveyorFrame', pos: [convMidX, convDeckY - 0.1, opZ], scale: [params.conveyorLengthFt, 0.4, 2.4] },
      { shape: 'box', role: 'conveyorFrame', pos: [0, 2.4, opZ + 2.1], scale: [4.4, 0.35, 1.4] },
    );
  }

  // =========================================================================
  // MEDIUM LOD: adds workstation monitor, scanners, barriers, dock rails, E-stops, subsystems
  // =========================================================================
  const medium: OutboundPrimitiveSpec[] = [
    // Operator safe circulation pad + border stripes
    {
      shape: 'box',
      role: 'operatorFloor',
      pos: [0, 0.015, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [Math.min(params.stationWidthFt - 2, 34), 0.03, Math.max(4.0, params.operatorZoneDepthFt - 0.4)],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-15.5, 0.05, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [0.22, 0.1, Math.max(4.0, params.operatorZoneDepthFt - 0.4)],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [15.5, 0.05, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [0.22, 0.1, Math.max(4.0, params.operatorZoneDepthFt - 0.4)],
    },
    // Exception handling spur bay (marked floor + reject table)
    {
      shape: 'box',
      role: 'exceptionAmber',
      pos: [excX, 0.028, excZ],
      scale: [3.6, 0.04, 3.6],
    },
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [excX, 1.4, excZ],
      scale: [2.6, 2.8, 2.2],
    },
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [excX, 2.88, excZ],
      scale: [2.75, 0.16, 2.35],
    },
    // Safety barriers along Z = 0 + transfer window light curtain towers
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-rackW / 2 - 0.55, 2.2, 0],
      scale: [0.35, 4.4, 0.35],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [rackW / 2 + 0.55, 2.2, 0],
      scale: [0.35, 4.4, 0.35],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-rackW / 2 - 4.8, 1.9, 0],
      scale: [8.2, 0.2, 0.18],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-rackW / 2 - 4.8, 3.3, 0],
      scale: [8.2, 0.2, 0.18],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [rackW / 2 + 4.8, 1.9, 0],
      scale: [8.2, 0.2, 0.18],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [rackW / 2 + 4.8, 3.3, 0],
      scale: [8.2, 0.2, 0.18],
    },
    ...[-rackW / 2 - 8.7, -rackW / 2 - 4.5, rackW / 2 + 4.5, rackW / 2 + 8.7].map(
      (bx): OutboundPrimitiveSpec => ({
        shape: 'box',
        role: 'safetyYellow',
        pos: [bx, 1.85, 0],
        scale: [0.28, 3.7, 0.28],
      }),
    ),
    // Rack presentation docking guide rails centered on robotLaneZ
    {
      shape: 'box',
      role: 'dockRail',
      pos: [-rackW / 2 - 0.35, 0.12, laneZ],
      scale: [0.22, 0.24, rackD + 1.4],
    },
    {
      shape: 'box',
      role: 'dockRail',
      pos: [rackW / 2 + 0.35, 0.12, laneZ],
      scale: [0.22, 0.24, rackD + 1.4],
    },
    // Operator workstation desk + articulating industrial monitor
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [wsX, 3.15, opZ],
      scale: [3.6, 0.18, 2.3],
    },
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [wsX - 1.55, 1.55, opZ],
      scale: [0.22, 3.1, 2.0],
    },
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [wsX + 1.55, 1.55, opZ],
      scale: [0.22, 3.1, 2.0],
    },
    {
      shape: 'cylinder',
      role: 'workstationSteel',
      pos: [wsX + 0.4, 3.85, opZ - 0.6],
      scale: [0.18, 1.25, 0.18],
    },
    {
      shape: 'box',
      role: 'monitorBezel',
      pos: [wsX + 0.4, 4.65, opZ - 0.5],
      scale: [1.65, 1.15, 0.14],
      rot: [-0.26, 0.12, 0],
    },
    {
      shape: 'box',
      role: 'monitorGlow',
      pos: [wsX + 0.4, 4.65, opZ - 0.42],
      scale: [1.45, 0.94, 0.04],
      rot: [-0.26, 0.12, 0],
    },
    // Overhead barcode scanner mast & scan head
    {
      shape: 'cylinder',
      role: 'workstationSteel',
      pos: [dockWinX - 1.9, 2.8, 1.15],
      scale: [0.16, 5.6, 0.16],
    },
    {
      shape: 'box',
      role: 'scannerHousing',
      pos: [dockWinX - 1.3, 5.55, 1.15],
      scale: [1.3, 0.24, 0.36],
    },
    {
      shape: 'box',
      role: 'scannerLaser',
      pos: [dockWinX - 0.9, 5.38, 1.15],
      scale: [0.42, 0.08, 0.2],
    },
    // Dual Emergency Stop controls
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [wsX + 1.6, 3.3, opZ + 0.92],
      scale: [0.34, 0.12, 0.34],
    },
    {
      shape: 'cylinder',
      role: 'estopRed',
      pos: [wsX + 1.6, 3.42, opZ + 0.92],
      scale: [0.18, 0.14, 0.18],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [rackW / 2 + 0.55, 3.4, 0.25],
      scale: [0.32, 0.34, 0.16],
    },
    {
      shape: 'cylinder',
      role: 'estopRed',
      pos: [rackW / 2 + 0.55, 3.4, 0.38],
      scale: [0.18, 0.14, 0.18],
      rot: [HALF_PI, 0, 0],
    },
    // Andon Status Indicator mast
    {
      shape: 'cylinder',
      role: 'workstationSteel',
      pos: [andonX, 0.25, andonZ],
      scale: [0.65, 0.5, 0.65],
    },
    {
      shape: 'cylinder',
      role: 'andonPole',
      pos: [andonX, andonPoleH / 2, andonZ],
      scale: [0.2, andonPoleH, 0.2],
    },
  ];

  if (isPallet) {
    medium.push(
      // L00 Robot Handover roller deck
      { shape: 'box', role: 'conveyorFrame', pos: [dockWinX, 0.24, 1.9], scale: [3.8, 0.48, 2.6] },
      // L00 Full-pallet delivery & inspection platform
      { shape: 'box', role: 'dockRail', pos: [buildOrInspectX, 0.22, opZ], scale: [3.8, 0.44, 3.8] },
      { shape: 'box', role: 'worktopSlate', pos: [buildOrInspectX, 0.46, opZ], scale: [3.6, 0.08, 3.6] },
      // L00 Rotary pallet stretch wrapper turntable & film carriage tower
      { shape: 'cylinder', role: 'wrapperSteel', pos: [wrapperX, 0.18, opZ], scale: [4.8, 0.36, 4.8] },
      { shape: 'box', role: 'wrapperSteel', pos: [wrapperX + 2.55, 4.5, opZ], scale: [0.6, 9.0, 0.65] },
      { shape: 'box', role: 'wrapperFilm', pos: [wrapperX + 2.15, 3.2, opZ], scale: [0.42, 2.2, 0.8] },
      // L00 Outbound shipment staging lane
      { shape: 'box', role: 'worktopSlate', pos: [14.6, 0.08, opZ], scale: [4.4, 0.16, 4.2] },
    );
  } else if (isCase) {
    medium.push(
      // L01 Case handling ergonomic roller transfer table at dock window
      { shape: 'box', role: 'workstationSteel', pos: [dockWinX, 1.35, 1.9], scale: [3.4, 2.7, 2.1] },
      { shape: 'box', role: 'conveyorFrame', pos: [dockWinX, 2.75, 1.9], scale: [3.6, 0.22, 2.3] },
      // L01 Mixed-pallet build position (ergonomic low-profile pallet deck)
      { shape: 'box', role: 'dockRail', pos: [buildOrInspectX, 0.22, opZ], scale: [3.8, 0.44, 3.8] },
      // L01 Rotary pallet wrapping interface
      { shape: 'cylinder', role: 'wrapperSteel', pos: [wrapperX, 0.18, opZ], scale: [4.6, 0.36, 4.6] },
      { shape: 'box', role: 'wrapperSteel', pos: [wrapperX + 2.45, 4.4, opZ], scale: [0.58, 8.8, 0.6] },
      { shape: 'box', role: 'wrapperFilm', pos: [wrapperX + 2.05, 3.1, opZ], scale: [0.38, 2.1, 0.78] },
      // L01 Outbound powered roller conveyor connection
      { shape: 'box', role: 'conveyorFrame', pos: [convMidX, convDeckY, opZ - 1.35], scale: [params.conveyorLengthFt, 0.4, 0.18] },
      { shape: 'box', role: 'conveyorFrame', pos: [convMidX, convDeckY, opZ + 1.35], scale: [params.conveyorLengthFt, 0.4, 0.18] },
      { shape: 'box', role: 'workstationSteel', pos: [convStartX + 0.6, convDeckY / 2, opZ], scale: [0.24, convDeckY, 2.6] },
      { shape: 'box', role: 'workstationSteel', pos: [convEndX - 0.6, convDeckY / 2, opZ], scale: [0.24, convDeckY, 2.6] },
    );
  } else {
    medium.push(
      // L02 Multi-tier Order Consolidation Put-Wall frame
      { shape: 'box', role: 'putWallFrame', pos: [-1.8, 3.1, opZ - 0.1], scale: [0.2, 6.2, 1.3] },
      { shape: 'box', role: 'putWallFrame', pos: [1.8, 3.1, opZ - 0.1], scale: [0.2, 6.2, 1.3] },
      { shape: 'box', role: 'putWallFrame', pos: [0, 1.4, opZ - 0.1], scale: [3.6, 0.16, 1.3] },
      { shape: 'box', role: 'putWallFrame', pos: [0, 2.6, opZ - 0.1], scale: [3.6, 0.16, 1.3] },
      { shape: 'box', role: 'putWallFrame', pos: [0, 3.8, opZ - 0.1], scale: [3.6, 0.16, 1.3] },
      { shape: 'box', role: 'putWallFrame', pos: [0, 5.0, opZ - 0.1], scale: [3.6, 0.16, 1.3] },
      // L02 Tote handling gravity roller lane behind put-wall
      { shape: 'box', role: 'conveyorFrame', pos: [0, 2.35, opZ + 2.0], scale: [4.6, 0.35, 1.35] },
      { shape: 'box', role: 'workstationSteel', pos: [-2.0, 1.15, opZ + 2.0], scale: [0.22, 2.3, 1.15] },
      { shape: 'box', role: 'workstationSteel', pos: [2.0, 1.15, opZ + 2.0], scale: [0.22, 2.3, 1.15] },
      // L02 Packing station interface bench & overhead carton shelf
      { shape: 'box', role: 'workstationSteel', pos: [buildOrInspectX, 1.45, opZ], scale: [3.4, 2.9, 2.5] },
      { shape: 'box', role: 'worktopSlate', pos: [buildOrInspectX, 2.98, opZ], scale: [3.6, 0.18, 2.7] },
      { shape: 'box', role: 'workstationSteel', pos: [buildOrInspectX, 4.95, opZ - 0.8], scale: [3.4, 0.25, 0.9] },
      // L02 Outbound parcel belt conveyor interface
      { shape: 'box', role: 'conveyorFrame', pos: [convMidX, convDeckY - 0.1, opZ], scale: [params.conveyorLengthFt, 0.38, 2.4] },
      { shape: 'box', role: 'conveyorBelt', pos: [convMidX, convDeckY + 0.12, opZ], scale: [params.conveyorLengthFt - 0.2, 0.08, 2.05] },
      { shape: 'box', role: 'workstationSteel', pos: [convStartX + 0.6, convDeckY / 2, opZ], scale: [0.24, convDeckY, 2.1] },
      { shape: 'box', role: 'workstationSteel', pos: [convEndX - 0.6, convDeckY / 2, opZ], scale: [0.24, convDeckY, 2.1] },
    );
  }

  // =========================================================================
  // CLOSE LOD: fine rollers, safety mesh, PTL bars, consolidation bins, exception totes, staged props
  // =========================================================================
  const close: OutboundPrimitiveSpec[] = [
    ...medium,
    // Wire mesh safety panels & optical light curtain strips at Z = 0
    { shape: 'box', role: 'barrierMesh', pos: [-rackW / 2 - 4.8, 2.05, 0], scale: [7.9, 3.1, 0.05] },
    { shape: 'box', role: 'barrierMesh', pos: [rackW / 2 + 4.8, 2.05, 0], scale: [7.9, 3.1, 0.05] },
    { shape: 'box', role: 'scannerLaser', pos: [-rackW / 2 - 0.38, 2.4, 0], scale: [0.06, 4.0, 0.08] },
    { shape: 'box', role: 'scannerLaser', pos: [rackW / 2 + 0.38, 2.4, 0], scale: [0.06, 4.0, 0.08] },
    // Exception handling hold tote / carton prop
    { shape: 'box', role: 'toteTeal', pos: [excX - 0.55, 3.35, excZ], scale: [1.1, 0.78, 1.05] },
    { shape: 'box', role: 'corrugatedCase', pos: [excX + 0.65, 3.4, excZ], scale: [1.0, 0.88, 1.0] },
    // Dock wheel stops flanking rack presentation point
    { shape: 'box', role: 'safetyYellow', pos: [-rackW / 2 - 0.35, 0.16, laneZ + rackD / 2 + 0.65], scale: [0.32, 0.32, 0.32] },
    { shape: 'box', role: 'safetyYellow', pos: [rackW / 2 + 0.35, 0.16, laneZ + rackD / 2 + 0.65], scale: [0.32, 0.32, 0.32] },
    // Workstation keyboard & wireless barcode cradle
    { shape: 'box', role: 'worktopSlate', pos: [wsX + 0.4, 3.28, opZ + 0.42], scale: [1.35, 0.06, 0.5] },
    { shape: 'box', role: 'monitorBezel', pos: [wsX - 0.85, 3.45, opZ - 0.35], scale: [0.82, 0.4, 0.8] },
  ];

  if (isPallet) {
    // Handover deck rollers + staged wrapped outbound shipment pallet
    for (let i = 0; i < 6; i += 1) {
      close.push({
        shape: 'cylinder',
        role: 'conveyorRoller',
        pos: [dockWinX, 0.5, 0.9 + i * 0.4],
        scale: [0.16, 3.4, 0.16],
        rot: [0, 0, HALF_PI],
      });
    }
    close.push(
      { shape: 'box', role: 'palletWood', pos: [14.6, 0.3, opZ], scale: [3.3, 0.28, 3.3] },
      { shape: 'box', role: 'corrugatedCase', pos: [14.6, 1.7, opZ], scale: [2.9, 2.5, 2.9] },
      { shape: 'box', role: 'stretchWrap', pos: [14.6, 1.7, opZ], scale: [3.02, 2.4, 3.02] },
    );
  } else if (isCase) {
    const rollerCount = Math.max(4, Math.floor(params.conveyorLengthFt * 1.15));
    for (let i = 0; i < rollerCount; i += 1) {
      const rx = convStartX + ((i + 0.5) / rollerCount) * params.conveyorLengthFt;
      close.push({
        shape: 'cylinder',
        role: 'conveyorRoller',
        pos: [rx, convDeckY + 0.08, opZ],
        scale: [0.2, 2.55, 0.2],
        rot: [HALF_PI, 0, 0],
      });
    }
    // Mixed-pallet partial build layers on mixed-pallet build deck
    close.push(
      { shape: 'box', role: 'palletWood', pos: [buildOrInspectX, 0.58, opZ], scale: [3.2, 0.28, 3.1] },
      { shape: 'box', role: 'corrugatedCase', pos: [buildOrInspectX - 0.7, 1.25, opZ - 0.65], scale: [1.3, 1.05, 1.25] },
      { shape: 'box', role: 'corrugatedCase', pos: [buildOrInspectX + 0.7, 1.25, opZ + 0.6], scale: [1.35, 1.05, 1.3] },
    );
  } else {
    // L02 Pick-to-Light indicators & Order Consolidation totes/bins inside Put-Wall + Packing props
    const cols = Math.min(4, Math.max(2, Math.ceil(params.putWallCubbies / 3)));
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const bx = -1.65 + (c + 0.5) * (3.3 / cols);
        const by = 1.85 + r * 1.2;
        close.push(
          { shape: 'box', role: c % 2 === 0 ? 'toteBlue' : 'toteTeal', pos: [bx, by, opZ - 0.1], scale: [0.72, 0.68, 1.1] },
          { shape: 'box', role: 'ptlLightbar', pos: [bx, by + 0.48, opZ - 0.58], scale: [0.55, 0.14, 0.08] },
        );
      }
    }
    // Tote handling rollers + packing parcel cartons + belt side rails
    close.push(
      { shape: 'box', role: 'toteBlue', pos: [-1.1, 2.8, opZ + 2.0], scale: [1.2, 0.65, 1.0] },
      { shape: 'box', role: 'toteTeal', pos: [1.1, 2.8, opZ + 2.0], scale: [1.2, 0.65, 1.0] },
      { shape: 'box', role: 'corrugatedCase', pos: [buildOrInspectX, 3.45, opZ], scale: [1.35, 0.78, 1.1] },
      { shape: 'box', role: 'monitorBezel', pos: [buildOrInspectX - 1.15, 3.35, opZ - 0.6], scale: [0.65, 0.55, 0.65] },
    );
  }

  // Close-LOD Station ID, Exception Tag & Single-Lane Barcode Labels
  const labelsClose: RackLabelInstanceSpec[] = [
    {
      code: params.stationId,
      pos: [wsX, 5.85, opZ],
      scale: [3.2, 0.58],
      rotY: 0,
    },
    {
      code: `${params.stationId}-EXC`,
      pos: [excX, 3.65, excZ - 1.0],
      scale: [2.0, 0.4],
      rotY: 0,
    },
    ...navPositions.map(
      (n): RackLabelInstanceSpec => ({
        code: n.code,
        pos: [n.pos[0], 0.04, n.pos[2] - 1.45],
        scale: [1.55, 0.34],
        rotY: 0,
      }),
    ),
  ];

  return {
    geometry: {
      far,
      medium,
      close,
      labelsClose,
      andonTopPos: [andonX, andonPoleH + 0.35, andonZ],
      presentationPos: presentationNode?.pos ?? [0, 0, laneZ],
      approachPos: approachNode?.pos ?? [-16, 0, laneZ],
      departurePos: departureNode?.pos ?? [8.5, 0, laneZ],
      wrapperCenterPos: [wrapperX, 0.45, opZ],
      pickTargetPos: isPallet
        ? [wrapperX, 0.45, opZ]
        : isCase
          ? [buildOrInspectX, 0.55, opZ]
          : [dockWinX, 2.6, opZ],
      conveyorStartPos: [isCase ? convStartX : isEach ? convStartX : 4.4, isPallet ? 0.5 : convDeckY + 0.25, opZ],
      conveyorEndPos: [isPallet ? 14.6 : convEndX - 0.6, isPallet ? 0.45 : convDeckY + 0.25, opZ],
      ptlPositions,
    },
    counts: {
      far: far.length,
      medium: medium.length,
      close: close.length,
    },
  };
}
