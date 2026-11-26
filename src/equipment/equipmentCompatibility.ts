import type { NavigationNode } from '../model/automationField';
import type { FloorLevelId } from '../types/viewport';
import type {
  CompatibilityCheckItem,
  EquipmentPlacementCheck,
  EquipmentPrototypeDefinition,
  RobotRackCompatibilityReport,
} from './equipmentTypes';

/**
 * Evaluates physical, structural, geometric, and floor-level compatibility between
 * a mobile robot prototype and a transportable storage rack prototype.
 */
export function evaluateRobotRackCompatibility(
  robot: EquipmentPrototypeDefinition,
  rack: EquipmentPrototypeDefinition,
  options: { clearHeightFt?: number } = {},
): RobotRackCompatibilityReport {
  const clearHeightFt = options.clearHeightFt ?? 18.0;
  const payloadMarginLbs = robot.maxPayloadLbs - rack.grossMaxWeightLbs;
  const sharedLevels = robot.compatibleLevels.filter((lvl) =>
    rack.compatibleLevels.includes(lvl),
  );

  const tunnel = rack.underRideTunnel;
  const minTunnelHeightReq = Number((robot.dimensions.heightFt + 0.1).toFixed(2));
  const minTunnelWidthReq = Number((robot.dimensions.widthFt + 0.15).toFixed(2));

  const payloadPass = payloadMarginLbs >= 0;
  const tunnelHeightPass = tunnel !== undefined && tunnel.clearHeightFt >= minTunnelHeightReq;
  const tunnelWidthPass = tunnel !== undefined && tunnel.clearWidthFt >= minTunnelWidthReq;
  const depthBalancePass = rack.dimensions.depthFt >= robot.dimensions.depthFt + 0.1;

  const robotHasLift = robot.dockingInterfaces.some(
    (d) => d.kind === 'top_rotary_lift_plate',
  );
  const rackHasBay = rack.dockingInterfaces.some(
    (d) => d.kind === 'under_chassis_lift_bay',
  );
  const dockingPass = robotHasLift && rackHasBay;
  const levelPass = sharedLevels.length > 0;

  const liftStroke = robot.robotLift?.maxLiftStrokeFt ?? 0.3;
  const loadedHeightFt = Number((rack.dimensions.heightFt + liftStroke).toFixed(2));
  const loadedHeightPass = loadedHeightFt <= clearHeightFt;

  const loadedTurningDiameterFt = Number(
    Math.max(
      rack.turningClearanceDiameterFt,
      robot.turningClearanceDiameterFt,
    ).toFixed(2),
  );

  const checks: CompatibilityCheckItem[] = [
    {
      code: 'PAYLOAD',
      label: 'Payload Capacity vs Rack Gross Weight',
      passed: payloadPass,
      actual: `${robot.maxPayloadLbs.toLocaleString()} lbs`,
      required: `>= ${rack.grossMaxWeightLbs.toLocaleString()} lbs`,
    },
    {
      code: 'TUNNEL_H',
      label: 'Under-Ride Tunnel Vertical Clearance',
      passed: tunnelHeightPass,
      actual: tunnel ? `${tunnel.clearHeightFt.toFixed(2)} ft` : 'N/A',
      required: `>= ${minTunnelHeightReq.toFixed(2)} ft`,
    },
    {
      code: 'TUNNEL_W',
      label: 'Under-Ride Tunnel Width & Chassis Fit',
      passed: tunnelWidthPass && depthBalancePass,
      actual: tunnel
        ? `${tunnel.clearWidthFt.toFixed(2)}W × ${rack.dimensions.depthFt.toFixed(1)}D ft`
        : 'N/A',
      required: `>= ${minTunnelWidthReq.toFixed(2)}W × ${(robot.dimensions.depthFt * 0.85).toFixed(1)}D ft`,
    },
    {
      code: 'DOCK',
      label: 'Lift Platen ↔ Tunnel Docking Match',
      passed: dockingPass,
      actual: dockingPass ? 'Paired' : 'Mismatch',
      required: 'top_rotary_lift_plate ↔ under_chassis_lift_bay',
    },
    {
      code: 'LEVELS',
      label: 'Shared Operational Floor Levels',
      passed: levelPass,
      actual: sharedLevels.length > 0 ? sharedLevels.join(', ') : 'None',
      required: '>= 1 shared floor',
    },
    {
      code: 'HEIGHT',
      label: 'Loaded Height Inside Clear Envelope',
      passed: loadedHeightPass,
      actual: `${loadedHeightFt.toFixed(2)} ft`,
      required: `<= ${clearHeightFt.toFixed(1)} ft`,
    },
  ];

  const compatible = checks.every((c) => c.passed);
  const summary = compatible
    ? `${robot.shortCode} safely carries ${rack.shortCode} on ${sharedLevels.join('/')} (+${payloadMarginLbs.toLocaleString()} lbs payload margin).`
    : `${robot.shortCode} is INCOMPATIBLE with ${rack.shortCode}: ${checks
        .filter((c) => !c.passed)
        .map((c) => c.label)
        .join('; ')}.`;

  return {
    robotId: robot.id,
    rackId: rack.id,
    compatible,
    summary,
    sharedLevels,
    loadedTurningDiameterFt,
    loadedHeightFt,
    payloadMarginLbs,
    checks,
  };
}

/**
 * Evaluates docking compatibility between a mobile robot and an automatic charging station.
 */
export function evaluateRobotChargerCompatibility(
  robot: EquipmentPrototypeDefinition,
  charger: EquipmentPrototypeDefinition,
): { compatible: boolean; sharedLevels: readonly FloorLevelId[]; reason: string } {
  const sharedLevels = robot.compatibleLevels.filter((lvl) =>
    charger.compatibleLevels.includes(lvl),
  );
  const robotHasContacts = robot.dockingInterfaces.some(
    (d) => d.kind === 'rear_charge_contacts',
  );
  const chargerHasContacts = charger.dockingInterfaces.some(
    (d) => d.kind === 'front_spring_brush_contacts',
  );
  const compatible = sharedLevels.length > 0 && robotHasContacts && chargerHasContacts;
  return {
    compatible,
    sharedLevels,
    reason: compatible
      ? `${robot.shortCode} rear busbar mates with ${charger.shortCode} on ${sharedLevels.join('/')}.`
      : `Charging contact or floor-level mismatch between ${robot.shortCode} and ${charger.shortCode}.`,
  };
}

/**
 * Evaluates whether an equipment prototype is eligible for conceptual placement at a
 * specific Phase 01 navigation node on the specified operational floor.
 */
export function evaluateEquipmentNodePlacement(
  equipment: EquipmentPrototypeDefinition,
  node: NavigationNode,
  floorId: FloorLevelId,
  clearHeightFt = 18.0,
): EquipmentPlacementCheck {
  const reasons: string[] = [];

  if (node.obstructed || node.classification === 'RS') {
    reasons.push(`Node ${node.id} is obstructed/restricted (${node.subType}).`);
  }
  if (!equipment.compatibleLevels.includes(floorId)) {
    reasons.push(
      `${equipment.shortCode} is rated for [${equipment.compatibleLevels.join(', ')}], not ${floorId}.`,
    );
  }
  if (!equipment.compatibleNodeTypes.includes(node.classification)) {
    reasons.push(
      `${equipment.shortCode} requires node type [${equipment.compatibleNodeTypes.join(', ')}], got ${node.classification}.`,
    );
  }
  if (equipment.dimensions.heightFt > clearHeightFt) {
    reasons.push(
      `Equipment height ${equipment.dimensions.heightFt.toFixed(2)} ft exceeds ${clearHeightFt.toFixed(1)} ft envelope.`,
    );
  }

  return {
    compatible: reasons.length === 0,
    reasons,
  };
}
