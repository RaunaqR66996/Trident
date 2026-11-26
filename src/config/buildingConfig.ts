export interface ProjectMetadata {
  readonly projectName: string;
  readonly clientName: string;
  readonly phase: string;
  readonly stage: string;
  readonly units: 'ft';
  readonly status: string;
}

export interface BuildingDimensionsConfig {
  /** Overall East-West building footprint length in feet. */
  lengthFt: number;
  /** Overall North-South building footprint width in feet. */
  widthFt: number;
  /** Number of planned operational floors (metadata only in Stage 01/02.1). */
  plannedFloors: number;
}

export interface StructuralGridConfig {
  /** Typical center-to-center column spacing along the X (length) axis in feet. */
  spacingXFt: number;
  /** Typical center-to-center column spacing along the Y (width) axis in feet. */
  spacingYFt: number;
  /** Distance structural grid lines extend past the footprint perimeter in feet. */
  gridExtensionFt: number;
  /** Optional prefix prepended to generated column identifiers. */
  columnIdPrefix: string;
}

export interface ColumnConfig {
  /** Column cross-section width along the X axis in feet (placeholder). */
  widthXFt: number;
  /** Column cross-section depth along the Y (world Z) axis in feet (placeholder). */
  depthYFt: number;
  /** Full preliminary vertical column height above datum in feet (placeholder). */
  heightFt: number;
  /** Conceptual steel base plate thickness in feet (placeholder). */
  basePlateThicknessFt: number;
  /** Conceptual base plate projection beyond each column face in feet. */
  basePlateMarginFt: number;
  /** Material / engineering status label shown in the inspector. */
  materialLabel: string;
}

export interface FoundationConfig {
  /** Ground-level Finished Floor Level (FFL) datum elevation in feet. */
  datumElevationFt: number;
  /** Conceptual base slab thickness below datum in feet (placeholder). */
  slabThicknessFt: number;
  /** Conceptual foundation depth below bottom of base slab in feet (placeholder). */
  foundationDepthFt: number;
  /** Conceptual foundation footing step/overhang outside footprint in feet. */
  foundationOverhangFt: number;
  /** Flat site plane margin surrounding the building footprint on all sides in feet. */
  sitePlanePaddingFt: number;
}

export type ModuleOperationType =
  | 'storage'
  | 'picking'
  | 'replenishment'
  | 'vertical_transport'
  | 'maintenance';

export interface ModuleOperationMetadata {
  readonly id: ModuleOperationType;
  readonly label: string;
  readonly shortCode: string;
  readonly accentColor: string;
  readonly tintColor: string;
  readonly description: string;
}

export const MODULE_OPERATION_META: Record<ModuleOperationType, ModuleOperationMetadata> = {
  storage: {
    id: 'storage',
    label: 'Automated Storage',
    shortCode: 'STR',
    accentColor: '#15803d',
    tintColor: '#dcfce7',
    description: 'High-density 2-deep storage rack clusters with buffer staging and dual-lane spine.',
  },
  picking: {
    id: 'picking',
    label: 'Picking Operations',
    shortCode: 'PCK',
    accentColor: '#0369a1',
    tintColor: '#bae6fd',
    description: 'Expanded South-quadrant ergonomic picking lanes and rack presentation buffers.',
  },
  replenishment: {
    id: 'replenishment',
    label: 'Replenishment / Inbound',
    shortCode: 'RPL',
    accentColor: '#b45309',
    tintColor: '#fde68a',
    description: 'Dedicated West-quadrant decant staging buffers and transfer travel corridors.',
  },
  vertical_transport: {
    id: 'vertical_transport',
    label: 'Vertical Transport (VRC)',
    shortCode: 'VTC',
    accentColor: '#7c3aed',
    tintColor: '#ddd6fe',
    description: 'Reserved vertical lift / VRC equipment shafts with handover buffers and service aisles.',
  },
  maintenance: {
    id: 'maintenance',
    label: 'Maintenance & Recovery',
    shortCode: 'MNT',
    accentColor: '#475569',
    tintColor: '#cbd5e1',
    description: 'Open robot recovery corridors, diagnostic buffers, and maintenance access zones.',
  },
};

export type NavigationLayoutMode = 'single_lane_optimized' | 'legacy_dual_lane';

export interface NavigationGridConfig {
  /** Floor identifier prefix used in node IDs (e.g., L00 for ground level). */
  floorId: string;
  /** Single-lane optimized layout (Stage 02.4) vs legacy dual-lane baseline for Before/After comparison. */
  layoutMode: NavigationLayoutMode;
  /** Physical corridor lane width derived from loaded robot movement envelope in feet (placeholder). */
  corridorLaneWidthFt: number;
  /** Preliminary rack footprint length along X in feet (placeholder). */
  rackLengthXFt: number;
  /** Preliminary rack footprint depth along Z in feet (placeholder). */
  rackDepthZFt: number;
  /** Required clearance between adjacent racks / aisles in feet (placeholder). */
  rackClearanceFt: number;
  /** Preliminary robot chassis length in feet (placeholder). */
  robotLengthFt: number;
  /** Preliminary robot chassis width in feet (placeholder). */
  robotWidthFt: number;
  /** Loaded robot turning envelope diameter in feet (placeholder). */
  loadedTurningDiameterFt: number;
  /** General equipment/aisle clearance margin in feet (placeholder). */
  equipmentClearanceFt: number;
  /** Extra safety buffer around every structural column face in feet (placeholder). */
  pillarClearanceBufferFt: number;
  /** Maximum depth (in cells) of contiguous rack clusters between aisles. */
  rackBlockDepth: number;
}

export type FramingSystemType =
  | 'deep_steel_girder'
  | 'long_span_truss'
  | 'hybrid_steel_concrete';

export type FramingDisplayMode = FramingSystemType | 'compare';

export interface FramingSystemMetadata {
  readonly id: FramingSystemType;
  readonly label: string;
  readonly shortCode: string;
  readonly materialSummary: string;
  readonly mepPassThrough: string;
  readonly tradeoffSummary: string;
  readonly accentColor: string;
}

export const FRAMING_SYSTEM_META: Record<FramingSystemType, FramingSystemMetadata> = {
  deep_steel_girder: {
    id: 'deep_steel_girder',
    label: 'Conventional Deep Steel Girders',
    shortCode: 'DSG',
    materialSummary: 'Built-up Structural Steel Plate Girder (Placeholder)',
    mepPassThrough: 'Moderate (web penetrations required)',
    tradeoffSummary: 'Fast erection and shallower profile; requires fireproofing & MEP routing below flange.',
    accentColor: '#1d4ed8',
  },
  long_span_truss: {
    id: 'long_span_truss',
    label: 'Long-Span Steel Trusses',
    shortCode: 'LST',
    materialSummary: 'Open-Web Structural Steel Warren Truss (Placeholder)',
    mepPassThrough: 'High (open web interstitial routing)',
    tradeoffSummary: 'Optimal strength-to-weight for 100 ft spans and open MEP routing; deeper structural zone.',
    accentColor: '#0f766e',
  },
  hybrid_steel_concrete: {
    id: 'hybrid_steel_concrete',
    label: 'Hybrid Steel-Concrete Framing',
    shortCode: 'HSC',
    materialSummary: 'Composite Precast Concrete Stem + Steel Cap (Placeholder)',
    mepPassThrough: 'Low–Moderate (routed below soffit)',
    tradeoffSummary: 'High mass, vibration damping for AMRs, and inherent fire rating; heavier dead load.',
    accentColor: '#7c2d12',
  },
};

export interface StructuralFrameworkConfig {
  /** Active conceptual framing system or 3-system side-by-side comparison mode. */
  framingMode: FramingDisplayMode;
  /** Top-of-structural-steel elevation for the first elevated floor (L01) in feet. */
  firstFloorElevationFt: number;
  /** Top-of-structural-steel elevation for the second elevated floor (L02) in feet. */
  secondFloorElevationFt: number;
  /** Corrugated composite steel decking thickness beneath L01/L02 concrete in feet (placeholder). */
  steelDeckThicknessFt: number;
  /** Independently configurable concrete composite slab thickness for L01 in feet (placeholder). */
  firstFloorSlabThicknessFt: number;
  /** Independently configurable concrete composite slab thickness for L02 in feet (placeholder). */
  secondFloorSlabThicknessFt: number;
  /** Minimum clear operating height reserved below each elevated floor in feet. */
  automationClearHeightFt: number;
  /** Deep steel primary girder depth in feet (placeholder). */
  deepGirderDepthFt: number;
  /** Deep steel primary girder flange width in feet (placeholder). */
  deepGirderWidthFt: number;
  /** Deep steel girder flange thickness in feet (placeholder). */
  deepGirderFlangeThicknessFt: number;
  /** Deep steel girder web thickness in feet (placeholder). */
  deepGirderWebThicknessFt: number;
  /** Long-span steel truss total depth in feet (placeholder). */
  trussDepthFt: number;
  /** Long-span steel truss chord width in feet (placeholder). */
  trussWidthFt: number;
  /** Number of truss bays along a 100 ft span (placeholder). */
  trussPanelCount: number;
  /** Truss chord member thickness in feet (placeholder). */
  trussChordSizeFt: number;
  /** Truss diagonal/vertical web member size in feet (placeholder). */
  trussWebSizeFt: number;
  /** Hybrid steel-concrete girder total depth in feet (placeholder). */
  hybridGirderDepthFt: number;
  /** Hybrid steel-concrete girder stem width in feet (placeholder). */
  hybridGirderWidthFt: number;
  /** Typical secondary infill beam spacing in feet (placeholder). */
  secondaryBeamSpacingFt: number;
  /** Secondary beam depth in feet (placeholder). */
  secondaryBeamDepthFt: number;
  /** Secondary beam flange width in feet (placeholder). */
  secondaryBeamWidthFt: number;
  /** Column-to-girder connection collar radial projection in feet (placeholder). */
  connectionCollarMarginFt: number;
  /** Extra vertical collar/haunch extension below primary soffit in feet (placeholder). */
  connectionCollarHeightPadFt: number;
  /** Structural bays with reserved vertical transport / MEP shaft openings. */
  reservedShaftModuleIds: string[];
}

export interface TridentStructuralConfig {
  metadata: ProjectMetadata;
  building: BuildingDimensionsConfig;
  grid: StructuralGridConfig;
  column: ColumnConfig;
  foundation: FoundationConfig;
  navigation: NavigationGridConfig;
  framework: StructuralFrameworkConfig;
}

export interface ParamRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export const PARAM_LIMITS = {
  lengthFt: { min: 100, max: 3000, step: 10 },
  widthFt: { min: 100, max: 2000, step: 10 },
  spacingXFt: { min: 20, max: 150, step: 5 },
  spacingYFt: { min: 20, max: 150, step: 5 },
  columnWidthXFt: { min: 1, max: 8, step: 0.25 },
  columnDepthYFt: { min: 1, max: 8, step: 0.25 },
  columnHeightFt: { min: 15, max: 150, step: 2 },
  slabThicknessFt: { min: 0.5, max: 5, step: 0.25 },
  foundationDepthFt: { min: 1, max: 20, step: 0.5 },
  rackLengthXFt: { min: 2.5, max: 8, step: 0.25 },
  rackDepthZFt: { min: 2.5, max: 8, step: 0.25 },
  rackClearanceFt: { min: 0.5, max: 4, step: 0.25 },
  robotLengthFt: { min: 2, max: 6, step: 0.2 },
  robotWidthFt: { min: 1.8, max: 5, step: 0.2 },
  loadedTurningDiameterFt: { min: 3, max: 10, step: 0.2 },
  equipmentClearanceFt: { min: 0.5, max: 4, step: 0.25 },
  pillarClearanceBufferFt: { min: 1, max: 10, step: 0.5 },
  corridorLaneWidthFt: { min: 3.0, max: 8.0, step: 0.25 },
  firstFloorElevationFt: { min: 18, max: 40, step: 0.5 },
  secondFloorElevationFt: { min: 36, max: 90, step: 0.5 },
  steelDeckThicknessFt: { min: 0.15, max: 1.0, step: 0.05 },
  firstFloorSlabThicknessFt: { min: 0.25, max: 3.0, step: 0.05 },
  secondFloorSlabThicknessFt: { min: 0.25, max: 3.0, step: 0.05 },
  automationClearHeightFt: { min: 12, max: 30, step: 0.5 },
  deepGirderDepthFt: { min: 3, max: 12, step: 0.5 },
  trussDepthFt: { min: 4, max: 14, step: 0.5 },
  hybridGirderDepthFt: { min: 3, max: 12, step: 0.5 },
  secondaryBeamSpacingFt: { min: 10, max: 50, step: 5 },
  secondaryBeamDepthFt: { min: 1.5, max: 6, step: 0.25 },
} as const satisfies Record<string, ParamRange>;

export const DEFAULT_TRIDENT_CONFIG: TridentStructuralConfig = {
  metadata: {
    projectName: 'PROJECT TRIDENT',
    clientName: 'BLUE SHIP SYNC LLC',
    phase: 'PHASE 02 — WAREHOUSE AUTOMATION ENGINEERING',
    stage: 'STAGE 05.0 — MASTER FACILITY ZONING ARCHITECTURE',
    units: 'ft',
    status: 'PRELIMINARY VISUALIZATION ASSUMPTIONS',
  },
  building: {
    lengthFt: 1000,
    widthFt: 500,
    plannedFloors: 3,
  },
  grid: {
    spacingXFt: 100,
    spacingYFt: 100,
    gridExtensionFt: 32,
    columnIdPrefix: '',
  },
  column: {
    widthXFt: 3.0,
    depthYFt: 3.0,
    heightFt: 72,
    basePlateThicknessFt: 0.25,
    basePlateMarginFt: 0.5,
    materialLabel: 'Dark Grey Concrete Column (Preliminary Visualization Placeholder)',
  },
  foundation: {
    datumElevationFt: 0,
    slabThicknessFt: 1.0,
    foundationDepthFt: 4.0,
    foundationOverhangFt: 2.5,
    sitePlanePaddingFt: 320,
  },
  navigation: {
    floorId: 'L00',
    layoutMode: 'single_lane_optimized',
    corridorLaneWidthFt: 5.0,
    rackLengthXFt: 4.0,
    rackDepthZFt: 4.0,
    rackClearanceFt: 1.0,
    robotLengthFt: 3.2,
    robotWidthFt: 2.6,
    loadedTurningDiameterFt: 5.6,
    equipmentClearanceFt: 1.0,
    pillarClearanceBufferFt: 2.5,
    rackBlockDepth: 2,
  },
  framework: {
    framingMode: 'deep_steel_girder',
    firstFloorElevationFt: 26.0,
    secondFloorElevationFt: 53.0,
    steelDeckThicknessFt: 0.25,
    firstFloorSlabThicknessFt: 0.75,
    secondFloorSlabThicknessFt: 0.75,
    automationClearHeightFt: 18.0,
    deepGirderDepthFt: 6.0,
    deepGirderWidthFt: 2.0,
    deepGirderFlangeThicknessFt: 0.35,
    deepGirderWebThicknessFt: 0.35,
    trussDepthFt: 7.5,
    trussWidthFt: 1.8,
    trussPanelCount: 10,
    trussChordSizeFt: 0.65,
    trussWebSizeFt: 0.4,
    hybridGirderDepthFt: 5.5,
    hybridGirderWidthFt: 2.6,
    secondaryBeamSpacingFt: 20.0,
    secondaryBeamDepthFt: 3.0,
    secondaryBeamWidthFt: 1.2,
    connectionCollarMarginFt: 0.8,
    connectionCollarHeightPadFt: 1.0,
    reservedShaftModuleIds: ['M13', 'M18', 'M33', 'M38'],
  },
};

/** Returns a fresh deep clone of the default Project Trident Stage 02.1 configuration. */
export function cloneDefaultConfig(): TridentStructuralConfig {
  return {
    metadata: { ...DEFAULT_TRIDENT_CONFIG.metadata },
    building: { ...DEFAULT_TRIDENT_CONFIG.building },
    grid: { ...DEFAULT_TRIDENT_CONFIG.grid },
    column: { ...DEFAULT_TRIDENT_CONFIG.column },
    foundation: { ...DEFAULT_TRIDENT_CONFIG.foundation },
    navigation: { ...DEFAULT_TRIDENT_CONFIG.navigation },
    framework: {
      ...DEFAULT_TRIDENT_CONFIG.framework,
      reservedShaftModuleIds: [...DEFAULT_TRIDENT_CONFIG.framework.reservedShaftModuleIds],
    },
  };
}

/** Clamps a numeric parameter to its configured engineering visualization bounds. */
export function clampParam(value: number, range: ParamRange): number {
  if (!Number.isFinite(value)) {
    return range.min;
  }
  return Math.min(range.max, Math.max(range.min, value));
}
