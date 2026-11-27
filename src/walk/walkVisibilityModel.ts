import type { ZoneVisibilityMap } from '../facility/masterFacilityTypes';
import type { FloorLevelId, VisibilityState } from '../types/viewport';
import type { WalkFloorVisibilityMode, WalkNavigationMode } from './tridentWalkTypes';

export interface ResolvedWalkRenderState {
  readonly isWalkActive: boolean;
  readonly structuralFloorIds: readonly FloorLevelId[];
  readonly equipmentFloorIds: readonly FloorLevelId[];
  readonly floorOpacityOverrides: Readonly<Partial<Record<'L01' | 'L02', number>>>;
  readonly immersiveOpaqueEnvelopes: boolean;
  readonly showRoofs: boolean;
  readonly showExteriorWalls: boolean;
  readonly showInternalPartitions: boolean;
  readonly zoneVisibility: ZoneVisibilityMap;
  readonly effectiveFloorOffsets: Record<FloorLevelId, number>;
  readonly forceEntireFloor: boolean;
  readonly hideNonStructuralEquipment: boolean;
}

const ALL_FLOORS: readonly FloorLevelId[] = ['L00', 'L01', 'L02'];

/**
 * Decouples TRIDENT Walk floor navigation selection (L00/L01/L02 camera elevation & path network)
 * from 3D multi-floor visibility modes so L00/L01/L02 always render as a continuous 3D building
 * in Full Facility mode unless the user explicitly isolates a floor.
 */
export function resolveWalkRenderState(
  walkMode: WalkNavigationMode,
  activeFloorId: FloorLevelId,
  floorVisibilityMode: WalkFloorVisibilityMode,
  engineeringActiveFloors: readonly FloorLevelId[],
  engineeringVisibility: VisibilityState,
  engineeringFloorOffsets: Record<FloorLevelId, number>,
  engineeringZoneVisibility: ZoneVisibilityMap,
): ResolvedWalkRenderState {
  if (walkMode === 'engineering') {
    return {
      isWalkActive: false,
      structuralFloorIds: engineeringActiveFloors,
      equipmentFloorIds: engineeringActiveFloors,
      floorOpacityOverrides: {},
      immersiveOpaqueEnvelopes: false,
      showRoofs: engineeringVisibility.roofs,
      showExteriorWalls: engineeringVisibility.exteriorWalls,
      showInternalPartitions: engineeringVisibility.internalPartitions,
      zoneVisibility: engineeringZoneVisibility,
      effectiveFloorOffsets: engineeringFloorOffsets,
      forceEntireFloor: false,
      hideNonStructuralEquipment: false,
    };
  }

  const allZonesOn: ZoneVisibilityMap = {
    Z01: true,
    Z02: true,
    Z03: true,
    Z04: true,
    Z05: true,
  };

  // Transparent Upper Floors: keep current floor opaque (1.0), tint upper levels selectively
  let floorOpacityOverrides: Partial<Record<'L01' | 'L02', number>> = {
    L01: 1.0,
    L02: 1.0,
  };
  if (floorVisibilityMode === 'transparent_upper') {
    if (activeFloorId === 'L00') {
      floorOpacityOverrides = { L01: 0.26, L02: 0.26 };
    } else if (activeFloorId === 'L01') {
      floorOpacityOverrides = { L01: 1.0, L02: 0.26 };
    }
  }

  const isSingleFloor = floorVisibilityMode === 'current_floor_only';
  const isCutaway = floorVisibilityMode === 'cutaway_view';
  const isStructural = floorVisibilityMode === 'structural_view';
  const isTransparentUpper = floorVisibilityMode === 'transparent_upper';

  const structuralFloorIds: readonly FloorLevelId[] = isSingleFloor
    ? [activeFloorId]
    : ALL_FLOORS;
  const equipmentFloorIds: readonly FloorLevelId[] = isStructural
    ? []
    : isSingleFloor
      ? [activeFloorId]
      : ALL_FLOORS;

  return {
    isWalkActive: true,
    structuralFloorIds,
    equipmentFloorIds,
    floorOpacityOverrides,
    immersiveOpaqueEnvelopes: !isCutaway && !isTransparentUpper,
    showRoofs: !isCutaway && !isTransparentUpper && !isSingleFloor,
    showExteriorWalls: !isCutaway,
    showInternalPartitions: !isCutaway && engineeringVisibility.internalPartitions,
    zoneVisibility: allZonesOn,
    // Always preserve true engineered datums (0 / +27 / +54 ft) during immersive navigation
    effectiveFloorOffsets: { L00: 0, L01: 0, L02: 0 },
    forceEntireFloor: true,
    hideNonStructuralEquipment: isStructural,
  };
}
