import type { TridentStructuralConfig } from '../config/buildingConfig';
import type { FloorLevelId } from '../types/viewport';
import type { AmrRobotModel } from './amrRobotTypes';
import type { StorageRackModel } from './storageRackTypes';

export interface FloorNavigationClearanceEnvelope {
  readonly floorId: FloorLevelId;
  readonly rackModelCode: string;
  readonly amrModelCode: string;
  readonly straightLine: {
    readonly corridorLaneWidthFt: number;
    readonly unloadedWidthFt: number;
    readonly loadedWidthFt: number;
    readonly requiredStraightWidthFt: number;
    readonly marginFt: number;
    readonly compatible: boolean;
  };
  readonly rotational: {
    readonly unloadedTurningDiameterFt: number;
    readonly loadedTurningDiameterFt: number;
    readonly rotationalSafetyBufferFt: number;
    readonly requiredTurningClearRadiusFt: number;
    readonly requiredTurningZoneDiameterFt: number;
    readonly workstationTurnClearRadiusFt: number;
    readonly transferHandoverPadFt: number;
    readonly bareCorridorRotationAllowed: boolean;
    readonly dedicatedTurningZonesRequired: boolean;
  };
  readonly docking: {
    readonly tunnelWidthMarginFt: number;
    readonly openPassThroughDepthMarginFt: number;
    readonly insertionMode: 'open_ended_z_axis';
    readonly sideEntryAllowed: boolean;
    readonly stationAisleMinFt: number;
  };
}

const FLOOR_ROTATIONAL_SAFETY_BUFFER_FT: Readonly<Record<FloorLevelId, number>> = {
  L00: 1.0,
  L01: 0.85,
  L02: 0.75,
};

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Computes equipment-specific navigation envelopes per operational floor,
 * explicitly distinguishing straight-line corridor travel compatibility from
 * rotational turning and station/rack docking compatibility.
 */
export function buildFloorNavigationEnvelope(
  floorId: FloorLevelId,
  rack: StorageRackModel,
  amr: AmrRobotModel,
  config: TridentStructuralConfig,
): FloorNavigationClearanceEnvelope {
  const corridorLaneWidthFt = config.navigation.corridorLaneWidthFt;
  const loadedWidthFt = round2(Math.max(rack.params.widthFt, amr.params.widthFt));
  const minStraightSideClearanceFt = 0.6;
  const requiredStraightWidthFt = round2(loadedWidthFt + minStraightSideClearanceFt);
  const straightMarginFt = round2(corridorLaneWidthFt - loadedWidthFt);
  const straightCompatible = straightMarginFt >= minStraightSideClearanceFt - 1e-4;

  const loadedTurningDiameterFt = round2(
    Math.max(amr.unloadedTurningEnvelopeFt, rack.loadedTurningEnvelopeFt),
  );
  const safetyBufferFt = FLOOR_ROTATIONAL_SAFETY_BUFFER_FT[floorId];
  const requiredTurningZoneDiameterFt = round2(loadedTurningDiameterFt + 2 * safetyBufferFt);
  const requiredTurningClearRadiusFt = round2(requiredTurningZoneDiameterFt / 2);
  const workstationTurnClearRadiusFt = round2(loadedTurningDiameterFt / 2 + 1.5);
  const transferHandoverPadFt = loadedTurningDiameterFt;

  // Bare 5.0 ft single-lane corridors cannot accommodate 360-degree loaded rotation
  const bareCorridorRotationAllowed = corridorLaneWidthFt >= loadedTurningDiameterFt;

  return {
    floorId,
    rackModelCode: rack.modelCode,
    amrModelCode: amr.modelCode,
    straightLine: {
      corridorLaneWidthFt: round2(corridorLaneWidthFt),
      unloadedWidthFt: amr.params.widthFt,
      loadedWidthFt,
      requiredStraightWidthFt,
      marginFt: straightMarginFt,
      compatible: straightCompatible,
    },
    rotational: {
      unloadedTurningDiameterFt: amr.unloadedTurningEnvelopeFt,
      loadedTurningDiameterFt,
      rotationalSafetyBufferFt: safetyBufferFt,
      requiredTurningClearRadiusFt,
      requiredTurningZoneDiameterFt,
      workstationTurnClearRadiusFt,
      transferHandoverPadFt,
      bareCorridorRotationAllowed,
      dedicatedTurningZonesRequired: !bareCorridorRotationAllowed,
    },
    docking: {
      tunnelWidthMarginFt: round2(rack.underRideTunnelFt.clearWidthFt - amr.params.widthFt),
      openPassThroughDepthMarginFt: round2(
        rack.underRideTunnelFt.openPassThroughDepthFt - amr.params.depthFt,
      ),
      insertionMode: rack.underRideTunnelFt.entryMode,
      sideEntryAllowed: false,
      stationAisleMinFt: round2(loadedTurningDiameterFt + 0.5),
    },
  };
}
