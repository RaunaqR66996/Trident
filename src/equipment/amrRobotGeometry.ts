import type { RackLabelInstanceSpec } from './storageRackTypes';
import type {
  AmrPrimitiveSpec,
  AmrRobotLodGeometry,
  AmrRobotModelKey,
  AmrRobotParams,
  AmrSubAssemblyLod,
} from './amrRobotTypes';

const HALF_PI = Math.PI / 2;

function countSubAssembly(sub: AmrSubAssemblyLod): number {
  return (
    sub.chassis.length +
    sub.liftPlatform.length +
    sub.leftWheel.length +
    sub.rightWheel.length +
    sub.statusLights.length
  );
}

/**
 * Generates wheel sub-assembly primitives centered at local (0, 0, 0) so
 * animating group rotation around the X axle spins both tire and hub cleanly.
 */
function buildWheelAssembly(
  tireRadiusFt: number,
  tireWidthFt: number,
  includeCloseHubDetails: boolean,
): readonly AmrPrimitiveSpec[] {
  const specs: AmrPrimitiveSpec[] = [
    // Outer polyurethane / rubber traction tire
    {
      shape: 'cylinder',
      role: 'rubberTire',
      pos: [0, 0, 0],
      scale: [tireRadiusFt * 2, tireWidthFt, tireRadiusFt * 2],
      rot: [0, 0, HALF_PI],
    },
    // Machined aluminum wheel rim core
    {
      shape: 'cylinder',
      role: 'machinedAluminum',
      pos: [0, 0, 0],
      scale: [tireRadiusFt * 1.24, tireWidthFt + 0.015, tireRadiusFt * 1.24],
      rot: [0, 0, HALF_PI],
    },
  ];

  if (includeCloseHubDetails) {
    // Rotary encoder cap & lug ring visual cue so wheel spin is immediately legible
    specs.push(
      {
        shape: 'box',
        role: 'darkSteel',
        pos: [0, tireRadiusFt * 0.44, 0],
        scale: [tireWidthFt + 0.028, tireRadiusFt * 0.22, tireRadiusFt * 0.14],
      },
      {
        shape: 'box',
        role: 'accentHousing',
        pos: [0, -tireRadiusFt * 0.44, 0],
        scale: [tireWidthFt + 0.028, tireRadiusFt * 0.22, tireRadiusFt * 0.14],
      },
      {
        shape: 'box',
        role: 'darkSteel',
        pos: [0, 0, tireRadiusFt * 0.44],
        scale: [tireWidthFt + 0.028, tireRadiusFt * 0.14, tireRadiusFt * 0.22],
      },
    );
  }

  return specs;
}

/**
 * Builds original 3-tier parametric geometry for Heavy-Payload Pallet AMR (Model A)
 * and Mobile Rack Transportation AMR (Model B).
 *
 * Coordinate convention:
 * - Y = 0 is the finished concrete floor plane.
 * - Chassis belly starts at Y = groundClearanceFt.
 * - Retracted lift platen top sits at Y = heightFt.
 * - Local +Z is forward travel nose, +/-X is wheel track width.
 */
export function buildAmrRobotGeometry(
  key: AmrRobotModelKey,
  params: AmrRobotParams,
): {
  geometry: AmrRobotLodGeometry;
  counts: { far: number; medium: number; close: number };
} {
  const { widthFt: w, depthFt: d, heightFt: h, groundClearanceFt: clr, liftHeightFt } = params;
  const isHeavy = key === 'heavy_pallet_amr';

  const bodyH = Math.max(0.55, h - clr - 0.12);
  const bodyCenterY = clr + bodyH * 0.5;
  const deckTopY = clr + bodyH;

  // Drive wheel sizing constrained to fit cleanly inside lower chassis fender wells
  const driveWheelRadiusFt = Math.min(bodyH * 0.36, isHeavy ? 0.34 : 0.26);
  const driveWheelWidthFt = isHeavy ? 0.24 : 0.18;
  const driveAxleHalfTrackFt = w * 0.5 - driveWheelWidthFt * 0.52 - 0.06;

  // Lift platen sizing (HPR uses dual heavy saddle / turntable; RTR uses rotary lift disc)
  const platenBaseY = deckTopY + 0.06;
  const platenTopThickness = h - deckTopY;
  const liftColMaxH = Math.max(0.18, bodyH * 0.55 + liftHeightFt);

  // =========================================================================
  // FAR LOD: lightweight blockout + lift deck + wheels + corner status glow
  // =========================================================================
  const farChassis: AmrPrimitiveSpec[] = [
    // Industrial chassis shell
    {
      shape: 'box',
      role: 'chassisArmor',
      pos: [0, bodyCenterY, 0],
      scale: [w * 0.94, bodyH, d * 0.94],
    },
    // Forward / rear safety bumper trim
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [0, clr + 0.08, d * 0.48],
      scale: [w * 0.86, 0.12, 0.06],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [0, clr + 0.08, -d * 0.48],
      scale: [w * 0.86, 0.12, 0.06],
    },
  ];

  const farLift: AmrPrimitiveSpec[] = isHeavy
    ? [
        {
          shape: 'box',
          role: 'liftPlaten',
          pos: [0, platenBaseY, 0],
          scale: [w * 0.78, Math.max(0.08, platenTopThickness), d * 0.82],
        },
      ]
    : [
        {
          shape: 'cylinder',
          role: 'liftPlaten',
          pos: [0, platenBaseY, 0],
          scale: [w * 0.82, Math.max(0.08, platenTopThickness), w * 0.82],
        },
      ];

  const farWheels = buildWheelAssembly(driveWheelRadiusFt, driveWheelWidthFt, false);

  const farStatus: AmrPrimitiveSpec[] = [
    {
      shape: 'box',
      role: 'statusLed',
      pos: [0, deckTopY - 0.04, d * 0.475],
      scale: [w * 0.45, 0.045, 0.03],
    },
    {
      shape: 'box',
      role: 'statusLed',
      pos: [0, deckTopY - 0.04, -d * 0.475],
      scale: [w * 0.45, 0.045, 0.03],
    },
  ];

  const farSub: AmrSubAssemblyLod = {
    chassis: farChassis,
    liftPlatform: farLift,
    leftWheel: farWheels,
    rightWheel: farWheels,
    statusLights: farStatus,
  };

  // =========================================================================
  // MEDIUM LOD: adds corner casters, motor blocks, LiDAR pockets, battery & contacts
  // =========================================================================
  const medChassis: AmrPrimitiveSpec[] = [
    // Lower structural welded belly pan
    {
      shape: 'box',
      role: 'darkSteel',
      pos: [0, clr + 0.07, 0],
      scale: [w * 0.9, 0.14, d * 0.9],
    },
    // Main armored cowling deck
    {
      shape: 'box',
      role: 'chassisArmor',
      pos: [0, clr + 0.14 + (bodyH - 0.14) * 0.5, 0],
      scale: [w * 0.94, bodyH - 0.14, d * 0.92],
    },
    // Top colored accent carapace shrouds (port / starboard)
    {
      shape: 'box',
      role: 'accentHousing',
      pos: [-w * 0.34, deckTopY - 0.05, 0],
      scale: [w * 0.24, 0.09, d * 0.84],
    },
    {
      shape: 'box',
      role: 'accentHousing',
      pos: [w * 0.34, deckTopY - 0.05, 0],
      scale: [w * 0.24, 0.09, d * 0.84],
    },
    // Differential drive motor & gearbox housings on main axle
    {
      shape: 'cylinder',
      role: 'darkSteel',
      pos: [-driveAxleHalfTrackFt * 0.58, driveWheelRadiusFt, 0],
      scale: [driveWheelRadiusFt * 0.95, w * 0.36, driveWheelRadiusFt * 0.95],
      rot: [0, 0, HALF_PI],
    },
    {
      shape: 'cylinder',
      role: 'darkSteel',
      pos: [driveAxleHalfTrackFt * 0.58, driveWheelRadiusFt, 0],
      scale: [driveWheelRadiusFt * 0.95, w * 0.36, driveWheelRadiusFt * 0.95],
      rot: [0, 0, HALF_PI],
    },
    // Side removable LiFePO4 battery module bays
    {
      shape: 'box',
      role: 'batteryModule',
      pos: [-w * 0.44, clr + bodyH * 0.46, 0],
      scale: [0.1, bodyH * 0.48, d * 0.42],
    },
    {
      shape: 'box',
      role: 'batteryModule',
      pos: [w * 0.44, clr + bodyH * 0.46, 0],
      scale: [0.1, bodyH * 0.48, d * 0.42],
    },
    // Diagonal front/rear LiDAR sensor housings
    {
      shape: 'box',
      role: 'darkSteel',
      pos: [-w * 0.39, clr + bodyH * 0.55, d * 0.43],
      scale: [0.22, 0.18, 0.2],
    },
    {
      shape: 'box',
      role: 'darkSteel',
      pos: [w * 0.39, clr + bodyH * 0.55, -d * 0.43],
      scale: [0.22, 0.18, 0.2],
    },
    // Front & rear charging contact plates
    {
      shape: 'box',
      role: 'copperContact',
      pos: [-0.22, clr + 0.16, d * 0.48],
      scale: [0.18, 0.11, 0.04],
    },
    {
      shape: 'box',
      role: 'copperContact',
      pos: [0.22, clr + 0.16, d * 0.48],
      scale: [0.18, 0.11, 0.04],
    },
    // Downward floor barcode optical reader housing at origin (X=0, Z=0)
    {
      shape: 'cylinder',
      role: 'barcodeOptic',
      pos: [0, clr * 0.55, 0],
      scale: [0.26, Math.max(0.05, clr * 0.65), 0.26],
    },
    // E-stop button head (front starboard safety corner)
    {
      shape: 'cylinder',
      role: 'estopRed',
      pos: [w * 0.41, deckTopY + 0.02, d * 0.41],
      scale: [0.12, 0.08, 0.12],
    },
  ];

  // 4 supporting swivel caster wheels touching Y = 0
  const casterR = Math.min(clr + 0.08, isHeavy ? 0.15 : 0.12);
  const casterX = w * 0.37;
  const casterZ = d * 0.37;
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      medChassis.push(
        {
          shape: 'cylinder',
          role: 'rubberTire',
          pos: [sx * casterX, casterR, sz * casterZ],
          scale: [casterR * 2, 0.1, casterR * 2],
          rot: [0, 0, HALF_PI],
        },
        {
          shape: 'box',
          role: 'machinedAluminum',
          pos: [sx * casterX, casterR + 0.07, sz * casterZ],
          scale: [0.13, 0.08, 0.13],
        },
      );
    }
  }

  const medLift: AmrPrimitiveSpec[] = [
    // Central hydraulic / ball-screw telescopic lifting column
    {
      shape: 'cylinder',
      role: 'machinedAluminum',
      pos: [0, platenBaseY - liftColMaxH * 0.42, 0],
      scale: [w * 0.24, liftColMaxH * 0.84, w * 0.24],
    },
    ...(isHeavy
      ? [
          {
            shape: 'box' as const,
            role: 'liftPlaten' as const,
            pos: [0, platenBaseY, 0] as const,
            scale: [w * 0.78, Math.max(0.09, platenTopThickness), d * 0.84] as const,
          },
          // Heavy pallet anti-slip saddle rails
          {
            shape: 'box' as const,
            role: 'darkSteel' as const,
            pos: [-w * 0.28, platenBaseY + 0.055, 0] as const,
            scale: [0.14, 0.04, d * 0.76] as const,
          },
          {
            shape: 'box' as const,
            role: 'darkSteel' as const,
            pos: [w * 0.28, platenBaseY + 0.055, 0] as const,
            scale: [0.14, 0.04, d * 0.76] as const,
          },
        ]
      : [
          {
            shape: 'cylinder' as const,
            role: 'liftPlaten' as const,
            pos: [0, platenBaseY, 0] as const,
            scale: [w * 0.82, Math.max(0.08, platenTopThickness), w * 0.82] as const,
          },
          {
            shape: 'box' as const,
            role: 'darkSteel' as const,
            pos: [0, platenBaseY + 0.045, 0] as const,
            scale: [w * 0.48, 0.03, w * 0.48] as const,
          },
        ]),
  ];

  const medStatus: AmrPrimitiveSpec[] = [
    {
      shape: 'box',
      role: 'statusLed',
      pos: [0, deckTopY - 0.035, d * 0.468],
      scale: [w * 0.56, 0.04, 0.035],
    },
    {
      shape: 'box',
      role: 'statusLed',
      pos: [0, deckTopY - 0.035, -d * 0.468],
      scale: [w * 0.56, 0.04, 0.035],
    },
    {
      shape: 'box',
      role: 'statusLed',
      pos: [-w * 0.474, deckTopY - 0.035, 0],
      scale: [0.035, 0.04, d * 0.42],
    },
    {
      shape: 'box',
      role: 'statusLed',
      pos: [w * 0.474, deckTopY - 0.035, 0],
      scale: [0.035, 0.04, d * 0.42],
    },
  ];

  const medSub: AmrSubAssemblyLod = {
    chassis: medChassis,
    liftPlatform: medLift,
    leftWheel: farWheels,
    rightWheel: farWheels,
    statusLights: medStatus,
  };

  // =========================================================================
  // CLOSE LOD: high-detail 12-component engineering representation
  // =========================================================================
  const closeChassis: AmrPrimitiveSpec[] = [
    ...medChassis,
    // Chamfered heavy nose & tail bumper crash plates with hazard chevrons
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [0, clr + 0.11, d * 0.475],
      scale: [w * 0.72, 0.08, 0.055],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [0, clr + 0.11, -d * 0.475],
      scale: [w * 0.72, 0.08, 0.055],
    },
    // Recessed glass safety LiDAR domes (diagonal +X/-Z & -X/+Z 360-deg coverage)
    {
      shape: 'cylinder',
      role: 'sensorOptic',
      pos: [-w * 0.39, clr + bodyH * 0.56, d * 0.435],
      scale: [0.16, 0.14, 0.16],
    },
    {
      shape: 'cylinder',
      role: 'sensorOptic',
      pos: [w * 0.39, clr + bodyH * 0.56, -d * 0.435],
      scale: [0.16, 0.14, 0.16],
    },
    // Forward & rear stereo obstacle avoidance optical bars
    {
      shape: 'box',
      role: 'sensorOptic',
      pos: [0, clr + bodyH * 0.66, d * 0.468],
      scale: [w * 0.32, 0.075, 0.04],
    },
    {
      shape: 'box',
      role: 'sensorOptic',
      pos: [0, clr + bodyH * 0.66, -d * 0.468],
      scale: [w * 0.32, 0.075, 0.04],
    },
    // Emergency stop yellow shroud collar + secondary rear diagonal E-stop
    {
      shape: 'cylinder',
      role: 'safetyYellow',
      pos: [w * 0.41, deckTopY - 0.005, d * 0.41],
      scale: [0.19, 0.04, 0.19],
    },
    {
      shape: 'cylinder',
      role: 'safetyYellow',
      pos: [-w * 0.41, deckTopY - 0.005, -d * 0.41],
      scale: [0.19, 0.04, 0.19],
    },
    {
      shape: 'cylinder',
      role: 'estopRed',
      pos: [-w * 0.41, deckTopY + 0.02, -d * 0.41],
      scale: [0.12, 0.08, 0.12],
    },
    // Battery compartment latch handles & HV disconnect plugs
    {
      shape: 'box',
      role: 'machinedAluminum',
      pos: [-w * 0.485, clr + bodyH * 0.46, 0],
      scale: [0.03, 0.06, d * 0.24],
    },
    {
      shape: 'box',
      role: 'machinedAluminum',
      pos: [w * 0.485, clr + bodyH * 0.46, 0],
      scale: [0.03, 0.06, d * 0.24],
    },
    {
      shape: 'box',
      role: 'safetyYellow',
      pos: [-w * 0.475, clr + bodyH * 0.62, d * 0.14],
      scale: [0.04, 0.07, 0.09],
    },
    // Spring-loaded charging contact insulator block & dual copper bus paddles
    {
      shape: 'box',
      role: 'darkSteel',
      pos: [0, clr + 0.16, d * 0.47],
      scale: [0.68, 0.18, 0.04],
    },
    // Central downward barcode camera emitter ring & optical bezel
    {
      shape: 'box',
      role: 'darkSteel',
      pos: [0, clr + 0.01, 0],
      scale: [0.38, 0.05, 0.38],
    },
    {
      shape: 'cylinder',
      role: 'sensorOptic',
      pos: [0, clr * 0.34, 0],
      scale: [0.18, 0.04, 0.18],
    },
    // Central stationary lift actuator housing barrel
    {
      shape: 'cylinder',
      role: 'accentHousing',
      pos: [0, clr + bodyH * 0.48, 0],
      scale: [w * 0.32, bodyH * 0.72, w * 0.32],
    },
  ];

  // Centering alignment cones on lift platen corners to positively register with rack under-ride sockets
  const pinOffX = isHeavy ? w * 0.28 : w * 0.22;
  const pinOffZ = isHeavy ? d * 0.3 : w * 0.22;
  const closeLift: AmrPrimitiveSpec[] = [
    ...medLift,
    {
      shape: 'cylinder',
      role: 'machinedAluminum',
      pos: [-pinOffX, platenBaseY + 0.075, -pinOffZ],
      scale: [0.11, 0.08, 0.11],
    },
    {
      shape: 'cylinder',
      role: 'machinedAluminum',
      pos: [pinOffX, platenBaseY + 0.075, -pinOffZ],
      scale: [0.11, 0.08, 0.11],
    },
    {
      shape: 'cylinder',
      role: 'machinedAluminum',
      pos: [-pinOffX, platenBaseY + 0.075, pinOffZ],
      scale: [0.11, 0.08, 0.11],
    },
    {
      shape: 'cylinder',
      role: 'machinedAluminum',
      pos: [pinOffX, platenBaseY + 0.075, pinOffZ],
      scale: [0.11, 0.08, 0.11],
    },
  ];

  const closeWheels = buildWheelAssembly(driveWheelRadiusFt, driveWheelWidthFt, true);

  const closeStatus: AmrPrimitiveSpec[] = [
    ...medStatus,
    // Diagonal corner wrap beacon light strips
    {
      shape: 'box',
      role: 'statusLed',
      pos: [-w * 0.43, deckTopY - 0.03, d * 0.43],
      scale: [0.14, 0.05, 0.08],
      rot: [0, Math.PI / 4, 0],
    },
    {
      shape: 'box',
      role: 'statusLed',
      pos: [w * 0.43, deckTopY - 0.03, -d * 0.43],
      scale: [0.14, 0.05, 0.08],
      rot: [0, Math.PI / 4, 0],
    },
  ];

  const closeSub: AmrSubAssemblyLod = {
    chassis: closeChassis,
    liftPlatform: closeLift,
    leftWheel: closeWheels,
    rightWheel: closeWheels,
    statusLights: closeStatus,
  };

  // Robot Identification Labels (mounted on front, rear, and both side skirts)
  const labelY = clr + bodyH * 0.34;
  const labelW = Math.min(1.05, w * 0.42);
  const labelH = Math.min(0.24, bodyH * 0.25);
  const labelsClose: RackLabelInstanceSpec[] = [
    {
      code: params.robotId,
      pos: [0, labelY, d * 0.464],
      scale: [labelW, labelH],
      rotY: 0,
    },
    {
      code: params.robotId,
      pos: [0, labelY, -d * 0.464],
      scale: [labelW, labelH],
      rotY: Math.PI,
    },
    {
      code: params.robotId,
      pos: [w * 0.474, labelY, d * 0.24],
      scale: [Math.min(0.9, d * 0.28), labelH],
      rotY: HALF_PI,
    },
    {
      code: params.robotId,
      pos: [-w * 0.474, labelY, -d * 0.24],
      scale: [Math.min(0.9, d * 0.28), labelH],
      rotY: -HALF_PI,
    },
  ];

  const geometry: AmrRobotLodGeometry = {
    far: farSub,
    medium: medSub,
    close: closeSub,
    labelsClose,
    driveAxleHalfTrackFt,
    driveWheelRadiusFt,
  };

  return {
    geometry,
    counts: {
      far: countSubAssembly(farSub),
      medium: countSubAssembly(medSub),
      close: countSubAssembly(closeSub),
    },
  };
}
