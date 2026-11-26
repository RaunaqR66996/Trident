import type { AmrRobotModel } from './amrRobotTypes';
import type { RackLabelInstanceSpec, StorageRackModel } from './storageRackTypes';
import type {
  InductionNavNodeSpec,
  InductionPrimitiveSpec,
  InductionStationKey,
  InductionStationLodGeometry,
  InductionStationParams,
} from './inductionStationTypes';

const HALF_PI = Math.PI / 2;

/**
 * Generates original parametric 3-tier LOD geometry for L00 Pallet, L01 Case,
 * and L02 Each-Item inbound induction stations across all 13 physical components.
 *
 * Coordinate convention (Y = 0 floor surface):
 * - Z = 0: Safety guarding / light-curtain line dividing operator zone & robot aisle
 * - Z in [0, +operatorZoneDepthFt]: Operator Safe Access Zone
 * - Z in [-robotAisleWidthFt, 0]: Robot Travel & Docking Lane (center at robotLaneZ)
 * - Z < -robotAisleWidthFt: Off-lane Empty & Loaded Rack Buffers (center at bufferRowZ)
 */
export function buildInductionStationGeometry(
  key: InductionStationKey,
  params: InductionStationParams,
  pairedRack: StorageRackModel,
  _pairedAmr: AmrRobotModel,
  navPositions: readonly InductionNavNodeSpec[],
  robotLaneZ: number,
  _bufferRowZ: number,
): {
  geometry: InductionStationLodGeometry;
  counts: { far: number; medium: number; close: number };
} {
  const isPallet = key === 'pallet_induction';
  const isCase = key === 'case_induction';

  const laneZ = robotLaneZ;
  const rackW = pairedRack.params.widthFt;
  const rackD = pairedRack.params.depthFt;

  const opZ = 2.4;
  const wsX = -3.8;
  const loadX = 0;
  const loadZ = 1.85;
  const stageX = 4.3;
  const scaleX = 8.4;
  const convStartX = scaleX + params.conveyorLengthFt + 1.1;
  const convEndX = scaleX + 1.1;
  const convMidX = (convStartX + convEndX) / 2;
  const convDeckY = isPallet ? 1.55 : 2.65;
  const gantryTopY = isPallet ? 7.8 : 6.6;
  const andonX = -5.6;
  const andonZ = 0.45;
  const andonPoleH = 8.8;

  const approachNode = navPositions.find((n) => n.role === 'approach');
  const departureNode = navPositions.find((n) => n.role === 'departure');
  const presentationNode = navPositions.find((n) => n.role === 'presentation');

  // =========================================================================
  // FAR LOD: major spatial zones, conveyor bed, gantry silhouette & barriers
  // =========================================================================
  const far: InductionPrimitiveSpec[] = [
    // Operator safe access floor mat (Component 11)
    {
      shape: 'box',
      role: 'operatorFloor',
      pos: [0, 0.015, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [Math.min(params.stationWidthFt - 2, 28), 0.03, Math.max(3.5, params.operatorZoneDepthFt - 0.5)],
    },
    // Safety barriers flanking central transfer window at Z = 0 (Component 10)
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
    // Operator workstation blockout (Component 1)
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [wsX, 1.65, opZ],
      scale: [3.2, 3.3, 2.2],
    },
    // Inbound conveyor run blockout (Component 9)
    {
      shape: 'box',
      role: 'conveyorFrame',
      pos: [convMidX, convDeckY - 0.2, opZ],
      scale: [params.conveyorLengthFt, 0.45, 3.2],
    },
    // Weighing scale pad (Component 7)
    {
      shape: 'box',
      role: 'scaleSteel',
      pos: [scaleX, 0.18, opZ],
      scale: [3.6, 0.36, 3.6],
    },
    // Dimensioning gantry arch (Component 8)
    {
      shape: 'box',
      role: 'gantryAluminum',
      pos: [scaleX, gantryTopY, opZ],
      scale: [0.65, 0.5, 4.4],
    },
    // Product staging area pad (Component 5)
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [stageX, isPallet ? 0.2 : 1.35, opZ],
      scale: [3.6, isPallet ? 0.4 : 2.7, 3.4],
    },
    // Pallet or tote loading position (Component 6)
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [loadX, isPallet ? 0.22 : 1.45, loadZ],
      scale: [3.4, isPallet ? 0.44 : 2.9, 2.4],
    },
    // Status indicator Andon pole (Component 13)
    {
      shape: 'cylinder',
      role: 'andonPole',
      pos: [andonX, andonPoleH / 2, andonZ],
      scale: [0.22, andonPoleH, 0.22],
    },
  ];

  // =========================================================================
  // MEDIUM LOD: adds workstation desk/HMI screen, docking rails, barriers, rollers
  // =========================================================================
  const medium: InductionPrimitiveSpec[] = [
    // 11. Operator access floor pad + side delineation curbs
    {
      shape: 'box',
      role: 'operatorFloor',
      pos: [0, 0.015, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [Math.min(params.stationWidthFt - 2, 32), 0.03, Math.max(3.6, params.operatorZoneDepthFt - 0.4)],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-13.5, 0.05, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [0.22, 0.1, Math.max(3.6, params.operatorZoneDepthFt - 0.4)],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [13.5, 0.05, params.operatorZoneDepthFt / 2 + 0.15],
      scale: [0.22, 0.1, Math.max(3.6, params.operatorZoneDepthFt - 0.4)],
    },
    // 10. Safety barriers: left/right perimeter posts + rails + light-curtain towers flanking dock window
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
    // Barrier end & mid bollards at Z = 0
    ...[-rackW / 2 - 8.7, -rackW / 2 - 4.5, rackW / 2 + 4.5, rackW / 2 + 8.7].map(
      (bx): InductionPrimitiveSpec => ({
        shape: 'box',
        role: 'safetyYellow',
        pos: [bx, 1.85, 0],
        scale: [0.28, 3.7, 0.28],
      }),
    ),
    // 1. Operator Workstation (steel legs + ergonomic worktop)
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [wsX, 3.15, opZ],
      scale: [3.6, 0.18, 2.4],
    },
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [wsX - 1.55, 1.55, opZ],
      scale: [0.22, 3.1, 2.1],
    },
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [wsX + 1.55, 1.55, opZ],
      scale: [0.22, 3.1, 2.1],
    },
    // 2. Industrial Touchscreen (post + bezel + illuminated HMI panel)
    {
      shape: 'cylinder',
      role: 'workstationSteel',
      pos: [wsX + 0.4, 3.85, opZ - 0.65],
      scale: [0.18, 1.25, 0.18],
    },
    {
      shape: 'box',
      role: 'touchscreenBezel',
      pos: [wsX + 0.4, 4.65, opZ - 0.55],
      scale: [1.65, 1.15, 0.14],
      rot: [-0.26, 0.12, 0],
    },
    {
      shape: 'box',
      role: 'touchscreenGlow',
      pos: [wsX + 0.4, 4.65, opZ - 0.47],
      scale: [1.45, 0.94, 0.04],
      rot: [-0.26, 0.12, 0],
    },
    // 3. Barcode Scanner stand & overhead scan head aimed toward loading bay
    {
      shape: 'cylinder',
      role: 'workstationSteel',
      pos: [loadX - 1.75, 2.75, loadZ - 0.5],
      scale: [0.16, 5.5, 0.16],
    },
    {
      shape: 'box',
      role: 'scannerHousing',
      pos: [loadX - 1.2, 5.45, loadZ - 0.45],
      scale: [1.25, 0.24, 0.36],
    },
    {
      shape: 'box',
      role: 'scannerLaser',
      pos: [loadX - 0.8, 5.28, loadZ - 0.45],
      scale: [0.4, 0.08, 0.2],
    },
    // 4. Rack Docking Position (flanking steel wheel guide rails along laneZ)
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
    // 5. Product Staging Area (frame + support surface)
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [stageX, (isPallet ? 0.25 : 2.3) / 2, opZ],
      scale: [3.6, isPallet ? 0.25 : 2.3, 3.2],
    },
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [stageX, isPallet ? 0.3 : 2.42, opZ],
      scale: [3.75, 0.16, 3.35],
    },
    // 6. Pallet / Tote Loading Position
    {
      shape: 'box',
      role: isPallet ? 'dockRail' : 'workstationSteel',
      pos: [loadX, (isPallet ? 0.32 : 2.55) / 2, loadZ],
      scale: [3.4, isPallet ? 0.32 : 2.55, 2.2],
    },
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [loadX, isPallet ? 0.38 : 2.65, loadZ],
      scale: [3.6, 0.14, 2.35],
    },
    // 7. Weighing Scale Placeholder (check-weigh deck + load-cell display post)
    {
      shape: 'box',
      role: 'scaleSteel',
      pos: [scaleX, isPallet ? 0.18 : 2.58, opZ],
      scale: [3.7, isPallet ? 0.36 : 0.28, 3.6],
    },
    {
      shape: 'cylinder',
      role: 'workstationSteel',
      pos: [scaleX - 1.75, 2.15, opZ + 1.55],
      scale: [0.14, 4.3, 0.14],
    },
    // 8. Dimensioning Equipment Placeholder (3D optical cubing arch over scale)
    {
      shape: 'box',
      role: 'gantryAluminum',
      pos: [scaleX, gantryTopY / 2, opZ - 2.15],
      scale: [0.35, gantryTopY, 0.35],
    },
    {
      shape: 'box',
      role: 'gantryAluminum',
      pos: [scaleX, gantryTopY / 2, opZ + 2.15],
      scale: [0.35, gantryTopY, 0.35],
    },
    {
      shape: 'box',
      role: 'gantryAluminum',
      pos: [scaleX, gantryTopY, opZ],
      scale: [0.5, 0.42, 4.65],
    },
    {
      shape: 'box',
      role: 'scannerHousing',
      pos: [scaleX, gantryTopY - 0.32, opZ],
      scale: [0.7, 0.28, 1.4],
    },
    // 9. Inbound Conveyor Interface (side frame rails + support legs)
    {
      shape: 'box',
      role: 'conveyorFrame',
      pos: [convMidX, convDeckY, opZ - 1.55],
      scale: [params.conveyorLengthFt, 0.42, 0.18],
    },
    {
      shape: 'box',
      role: 'conveyorFrame',
      pos: [convMidX, convDeckY, opZ + 1.55],
      scale: [params.conveyorLengthFt, 0.42, 0.18],
    },
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [convEndX + 0.6, convDeckY / 2, opZ],
      scale: [0.25, convDeckY, 3.0],
    },
    {
      shape: 'box',
      role: 'workstationSteel',
      pos: [convStartX - 0.6, convDeckY / 2, opZ],
      scale: [0.25, convDeckY, 3.0],
    },
    // 12. Emergency Stop Controls (E-Stop buttons on workstation + barrier safety post)
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [wsX + 1.6, 3.3, opZ + 0.95],
      scale: [0.34, 0.12, 0.34],
    },
    {
      shape: 'cylinder',
      role: 'estopRed',
      pos: [wsX + 1.6, 3.42, opZ + 0.95],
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
    // 13. Status Indicator Tower (Andon base & steel mast)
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

  // =========================================================================
  // CLOSE LOD: fine industrial rollers, safety mesh infill, keyboard tray, light curtains, staged props
  // =========================================================================
  const close: InductionPrimitiveSpec[] = [...medium];

  // Close rollers along inbound conveyor (Component 9 detail)
  const rollerCount = Math.max(4, Math.floor(params.conveyorLengthFt * 1.15));
  for (let i = 0; i < rollerCount; i += 1) {
    const rx = convEndX + ((i + 0.5) / rollerCount) * params.conveyorLengthFt;
    close.push({
      shape: 'cylinder',
      role: 'conveyorRoller',
      pos: [rx, convDeckY + 0.08, opZ],
      scale: [0.2, 2.9, 0.2],
      rot: [HALF_PI, 0, 0],
    });
  }

  // Close protective safety wire-mesh infill panels along left/right barriers (Component 10 detail)
  close.push(
    {
      shape: 'box',
      role: 'barrierMesh',
      pos: [-rackW / 2 - 4.8, 2.05, 0],
      scale: [7.9, 3.1, 0.05],
    },
    {
      shape: 'box',
      role: 'barrierMesh',
      pos: [rackW / 2 + 4.8, 2.05, 0],
      scale: [7.9, 3.1, 0.05],
    },
    // Optical light-curtain emitter/receiver bars flanking presentation dock opening
    {
      shape: 'box',
      role: 'scannerLaser',
      pos: [-rackW / 2 - 0.38, 2.4, 0],
      scale: [0.06, 4.0, 0.08],
    },
    {
      shape: 'box',
      role: 'scannerLaser',
      pos: [rackW / 2 + 0.38, 2.4, 0],
      scale: [0.06, 4.0, 0.08],
    },
    // Rear safety bollard & dock wheel stops behind laneZ to align robot approach/docking (Component 4 detail)
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-rackW / 2 - 0.35, 0.16, laneZ + rackD / 2 + 0.65],
      scale: [0.32, 0.32, 0.32],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [rackW / 2 + 0.35, 0.16, laneZ + rackD / 2 + 0.65],
      scale: [0.32, 0.32, 0.32],
    },
    // Weight indicator HMI readout head on check-weigher mast (Component 7 detail)
    {
      shape: 'box',
      role: 'touchscreenBezel',
      pos: [scaleX - 1.75, 4.45, opZ + 1.55],
      scale: [0.75, 0.5, 0.16],
    },
    {
      shape: 'box',
      role: 'touchscreenGlow',
      pos: [scaleX - 1.75, 4.45, opZ + 1.64],
      scale: [0.6, 0.34, 0.03],
    },
    // Check-weigher under-frame & roller deck for L01/L02 elevated stations
    ...(!isPallet
      ? [
          {
            shape: 'box' as const,
            role: 'workstationSteel' as const,
            pos: [scaleX, 1.25, opZ] as const,
            scale: [3.2, 2.5, 3.1] as const,
          },
        ]
      : []),
    // Overhead stereo dimensioning optical lenses (Component 8 detail)
    {
      shape: 'cylinder',
      role: 'scannerLaser',
      pos: [scaleX, gantryTopY - 0.5, opZ - 0.35],
      scale: [0.22, 0.1, 0.22],
    },
    {
      shape: 'cylinder',
      role: 'scannerLaser',
      pos: [scaleX, gantryTopY - 0.5, opZ + 0.35],
      scale: [0.22, 0.1, 0.22],
    },
    // Workstation keyboard / handheld scanner holster & label printer (Component 1 & 3 detail)
    {
      shape: 'box',
      role: 'touchscreenBezel',
      pos: [wsX - 0.75, 3.45, opZ - 0.4],
      scale: [0.9, 0.42, 0.85],
    },
    {
      shape: 'box',
      role: 'worktopSlate',
      pos: [wsX + 0.4, 3.28, opZ + 0.45],
      scale: [1.35, 0.06, 0.52],
    },
    // Staged inbound unit prop sitting cleanly on staging pad so product type is unmistakable
    ...(isPallet
      ? [
          {
            shape: 'box' as const,
            role: 'palletWood' as const,
            pos: [stageX, 0.52, opZ] as const,
            scale: [3.2, 0.28, 3.0] as const,
          },
          {
            shape: 'box' as const,
            role: 'corrugatedCase' as const,
            pos: [stageX, 1.45, opZ] as const,
            scale: [2.8, 1.55, 2.6] as const,
          },
          {
            shape: 'box' as const,
            role: 'stretchWrap' as const,
            pos: [stageX, 1.45, opZ] as const,
            scale: [2.88, 1.48, 2.68] as const,
          },
        ]
      : isCase
        ? [
            {
              shape: 'box' as const,
              role: 'corrugatedCase' as const,
              pos: [stageX - 0.65, 3.05, opZ] as const,
              scale: [1.4, 1.05, 1.35] as const,
            },
            {
              shape: 'box' as const,
              role: 'corrugatedCase' as const,
              pos: [stageX + 0.85, 2.98, opZ + 0.1] as const,
              scale: [1.25, 0.9, 1.25] as const,
            },
          ]
        : [
            {
              shape: 'box' as const,
              role: 'toteBlue' as const,
              pos: [stageX - 0.7, 2.9, opZ] as const,
              scale: [1.35, 0.78, 1.15] as const,
            },
            {
              shape: 'box' as const,
              role: 'toteBlue' as const,
              pos: [stageX + 0.75, 2.9, opZ] as const,
              scale: [1.35, 0.78, 1.15] as const,
            },
          ]),
  );

  // Close-LOD Labels: station placard on gantry + 6-category barcode floor ID plates
  const labelsClose: RackLabelInstanceSpec[] = [
    {
      code: params.stationId,
      pos: [scaleX, gantryTopY + 0.02, opZ + 2.38],
      scale: [3.1, 0.56],
      rotY: 0,
    },
    ...navPositions.map(
      (n): RackLabelInstanceSpec => ({
        code: n.code,
        pos: [n.pos[0], 0.04, n.pos[2] + (n.role === 'empty_buffer' || n.role === 'loaded_buffer' ? 2.45 : -1.45)],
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
      conveyorStartPos: [convStartX - 1.2, convDeckY + 0.16, opZ],
      scalePos: [scaleX, isPallet ? 0.38 : 2.75, opZ],
      stagingPos: [stageX, isPallet ? 0.42 : 2.52, opZ],
      loadingPos: [loadX, isPallet ? 0.46 : 2.74, loadZ],
    },
    counts: {
      far: far.length,
      medium: medium.length,
      close: close.length,
    },
  };
}
