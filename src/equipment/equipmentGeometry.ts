import type {
  EquipmentDimensions,
  EquipmentLodProfile,
  EquipmentPrimitiveSpec,
  EquipmentTypeId,
  UnderRideTunnelSpec,
} from './equipmentTypes';

function box(
  role: EquipmentPrimitiveSpec['role'],
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rot?: readonly [number, number, number],
): EquipmentPrimitiveSpec {
  return {
    shape: 'box',
    role,
    pos: [x, y, z],
    scale: [sx, sy, sz],
    rot,
  };
}

function cyl(
  role: EquipmentPrimitiveSpec['role'],
  x: number,
  y: number,
  z: number,
  diameter: number,
  height: number,
  rot?: readonly [number, number, number],
): EquipmentPrimitiveSpec {
  return {
    shape: 'cylinder',
    role,
    pos: [x, y, z],
    scale: [diameter, height, diameter],
    rot,
  };
}

function buildRackLod(
  dims: EquipmentDimensions,
  tunnel: UnderRideTunnelSpec,
  shelfLevels: number,
  withCubbyDividers: boolean,
  withTimberDeck: boolean,
): EquipmentLodProfile {
  const { widthFt: w, depthFt: d, heightFt: h } = dims;
  const postW = withCubbyDividers ? 0.14 : 0.2;
  const hx = w / 2 - postW / 2;
  const hz = d / 2 - postW / 2;
  const tunnelH = Math.min(tunnel.clearHeightFt, h * 0.32);

  // FAR LOD (2 boxes: frame silhouette + top cap)
  const far: EquipmentPrimitiveSpec[] = [
    box('primaryMetal', 0, h / 2, 0, w * 0.94, h * 0.96, d * 0.94),
    box('accentTrim', 0, tunnelH + 0.08, 0, w, 0.16, d),
  ];

  // MEDIUM LOD: 4 corner legs + bottom rail + evenly spaced shelves
  const medium: EquipmentPrimitiveSpec[] = [
    box('primaryMetal', -hx, h / 2, -hz, postW, h, postW),
    box('primaryMetal', hx, h / 2, -hz, postW, h, postW),
    box('primaryMetal', -hx, h / 2, hz, postW, h, postW),
    box('primaryMetal', hx, h / 2, hz, postW, h, postW),
  ];
  const shelfSpan = Math.max(1.0, h - tunnelH - 0.35);
  const shelfCountMed = Math.max(2, Math.min(4, shelfLevels));
  for (let i = 0; i < shelfCountMed; i++) {
    const sy =
      shelfCountMed === 1
        ? tunnelH
        : tunnelH + (i / (shelfCountMed - 1)) * shelfSpan;
    medium.push(
      box('accentTrim', 0, sy, 0, w - 0.06, 0.12, d - 0.06),
      box('deckSurface', 0, sy + 0.08, 0, w - 0.22, 0.05, d - 0.22),
    );
  }

  // CLOSE LOD: 4 steel uprights, arched skid feet framing clear under-ride tunnel,
  // perimeter load beams, decking panels, diagonal side braces, top tie frame
  const close: EquipmentPrimitiveSpec[] = [
    // 4 uprights
    box('primaryMetal', -hx, h / 2, -hz, postW, h, postW),
    box('primaryMetal', hx, h / 2, -hz, postW, h, postW),
    box('primaryMetal', -hx, h / 2, hz, postW, h, postW),
    box('primaryMetal', hx, h / 2, hz, postW, h, postW),
    // Reinforced skid feet strictly outside tunnel width
    box('darkChassis', -hx, 0.06, 0, postW * 1.45, 0.12, d),
    box('darkChassis', hx, 0.06, 0, postW * 1.45, 0.12, d),
    // End-frame header bars preserving front/back under-ride tunnel entrance
    box('primaryMetal', -hx, tunnelH + 0.08, 0, postW, 0.14, d),
    box('primaryMetal', hx, tunnelH + 0.08, 0, postW, 0.14, d),
    box('primaryMetal', -hx, h - 0.08, 0, postW, 0.14, d),
    box('primaryMetal', hx, h - 0.08, 0, postW, 0.14, d),
    box('primaryMetal', 0, h - 0.08, -hz, w, 0.12, postW),
    box('primaryMetal', 0, h - 0.08, hz, w, 0.12, postW),
    // Side X/diagonal brace struts above tunnel height
    box(
      'primaryMetal',
      -hx,
      tunnelH + shelfSpan * 0.5,
      0,
      0.06,
      0.08,
      Math.hypot(d * 0.85, shelfSpan * 0.75),
      [0.65, 0, 0],
    ),
    box(
      'primaryMetal',
      hx,
      tunnelH + shelfSpan * 0.5,
      0,
      0.06,
      0.08,
      Math.hypot(d * 0.85, shelfSpan * 0.75),
      [-0.65, 0, 0],
    ),
  ];

  // Shelf tiers + retainers
  for (let i = 0; i < shelfLevels; i++) {
    const sy =
      shelfLevels === 1
        ? tunnelH
        : tunnelH + (i / (shelfLevels - 1)) * shelfSpan;
    close.push(
      box('accentTrim', 0, sy, -hz, w - postW, 0.11, 0.1),
      box('accentTrim', 0, sy, hz, w - postW, 0.11, 0.1),
      box(
        withTimberDeck ? 'deckSurface' : 'primaryMetal',
        0,
        sy + 0.07,
        0,
        w - postW * 2 - 0.06,
        0.05,
        d - 0.16,
      ),
    );
    if (withCubbyDividers && i < shelfLevels - 1) {
      const nextY = tunnelH + ((i + 1) / (shelfLevels - 1)) * shelfSpan;
      const divH = Math.max(0.25, nextY - sy - 0.12);
      const midY = sy + 0.09 + divH / 2;
      close.push(
        box('deckSurface', -w * 0.18, midY, 0, 0.04, divH, d * 0.82),
        box('deckSurface', w * 0.18, midY, 0, 0.04, divH, d * 0.82),
      );
    }
  }

  return { far, medium, close };
}

function buildRobotLod(
  dims: EquipmentDimensions,
  platenDia: number,
  isHeavyPallet: boolean,
): EquipmentLodProfile {
  const { widthFt: w, depthFt: d, heightFt: h } = dims;
  const wheelDia = isHeavyPallet ? 0.52 : 0.4;
  const bodyBottom = 0.08;
  const bodyH = Math.max(0.45, h - bodyBottom - 0.14);
  const bodyY = bodyBottom + bodyH / 2;
  const platenH = 0.14;
  const platenY = h - platenH / 2;

  const far: EquipmentPrimitiveSpec[] = [
    box('darkChassis', 0, h * 0.45, 0, w, h * 0.82, d),
    cyl('accentTrim', 0, h * 0.9, 0, platenDia, 0.14),
  ];

  const medium: EquipmentPrimitiveSpec[] = [
    box('darkChassis', 0, bodyY, 0, w * 0.92, bodyH, d * 0.94),
    box('safetyYellow', 0, bodyBottom + 0.1, d / 2 - 0.06, w * 0.88, 0.14, 0.12),
    box('safetyYellow', 0, bodyBottom + 0.1, -d / 2 + 0.06, w * 0.88, 0.14, 0.12),
    cyl('primaryMetal', -w * 0.42, wheelDia / 2, 0, wheelDia, 0.18, [0, 0, Math.PI / 2]),
    cyl('primaryMetal', w * 0.42, wheelDia / 2, 0, wheelDia, 0.18, [0, 0, Math.PI / 2]),
    cyl('accentTrim', 0, platenY, 0, platenDia, platenH),
    box('copperContact', 0, bodyY * 0.75, -d / 2 - 0.02, w * 0.36, 0.14, 0.05),
  ];

  const close: EquipmentPrimitiveSpec[] = [
    // Lower armored chassis pan + upper cowl
    box('darkChassis', 0, bodyBottom + bodyH * 0.38, 0, w * 0.92, bodyH * 0.72, d * 0.92),
    box('primaryMetal', 0, bodyBottom + bodyH * 0.84, 0, w * 0.82, bodyH * 0.24, d * 0.84),
    // Corner wrap safety bumpers
    box('safetyYellow', -w * 0.4, bodyBottom + 0.12, d * 0.44, 0.26, 0.16, 0.22),
    box('safetyYellow', w * 0.4, bodyBottom + 0.12, d * 0.44, 0.26, 0.16, 0.22),
    box('safetyYellow', -w * 0.4, bodyBottom + 0.12, -d * 0.44, 0.26, 0.16, 0.22),
    box('safetyYellow', w * 0.4, bodyBottom + 0.12, -d * 0.44, 0.26, 0.16, 0.22),
    // Front & rear LiDAR safety scanners (angled corner optical pockets)
    cyl('sensorGlass', -w * 0.34, bodyBottom + bodyH * 0.55, d * 0.45, 0.2, 0.16),
    cyl('sensorGlass', w * 0.34, bodyBottom + bodyH * 0.55, -d * 0.45, 0.2, 0.16),
    // Differential drive wheels + caster pods
    cyl('primaryMetal', -w * 0.44, wheelDia / 2, 0, wheelDia, 0.2, [0, 0, Math.PI / 2]),
    cyl('primaryMetal', w * 0.44, wheelDia / 2, 0, wheelDia, 0.2, [0, 0, Math.PI / 2]),
    cyl('darkChassis', 0, 0.12, d * 0.36, 0.22, 0.12, [0, 0, Math.PI / 2]),
    cyl('darkChassis', 0, 0.12, -d * 0.36, 0.22, 0.12, [0, 0, Math.PI / 2]),
    // Rotary lift column + ribbed platen table + rack centering pins
    cyl('darkChassis', 0, platenY - 0.1, 0, platenDia * 0.52, 0.18),
    cyl('accentTrim', 0, platenY, 0, platenDia, platenH),
    cyl('safetyYellow', -platenDia * 0.3, platenY + 0.07, 0, 0.1, 0.06),
    cyl('safetyYellow', platenDia * 0.3, platenY + 0.07, 0, 0.1, 0.06),
    // Rear copper spring-contact charge bars + front LED status strip
    box('copperContact', -w * 0.14, bodyY * 0.72, -d * 0.48, 0.18, 0.14, 0.06),
    box('copperContact', w * 0.14, bodyY * 0.72, -d * 0.48, 0.18, 0.14, 0.06),
    box('sensorGlass', 0, bodyY * 0.92, d * 0.48, w * 0.42, 0.07, 0.04),
  ];

  return { far, medium, close };
}

function buildWorkstationLod(
  dims: EquipmentDimensions,
  variant: 'induction' | 'outbound',
): EquipmentLodProfile {
  const { widthFt: w, depthFt: d, heightFt: h } = dims;
  const gantryH = Math.max(4.5, h);
  const deckY = 3.0;

  const far: EquipmentPrimitiveSpec[] = [
    box('primaryMetal', 0, gantryH * 0.48, 0, w * 0.92, gantryH * 0.92, d * 0.88),
    box('accentTrim', 0, deckY, 0, w, 0.22, d),
    box('safetyYellow', 0, 0.2, 0, w * 1.02, 0.36, d * 1.02),
  ];

  const medium: EquipmentPrimitiveSpec[] = [
    // Operator deck + overhead gantry canopy
    box('deckSurface', 0, 0.08, d * 0.15, w * 0.85, 0.16, d * 0.55),
    box('primaryMetal', -w * 0.46, gantryH / 2, 0, 0.25, gantryH, 0.25),
    box('primaryMetal', w * 0.46, gantryH / 2, 0, 0.25, gantryH, 0.25),
    box('primaryMetal', 0, gantryH - 0.2, 0, w * 0.96, 0.35, 0.55),
    box('accentTrim', 0, deckY, -d * 0.2, w * 0.78, 0.24, d * 0.34),
    // Twin robot presentation bay portals + safety bollards
    box('safetyYellow', -w * 0.36, 1.5, d * 0.46, 0.2, 3.0, 0.2),
    box('safetyYellow', 0, 1.5, d * 0.46, 0.2, 3.0, 0.2),
    box('safetyYellow', w * 0.36, 1.5, d * 0.46, 0.2, 3.0, 0.2),
    // Conveyor / put-wall accent
    box(
      variant === 'induction' ? 'accentTrim' : 'deckSurface',
      variant === 'induction' ? 0 : w * 0.38,
      2.6,
      -d * 0.34,
      variant === 'induction' ? w * 0.55 : w * 0.22,
      variant === 'induction' ? 0.35 : 3.2,
      d * 0.28,
    ),
    box('sensorGlass', -w * 0.22, 4.4, -0.1, 1.4, 0.9, 0.15),
    box('sensorGlass', w * 0.22, gantryH - 0.55, 0.2, 1.2, 0.25, 0.25),
  ];

  const close: EquipmentPrimitiveSpec[] = [
    // Ergonomic operator platform & safety curbing
    box('darkChassis', 0, 0.08, -d * 0.12, w * 0.88, 0.16, d * 0.52),
    box('deckSurface', 0, 0.19, -d * 0.12, w * 0.78, 0.06, d * 0.44),
    // 4-post gantry structure
    box('primaryMetal', -w * 0.46, gantryH / 2, -d * 0.38, 0.24, gantryH, 0.24),
    box('primaryMetal', w * 0.46, gantryH / 2, -d * 0.38, 0.24, gantryH, 0.24),
    box('primaryMetal', -w * 0.46, gantryH / 2, d * 0.22, 0.24, gantryH, 0.24),
    box('primaryMetal', w * 0.46, gantryH / 2, d * 0.22, 0.24, gantryH, 0.24),
    box('primaryMetal', 0, gantryH - 0.18, d * 0.22, w * 0.96, 0.32, 0.32),
    box('primaryMetal', 0, gantryH - 0.18, -d * 0.38, w * 0.96, 0.32, 0.32),
    // Left & right tie beams + barcode scan arch bar
    box('primaryMetal', -w * 0.46, gantryH - 0.18, -d * 0.08, 0.24, 0.32, d * 0.64),
    box('primaryMetal', w * 0.46, gantryH - 0.18, -d * 0.08, 0.24, 0.32, d * 0.64),
    box('accentTrim', 0, gantryH - 0.65, d * 0.22, w * 0.65, 0.2, 0.24),
    // Dual AMR docking bay bollards & light-curtain guards along +Z approach face
    box('safetyYellow', -w * 0.42, 1.65, d * 0.45, 0.22, 3.3, 0.22),
    box('safetyYellow', 0, 1.65, d * 0.45, 0.22, 3.3, 0.22),
    box('safetyYellow', w * 0.42, 1.65, d * 0.45, 0.22, 3.3, 0.22),
    box('safetyYellow', -w * 0.42, 3.3, d * 0.34, 0.18, 0.18, 0.44),
    box('safetyYellow', w * 0.42, 3.3, d * 0.34, 0.18, 0.18, 0.44),
    // Operator bench & HMI console
    box('primaryMetal', 0, deckY, -d * 0.16, w * 0.72, 0.18, 1.5),
    box('darkChassis', -w * 0.26, deckY / 2, -d * 0.16, 0.16, deckY, 0.9),
    box('darkChassis', w * 0.26, deckY / 2, -d * 0.16, 0.16, deckY, 0.9),
    box('darkChassis', -w * 0.12, 4.35, -d * 0.2, 1.65, 1.0, 0.1),
    box('sensorGlass', -w * 0.12, 4.35, -d * 0.18, 1.5, 0.85, 0.08),
    cyl('sensorGlass', w * 0.22, gantryH - 0.45, d * 0.22, 0.24, 0.36),
    // Variant-specific material handling interface (roller infeed vs put-wall + takeaway belt)
    ...(variant === 'induction'
      ? [
          box('darkChassis', -w * 0.28, 2.8, -d * 0.42, 2.2, 0.32, 1.3),
          cyl('primaryMetal', -w * 0.34, 2.98, -d * 0.42, 0.22, 1.2, [Math.PI / 2, 0, 0]),
          cyl('primaryMetal', -w * 0.24, 2.98, -d * 0.42, 0.22, 1.2, [Math.PI / 2, 0, 0]),
          box('accentTrim', w * 0.22, 3.2, -d * 0.4, 1.4, 0.6, 1.0),
        ]
      : [
          box('primaryMetal', w * 0.32, 3.4, -d * 0.32, 1.8, 3.8, 1.1),
          box('accentTrim', w * 0.32, 2.4, -d * 0.3, 1.65, 0.1, 1.15),
          box('accentTrim', w * 0.32, 3.6, -d * 0.3, 1.65, 0.1, 1.15),
          box('darkChassis', -w * 0.34, 2.5, -d * 0.42, 2.1, 0.26, 1.15),
        ]),
  ];

  return { far, medium, close };
}

function buildChargingStationLod(dims: EquipmentDimensions): EquipmentLodProfile {
  const { widthFt: w, depthFt: d, heightFt: h } = dims;
  const cabW = w * 0.82;
  const cabD = d * 0.45;
  const cabH = Math.max(2.6, h - 0.35);

  const far: EquipmentPrimitiveSpec[] = [
    box('primaryMetal', 0, cabH / 2, -d * 0.18, cabW, cabH, cabD),
    box('safetyYellow', 0, 0.12, 0, w, 0.24, d),
  ];

  const medium: EquipmentPrimitiveSpec[] = [
    box('darkChassis', 0, 0.14, 0, w * 0.96, 0.28, d * 0.96),
    box('primaryMetal', 0, 0.28 + cabH / 2, -d * 0.22, cabW, cabH, cabD),
    box('accentTrim', 0, 0.28 + cabH * 0.68, -d * 0.01, cabW * 0.72, cabH * 0.4, 0.08),
    box('copperContact', 0, 0.72, d * 0.04, cabW * 0.48, 0.22, 0.2),
    box('safetyYellow', -w * 0.42, 0.2, d * 0.24, 0.16, 0.26, d * 0.46),
    box('safetyYellow', w * 0.42, 0.2, d * 0.24, 0.16, 0.26, d * 0.46),
  ];

  const close: EquipmentPrimitiveSpec[] = [
    // Heavy base plinth + power rectifier cabinet + louvered top cap
    box('darkChassis', 0, 0.14, -d * 0.15, w * 0.96, 0.28, d * 0.65),
    box('primaryMetal', 0, 0.28 + cabH / 2, -d * 0.22, cabW, cabH, cabD),
    box('darkChassis', 0, 0.28 + cabH + 0.08, -d * 0.22, cabW * 1.04, 0.16, cabD * 1.06),
    // Front access panel, cooling louvers, status screen & stack light beacon
    box('accentTrim', 0, 0.28 + cabH * 0.58, 0.01, cabW * 0.74, cabH * 0.56, 0.06),
    box('sensorGlass', 0, 0.28 + cabH * 0.7, 0.05, cabW * 0.42, 0.46, 0.05),
    cyl('sensorGlass', 0, 0.28 + cabH + 0.34, -d * 0.22, 0.26, 0.36),
    // Spring-loaded copper collector pads & insulator cradle at robot chassis height
    box('darkChassis', 0, 0.68, 0.06, cabW * 0.6, 0.42, 0.18),
    box('copperContact', -cabW * 0.16, 0.68, 0.18, 0.2, 0.2, 0.14),
    box('copperContact', cabW * 0.16, 0.68, 0.18, 0.2, 0.2, 0.14),
    // Floor wheel alignment rails + corner impact bollards
    box('safetyYellow', -w * 0.4, 0.14, d * 0.24, 0.14, 0.22, d * 0.5),
    box('safetyYellow', w * 0.4, 0.14, d * 0.24, 0.14, 0.22, d * 0.5),
    cyl('safetyYellow', -w * 0.46, 0.75, d * 0.44, 0.2, 1.5),
    cyl('safetyYellow', w * 0.46, 0.75, d * 0.44, 0.2, 1.5),
    box('darkChassis', -w * 0.46, 0.05, d * 0.44, 0.36, 0.1, 0.36),
    box('darkChassis', w * 0.46, 0.05, d * 0.44, 0.36, 0.1, 0.36),
    box('deckSurface', 0, 0.03, d * 0.24, w * 0.68, 0.06, d * 0.48),
  ];

  return { far, medium, close };
}

export function buildEquipmentLodProfile(
  id: EquipmentTypeId,
  dims: EquipmentDimensions,
  tunnel?: UnderRideTunnelSpec,
  platenDia?: number,
): EquipmentLodProfile {
  const safeTunnel: UnderRideTunnelSpec = tunnel ?? {
    clearWidthFt: dims.widthFt * 0.76,
    clearDepthFt: dims.depthFt * 0.85,
    clearHeightFt: 1.25,
  };

  switch (id) {
    case 'mpu_pallet_rack':
      return buildRackLod(dims, safeTunnel, 2, false, true);
    case 'mcu_case_rack':
      return buildRackLod(dims, safeTunnel, 4, false, false);
    case 'msu_each_rack':
      return buildRackLod(dims, safeTunnel, 6, true, false);
    case 'heavy_pallet_robot':
      return buildRobotLod(dims, platenDia ?? 2.1, true);
    case 'rack_transport_robot':
      return buildRobotLod(dims, platenDia ?? 1.75, false);
    case 'induction_workstation':
      return buildWorkstationLod(dims, 'induction');
    case 'outbound_picking_workstation':
      return buildWorkstationLod(dims, 'outbound');
    case 'automatic_charging_station':
      return buildChargingStationLod(dims);
  }
}
