import type { AmrRobotModel } from './amrRobotTypes';
import type { RackLabelInstanceSpec } from './storageRackTypes';
import type {
  ChargingMaintenanceKey,
  ChargingMaintenanceLodGeometry,
  ChargingMaintenanceParams,
  ChargingNavNodeSpec,
  ChargingPrimitiveSpec,
} from './chargingMaintenanceTypes';

const HALF_PI = Math.PI / 2;

/**
 * Generates original 3-tier parametric LOD geometry across all six
 * Stage 04.5 charging, maintenance, recovery, parking, and diagnostic models.
 *
 * Coordinate convention (Y = 0 concrete slab surface):
 * - highwayCenterZ = queueLaneZ - highwayOffsetFt (Main highway, strictly separated)
 * - queueLaneZ = -4.6 ft (Dedicated off-highway APP / Q01..QN / DEP corridor)
 * - dockRowZ = -pairedAmr.depth * 0.48 + 0.08 (Robot center at contact mating)
 * - Equipment housings / workbenches / power cabinets sit at Z >= +0.1 ft
 */
export function buildChargingMaintenanceGeometry(
  key: ChargingMaintenanceKey,
  params: ChargingMaintenanceParams,
  pairedAmr: AmrRobotModel,
  navPositions: readonly ChargingNavNodeSpec[],
  zoneWidthFt: number,
  queueLaneZ: number,
  dockRowZ: number,
): {
  geometry: ChargingMaintenanceLodGeometry;
  counts: { far: number; medium: number; close: number };
} {
  const dockNodes = navPositions.filter((n) => n.role === 'dock');
  const appNode = navPositions.find((n) => n.role === 'approach');
  const firstQueueNode = navPositions.find((n) => n.role === 'queue');
  const depNode = navPositions.find((n) => n.role === 'departure');

  const contactHeightFt = Math.round((pairedAmr.params.groundClearanceFt + 0.16) * 100) / 100;
  const dockWallZ = 0.72; // charger cabinet centerline behind Z=0 contact line
  const isChargingKey = key === 'auto_charging_dock' || key === 'multi_charging_zone';
  const isMaintKey = key === 'robot_maintenance_bay';
  const isRecoveryKey = key === 'robot_recovery_staging';
  const isParkingKey = key === 'offline_robot_parking';
  const isDiagKey = key === 'engineering_diagnostic_ws';

  const statusLedPositions: [number, number, number][] = [];
  const spareParkingPositions: [number, number, number][] = [];

  const far: ChargingPrimitiveSpec[] = [];
  const medium: ChargingPrimitiveSpec[] = [];
  const close: ChargingPrimitiveSpec[] = [];

  // Perimeter rear maintenance / operator safe access path along Z = +5.6 ft
  const accessPadScale: [number, number, number] = [Math.max(12, zoneWidthFt - 4), 0.025, 3.2];
  far.push({
    shape: 'box',
    role: 'accessPathGreen',
    pos: [0, 0.015, 5.4],
    scale: accessPadScale,
  });
  medium.push({
    shape: 'box',
    role: 'accessPathGreen',
    pos: [0, 0.015, 5.4],
    scale: accessPadScale,
  });

  if (isChargingKey) {
    // Power infrastructure main switchgear / rectifier transformer cabinet on left end
    const pwrX = -zoneWidthFt / 2 + 2.4;
    far.push(
      { shape: 'box', role: 'powerCabinet', pos: [pwrX, 3.1, 2.2], scale: [2.4, 6.2, 2.0] },
      { shape: 'box', role: 'safetyYellow', pos: [pwrX, 1.4, 0.45], scale: [2.6, 2.8, 0.25] },
    );
    medium.push(
      { shape: 'box', role: 'powerCabinet', pos: [pwrX, 3.1, 2.2], scale: [2.4, 6.2, 2.0] },
      { shape: 'box', role: 'chargerAccent', pos: [pwrX, 4.4, 1.18], scale: [1.9, 1.4, 0.06] },
      { shape: 'box', role: 'safetyYellow', pos: [pwrX - 1.45, 1.6, 0.3], scale: [0.28, 3.2, 0.28] },
      { shape: 'box', role: 'safetyYellow', pos: [pwrX + 1.45, 1.6, 0.3], scale: [0.28, 3.2, 0.28] },
      // Overhead DC busway tray linking power cabinet across all charger housings
      {
        shape: 'box',
        role: 'conduitSteel',
        pos: [0, 6.5, dockWallZ + 0.3],
        scale: [Math.max(6, zoneWidthFt - 5), 0.26, 0.48],
      },
      // Main E-Stop post
      { shape: 'box', role: 'safetyYellow', pos: [pwrX + 1.65, 3.2, 0.95], scale: [0.32, 0.32, 0.22] },
      {
        shape: 'cylinder',
        role: 'estopRed',
        pos: [pwrX + 1.65, 3.2, 0.8],
        scale: [0.18, 0.14, 0.18],
        rot: [HALF_PI, 0, 0],
      },
    );
    close.push(
      // Vertical steel feeder conduits & transformer cooling fins
      { shape: 'cylinder', role: 'conduitSteel', pos: [pwrX + 0.5, 4.8, 1.4], scale: [0.16, 3.4, 0.16] },
      { shape: 'cylinder', role: 'conduitSteel', pos: [pwrX - 0.5, 4.8, 1.4], scale: [0.16, 3.4, 0.16] },
      { shape: 'box', role: 'monitorGlow', pos: [pwrX, 4.4, 1.14], scale: [0.7, 0.5, 0.03] },
    );

    // Individual Charger Docks (scaled by chargerQuantity & distributed vs consolidated spacing)
    for (let i = 0; i < dockNodes.length; i += 1) {
      const dx = dockNodes[i].pos[0];
      statusLedPositions.push([dx, 4.75, dockWallZ - 0.1]);
      if (i > 0) {
        spareParkingPositions.push([dx, 0, dockRowZ]);
      }

      far.push({
        shape: 'box',
        role: 'chargerHousing',
        pos: [dx, 2.25, dockWallZ],
        scale: [1.95, 4.5, 1.15],
      });

      medium.push(
        // Equipment housing cabinet + accent front shroud
        { shape: 'box', role: 'chargerHousing', pos: [dx, 2.25, dockWallZ], scale: [1.95, 4.5, 1.15] },
        { shape: 'box', role: 'chargerAccent', pos: [dx, 3.3, dockWallZ - 0.59], scale: [1.45, 1.1, 0.06] },
        // Charging contact insulator carrier + dual copper bus paddles at exact AMR contactHeightFt
        { shape: 'box', role: 'insulatorDark', pos: [dx, contactHeightFt, 0.14], scale: [0.82, 0.24, 0.18] },
        { shape: 'box', role: 'copperContact', pos: [dx - 0.22, contactHeightFt, 0.04], scale: [0.18, 0.12, 0.08] },
        { shape: 'box', role: 'copperContact', pos: [dx + 0.22, contactHeightFt, 0.04], scale: [0.18, 0.12, 0.08] },
        // Flanking steel dock guide rails
        { shape: 'box', role: 'dockRail', pos: [dx - pairedAmr.params.widthFt / 2 - 0.28, 0.12, dockRowZ], scale: [0.18, 0.24, pairedAmr.params.depthFt + 0.6] },
        { shape: 'box', role: 'dockRail', pos: [dx + pairedAmr.params.widthFt / 2 + 0.28, 0.12, dockRowZ], scale: [0.18, 0.24, pairedAmr.params.depthFt + 0.6] },
        // Conduit drop from busway into each charger
        { shape: 'cylinder', role: 'conduitSteel', pos: [dx, 5.5, dockWallZ + 0.3], scale: [0.12, 2.0, 0.12] },
      );

      close.push(
        // Louvered cooling vents, spring contact plungers & wheel chock bump stop
        { shape: 'box', role: 'insulatorDark', pos: [dx, 1.6, dockWallZ - 0.59], scale: [1.3, 0.65, 0.04] },
        { shape: 'cylinder', role: 'copperContact', pos: [dx - 0.22, contactHeightFt, 0.08], scale: [0.09, 0.12, 0.09], rot: [HALF_PI, 0, 0] },
        { shape: 'cylinder', role: 'copperContact', pos: [dx + 0.22, contactHeightFt, 0.08], scale: [0.09, 0.12, 0.09], rot: [HALF_PI, 0, 0] },
        { shape: 'box', role: 'safetyYellow', pos: [dx - 0.9, 0.15, 0.18], scale: [0.24, 0.3, 0.22] },
        { shape: 'box', role: 'safetyYellow', pos: [dx + 0.9, 0.15, 0.18], scale: [0.24, 0.3, 0.22] },
        { shape: 'box', role: 'monitorGlow', pos: [dx, 3.45, dockWallZ - 0.63], scale: [0.68, 0.42, 0.02] },
      );
    }
  } else if (isMaintKey || isDiagKey) {
    // Maintenance Workstation or Engineering Diagnostic Workstation
    for (let i = 0; i < dockNodes.length; i += 1) {
      const bx = dockNodes[i].pos[0];
      statusLedPositions.push([bx, 5.8, 1.2]);
      if (i > 0) spareParkingPositions.push([bx, 0, dockRowZ]);

      far.push(
        { shape: 'box', role: 'workbenchSteel', pos: [bx, 1.6, 2.3], scale: [4.2, 3.2, 2.2] },
        { shape: 'box', role: 'toolCabinetRed', pos: [bx + 3.1, 1.8, 2.3], scale: [1.8, 3.6, 1.8] },
        { shape: 'box', role: 'partsShelfSteel', pos: [bx - 3.2, 3.2, 2.3], scale: [2.2, 6.4, 1.6] },
      );

      medium.push(
        // Heavy ESD Service Workbench & Steel Frame
        { shape: 'box', role: 'worktopEsd', pos: [bx, 3.05, 2.3], scale: [4.4, 0.16, 2.4] },
        { shape: 'box', role: 'workbenchSteel', pos: [bx - 1.95, 1.5, 2.3], scale: [0.24, 3.0, 2.1] },
        { shape: 'box', role: 'workbenchSteel', pos: [bx + 1.95, 1.5, 2.3], scale: [0.24, 3.0, 2.1] },
        // Diagnostic Monitor(s) on articulating risers (triple on Engineering Diag, dual on Maint)
        { shape: 'cylinder', role: 'workbenchSteel', pos: [bx, 3.7, 1.55], scale: [0.16, 1.15, 0.16] },
        { shape: 'box', role: 'monitorBezel', pos: [bx, 4.45, 1.6], scale: [isDiagKey ? 3.2 : 2.1, 1.15, 0.14] },
        { shape: 'box', role: 'monitorGlow', pos: [bx, 4.45, 1.68], scale: [isDiagKey ? 2.9 : 1.9, 0.94, 0.03] },
        // Rolling Tool Cabinet (multi-drawer visual)
        { shape: 'box', role: 'toolCabinetRed', pos: [bx + 3.1, 1.75, 2.3], scale: [1.8, 3.5, 1.8] },
        // Component Storage Shelving Uprights & Shelves
        { shape: 'box', role: 'partsShelfSteel', pos: [bx - 4.1, 3.2, 2.3], scale: [0.18, 6.4, 1.6] },
        { shape: 'box', role: 'partsShelfSteel', pos: [bx - 2.3, 3.2, 2.3], scale: [0.18, 6.4, 1.6] },
        { shape: 'box', role: 'partsShelfSteel', pos: [bx - 3.2, 1.8, 2.3], scale: [1.8, 0.14, 1.6] },
        { shape: 'box', role: 'partsShelfSteel', pos: [bx - 3.2, 3.5, 2.3], scale: [1.8, 0.14, 1.6] },
        { shape: 'box', role: 'partsShelfSteel', pos: [bx - 3.2, 5.2, 2.3], scale: [1.8, 0.14, 1.6] },
        // Docking bay wheel-guides & safety bollards
        { shape: 'box', role: 'dockRail', pos: [bx - pairedAmr.params.widthFt / 2 - 0.35, 0.12, dockRowZ], scale: [0.2, 0.24, pairedAmr.params.depthFt + 0.8] },
        { shape: 'box', role: 'dockRail', pos: [bx + pairedAmr.params.widthFt / 2 + 0.35, 0.12, dockRowZ], scale: [0.2, 0.24, pairedAmr.params.depthFt + 0.8] },
        // Trickle maintenance charger contact block
        { shape: 'box', role: 'insulatorDark', pos: [bx, contactHeightFt, 0.14], scale: [0.76, 0.22, 0.16] },
        { shape: 'box', role: 'copperContact', pos: [bx - 0.2, contactHeightFt, 0.05], scale: [0.16, 0.1, 0.08] },
        { shape: 'box', role: 'copperContact', pos: [bx + 0.2, contactHeightFt, 0.05], scale: [0.16, 0.1, 0.08] },
        // E-stop button
        { shape: 'box', role: 'safetyYellow', pos: [bx + 1.9, 3.2, 3.25], scale: [0.32, 0.12, 0.32] },
        { shape: 'cylinder', role: 'estopRed', pos: [bx + 1.9, 3.32, 3.25], scale: [0.18, 0.14, 0.18] },
      );

      if (isDiagKey) {
        // Telemetry server cabinet & optical floor LiDAR/barcode calibration fixture
        medium.push(
          { shape: 'box', role: 'powerCabinet', pos: [bx + 5.2, 3.2, 2.3], scale: [1.8, 6.4, 2.2] },
          { shape: 'box', role: 'calibrationTarget', pos: [bx, 0.025, dockRowZ], scale: [3.8, 0.04, 4.0] },
          { shape: 'box', role: 'safetyYellow', pos: [bx - 2.1, 1.5, 0.1], scale: [0.22, 3.0, 0.22] },
          { shape: 'box', role: 'safetyYellow', pos: [bx + 2.1, 1.5, 0.1], scale: [0.22, 3.0, 0.22] },
        );
      }

      close.push(
        // Red tool drawer pulls & caster wheels
        { shape: 'box', role: 'conduitSteel', pos: [bx + 3.1, 2.6, 1.38], scale: [1.5, 0.1, 0.06] },
        { shape: 'box', role: 'conduitSteel', pos: [bx + 3.1, 1.9, 1.38], scale: [1.5, 0.1, 0.06] },
        { shape: 'box', role: 'conduitSteel', pos: [bx + 3.1, 1.2, 1.38], scale: [1.5, 0.1, 0.06] },
        // Blue & Amber storage parts bins inside shelving
        { shape: 'box', role: 'binBlue', pos: [bx - 3.6, 2.25, 2.3], scale: [0.7, 0.72, 1.25] },
        { shape: 'box', role: 'binAmber', pos: [bx - 2.8, 2.25, 2.3], scale: [0.7, 0.72, 1.25] },
        { shape: 'box', role: 'binBlue', pos: [bx - 3.6, 3.95, 2.3], scale: [0.7, 0.72, 1.25] },
        { shape: 'box', role: 'binAmber', pos: [bx - 2.8, 3.95, 2.3], scale: [0.7, 0.72, 1.25] },
        // ESD wrist/test harness dock & keyboard tray
        { shape: 'box', role: 'monitorBezel', pos: [bx, 3.18, 2.8], scale: [1.6, 0.08, 0.55] },
        { shape: 'cylinder', role: 'safetyYellow', pos: [bx, 5.8, 1.2], scale: [0.24, 0.24, 0.24] },
      );
    }
  } else if (isRecoveryKey) {
    // Robot Recovery Staging Area (quarantine lanes + rolling fault cart + tow tool cabinet)
    for (let i = 0; i < dockNodes.length; i += 1) {
      const rx = dockNodes[i].pos[0];
      statusLedPositions.push([rx, 4.6, 1.2]);
      if (i > 0) spareParkingPositions.push([rx, 0, dockRowZ]);

      far.push(
        { shape: 'box', role: 'recoveryAmber', pos: [rx, 0.025, dockRowZ], scale: [pairedAmr.params.widthFt + 1.2, 0.04, pairedAmr.params.depthFt + 1.4] },
        { shape: 'box', role: 'toolCabinetRed', pos: [rx, 1.85, 2.2], scale: [2.2, 3.7, 1.6] },
      );
      medium.push(
        { shape: 'box', role: 'recoveryAmber', pos: [rx, 0.025, dockRowZ], scale: [pairedAmr.params.widthFt + 1.2, 0.04, pairedAmr.params.depthFt + 1.4] },
        { shape: 'box', role: 'safetyYellow', pos: [rx - pairedAmr.params.widthFt / 2 - 0.65, 1.55, 0.1], scale: [0.26, 3.1, 0.26] },
        { shape: 'box', role: 'safetyYellow', pos: [rx + pairedAmr.params.widthFt / 2 + 0.65, 1.55, 0.1], scale: [0.26, 3.1, 0.26] },
        { shape: 'box', role: 'toolCabinetRed', pos: [rx - 1.3, 1.75, 2.2], scale: [1.7, 3.5, 1.6] },
        { shape: 'box', role: 'workbenchSteel', pos: [rx + 1.3, 1.5, 2.2], scale: [2.4, 3.0, 1.8] },
        { shape: 'box', role: 'worktopEsd', pos: [rx + 1.3, 3.05, 2.2], scale: [2.5, 0.14, 1.9] },
        { shape: 'box', role: 'monitorBezel', pos: [rx + 1.3, 4.1, 1.7], scale: [1.5, 1.0, 0.14] },
        { shape: 'box', role: 'monitorGlow', pos: [rx + 1.3, 4.1, 1.78], scale: [1.3, 0.82, 0.03] },
        // Emergency interlock contact block
        { shape: 'box', role: 'insulatorDark', pos: [rx, contactHeightFt, 0.14], scale: [0.76, 0.22, 0.16] },
        { shape: 'box', role: 'copperContact', pos: [rx - 0.2, contactHeightFt, 0.05], scale: [0.16, 0.1, 0.08] },
        { shape: 'box', role: 'copperContact', pos: [rx + 0.2, contactHeightFt, 0.05], scale: [0.16, 0.1, 0.08] },
      );
      close.push(
        { shape: 'box', role: 'binAmber', pos: [rx - 1.3, 3.85, 2.2], scale: [1.2, 0.68, 1.1] },
        { shape: 'box', role: 'safetyYellow', pos: [rx + 2.35, 3.2, 2.95], scale: [0.3, 0.12, 0.3] },
        { shape: 'cylinder', role: 'estopRed', pos: [rx + 2.35, 3.3, 2.95], scale: [0.16, 0.12, 0.16] },
        { shape: 'box', role: 'conduitSteel', pos: [rx - 1.3, 2.4, 1.38], scale: [1.4, 0.1, 0.06] },
      );
    }
  } else if (isParkingKey) {
    // Offline Robot Parking Positions (structured high-density stall bank + trickle charge rail + spare AMRs)
    far.push({
      shape: 'box',
      role: 'powerCabinet',
      pos: [-zoneWidthFt / 2 + 2.2, 2.6, 2.0],
      scale: [2.0, 5.2, 1.8],
    });
    medium.push(
      { shape: 'box', role: 'powerCabinet', pos: [-zoneWidthFt / 2 + 2.2, 2.6, 2.0], scale: [2.0, 5.2, 1.8] },
      { shape: 'box', role: 'conduitSteel', pos: [0, 0.55, 0.55], scale: [Math.max(8, zoneWidthFt - 5), 0.35, 0.35] },
    );

    for (let i = 0; i < dockNodes.length; i += 1) {
      const px = dockNodes[i].pos[0];
      statusLedPositions.push([px, 2.2, 0.55]);
      if (i > 0) spareParkingPositions.push([px, 0, dockRowZ]);

      far.push({
        shape: 'box',
        role: 'dockRail',
        pos: [px, 0.04, dockRowZ],
        scale: [pairedAmr.params.widthFt + 0.5, 0.06, pairedAmr.params.depthFt + 0.5],
      });
      medium.push(
        { shape: 'box', role: 'dockRail', pos: [px - pairedAmr.params.widthFt / 2 - 0.25, 0.12, dockRowZ], scale: [0.18, 0.24, pairedAmr.params.depthFt + 0.5] },
        { shape: 'box', role: 'dockRail', pos: [px + pairedAmr.params.widthFt / 2 + 0.25, 0.12, dockRowZ], scale: [0.18, 0.24, pairedAmr.params.depthFt + 0.5] },
        { shape: 'box', role: 'chargerHousing', pos: [px, 1.1, 0.62], scale: [0.85, 2.2, 0.65] },
        { shape: 'box', role: 'insulatorDark', pos: [px, contactHeightFt, 0.14], scale: [0.76, 0.2, 0.14] },
        { shape: 'box', role: 'copperContact', pos: [px - 0.2, contactHeightFt, 0.05], scale: [0.15, 0.1, 0.08] },
        { shape: 'box', role: 'copperContact', pos: [px + 0.2, contactHeightFt, 0.05], scale: [0.15, 0.1, 0.08] },
      );
      close.push(
        { shape: 'box', role: 'safetyYellow', pos: [px - 0.85, 0.14, 0.18], scale: [0.22, 0.28, 0.2] },
        { shape: 'box', role: 'safetyYellow', pos: [px + 0.85, 0.14, 0.18], scale: [0.22, 0.28, 0.2] },
        { shape: 'box', role: 'monitorGlow', pos: [px, 1.65, 0.28], scale: [0.45, 0.3, 0.03] },
      );
    }
  }

  // Ensure close array starts with medium plus high-detail elements
  const fullClose: ChargingPrimitiveSpec[] = [...medium, ...close];

  const primaryDock = dockNodes[0]?.pos ?? [0, 0, dockRowZ];
  const labelsClose: RackLabelInstanceSpec[] = [
    {
      code: params.stationId,
      pos: [0, 6.2, 2.4],
      scale: [3.2, 0.58],
      rotY: 0,
    },
    ...navPositions.map(
      (n): RackLabelInstanceSpec => ({
        code: n.code,
        pos: [n.pos[0], 0.04, n.pos[2] + (n.role === 'dock' ? -2.35 : 1.45)],
        scale: [1.55, 0.34],
        rotY: 0,
      }),
    ),
  ];

  return {
    geometry: {
      far,
      medium,
      close: fullClose,
      labelsClose,
      statusLedPositions,
      primaryDockPos: primaryDock,
      approachPos: appNode?.pos ?? [-14, 0, queueLaneZ],
      queuePos: firstQueueNode?.pos ?? [-6, 0, queueLaneZ],
      departurePos: depNode?.pos ?? [12, 0, queueLaneZ],
      spareParkingPositions,
      contactInterfacePos: [primaryDock[0], contactHeightFt, 0.05],
    },
    counts: {
      far: far.length,
      medium: medium.length,
      close: fullClose.length,
    },
  };
}
