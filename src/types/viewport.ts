export type ViewPreset =
  | 'isometric'
  | 'top'
  | 'front'
  | 'side'
  | 'perspective'
  | 'walkthrough'
  | 'exploded'
  | 'equipment';

export type ProjectionMode = 'orthographic' | 'perspective';

export type FieldScope = 'all' | 'single';

export type FloorLevelId = 'L00' | 'L01' | 'L02';

export type SelectedFloor = 'ALL' | FloorLevelId;

export type SectionId = 'A' | 'B' | 'C' | 'D' | 'E';

export type SectionSelectionMode = 'entire' | 'sections' | 'bay';

export interface SectionSelectionState {
  mode: SectionSelectionMode;
  selectedSections: SectionId[];
  selectedBayId: string | null;
}

export interface AxisClipPlaneState {
  enabled: boolean;
  positionFt: number;
  flip: boolean;
}

export interface ClippingPlanesState {
  x: AxisClipPlaneState;
  y: AxisClipPlaneState;
  z: AxisClipPlaneState;
}

export interface SlabControlState {
  showGroundSlab: boolean;
  showFirstFloorSlab: boolean;
  showSecondFloorSlab: boolean;
  showSteelDecking: boolean;
  slabOpacity: number;
  activeBarcodeFloor: 'all' | FloorLevelId;
  explodeFactor: number;
  floorSeparationFt: number;
}

export interface VisibilityState {
  columns: boolean;
  concreteSlabs: boolean;
  steelDecking: boolean;
  primaryGirders: boolean;
  secondaryBeams: boolean;
  trusses: boolean;
  structuralConnections: boolean;
  automationGrid: boolean;
  loadPaths: boolean;
  shaftReservations: boolean;
  grid: boolean;
  dimensions: boolean;
  moduleBoundaries: boolean;
  primaryHighways: boolean;
  secondaryHighways: boolean;
  intersections: boolean;
  storageBarcodes: boolean;
  travelBarcodes: boolean;
  restrictedLocations: boolean;
  deployedRacks: boolean;
  deployedRobots: boolean;
  deployedStations: boolean;
  deployedCharging: boolean;
  facilityZones: boolean;
  zoneLabels: boolean;
  exteriorWalls: boolean;
  interiorWalls: boolean;
  roofs: boolean;
  orientationIndicator: boolean;
  inboundOperations: boolean;
  inboundPathways: boolean;
  inboundMaintenanceEnvelopes: boolean;
  reserveStorage: boolean;
  reserveReplenishmentFlows: boolean;
  reserveTrafficLanes: boolean;
  outboundOperations: boolean;
  outboundStreams: boolean;
  outboundExceptions: boolean;
  verticalTransport: boolean;
  verticalMaintenanceEnvelopes: boolean;
}
