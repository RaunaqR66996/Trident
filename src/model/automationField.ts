import type {
  ModuleOperationType,
  NavigationGridConfig,
  NavigationLayoutMode,
  TridentStructuralConfig,
} from '../config/buildingConfig';
import type { StructuralModelData } from './structuralModel';

export type NodeClassification = 'ST' | 'TR' | 'HW' | 'BF' | 'RS';

export type TrafficFlowPolicy =
  | 'bidirectional_single_lane'
  | 'one_way_north'
  | 'one_way_south'
  | 'one_way_east'
  | 'one_way_west'
  | 'reservation_controlled'
  | 'dock_access_only'
  | 'restricted';

export type NodeSubType =
  | 'rack_storage'
  | 'temporary_buffer'
  | 'picking_station'
  | 'replenishment_buffer'
  | 'lift_handover_buffer'
  | 'diagnostic_buffer'
  | 'primary_highway'
  | 'highway_intersection'
  | 'secondary_corridor'
  | 'corridor_intersection'
  | 'maintenance_recovery'
  | 'picking_aisle'
  | 'maintenance_bay'
  | 'pillar_exclusion'
  | 'vertical_lift_shaft';

export type BarcodeType = 'storage' | 'travel' | 'none';

export type TravelDirection = 'N' | 'S' | 'E' | 'W';

export interface NavigationNode {
  readonly id: string;
  readonly floorId: string;
  readonly moduleId: string;
  readonly worldX: number;
  readonly worldZ: number;
  readonly planXFt: number;
  readonly planYFt: number;
  readonly localCol: number;
  readonly localRow: number;
  readonly cellWidthFt: number;
  readonly cellDepthFt: number;
  readonly classification: NodeClassification;
  readonly subType: NodeSubType;
  readonly barcodeType: BarcodeType;
  readonly isIntersection: boolean;
  readonly isTurningLocation: boolean;
  readonly isMaintenanceAccess: boolean;
  readonly allowedDirections: TravelDirection[];
  readonly neighbors: string[];
  readonly obstructed: boolean;
  readonly rackEligible: boolean;
  readonly laneWidthFt: number;
  readonly trafficFlowPolicy: TrafficFlowPolicy;
  readonly reservationZoneId: string | null;
  readonly collisionGroupId: string;
  readonly isSharedBoundaryLane: boolean;
}

export interface DerivedNavigationMetrics {
  readonly cellPitchXFt: number;
  readonly cellPitchZFt: number;
  readonly pillarExclusionHalfXFt: number;
  readonly pillarExclusionHalfZFt: number;
  readonly navEnvelopeHalfFt: number;
}

export interface ModuleNodeCounts {
  readonly total: number;
  readonly ST: number;
  readonly TR: number;
  readonly HW: number;
  readonly BF: number;
  readonly RS: number;
  readonly intersections: number;
  readonly turningLocations: number;
  readonly maintenanceNodes: number;
  readonly storageBarcodes: number;
  readonly travelBarcodes: number;
  readonly storageAreaSqFt: number;
  readonly storageUtilizationPct: number;
}

export interface ModuleValidationReport {
  readonly moduleId: string;
  readonly allIdsUnique: boolean;
  readonly namingConventionValid: boolean;
  readonly zeroTravelInPillarZones: boolean;
  readonly zeroBarcodesInPillarZones: boolean;
  readonly rackClearanceValid: boolean;
  readonly navigableGraphConnected: boolean;
  readonly allRackPositionsAccessible: boolean;
  readonly highwayPortsOpen: {
    readonly N: boolean;
    readonly S: boolean;
    readonly E: boolean;
    readonly W: boolean;
  };
  readonly isValid: boolean;
}

export interface AutomationModuleData {
  readonly moduleId: string;
  readonly floorId: string;
  readonly bayRow: number;
  readonly bayCol: number;
  readonly bayRows: number;
  readonly bayCols: number;
  readonly hasEastPerimeter: boolean;
  readonly hasSouthPerimeter: boolean;
  readonly layoutMode: NavigationLayoutMode;
  readonly operationType: ModuleOperationType;
  readonly gridBoundsLabel: string;
  readonly minWorldX: number;
  readonly maxWorldX: number;
  readonly minWorldZ: number;
  readonly maxWorldZ: number;
  readonly spanXFt: number;
  readonly spanZFt: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly cols: number;
  readonly rows: number;
  readonly stepXFt: number;
  readonly stepZFt: number;
  readonly midColStart: number;
  readonly midColEnd: number;
  readonly midRowStart: number;
  readonly midRowEnd: number;
  readonly nodes: readonly NavigationNode[];
  readonly counts: ModuleNodeCounts;
  readonly validation: ModuleValidationReport;
}

export interface FieldValidationReport {
  readonly moduleCount: number;
  readonly layoutMode: NavigationLayoutMode;
  readonly prototypeValid: boolean;
  readonly allModulesValid: boolean;
  readonly allNodeIdsUnique: boolean;
  readonly zeroPillarZoneViolations: boolean;
  readonly crossModuleHighwayContinuity: boolean;
  readonly globalGraphConnected: boolean;
  readonly boundarySeamsChecked: number;
  readonly boundarySeamsConnected: number;
  readonly duplicateParallelLaneBlocks: number;
  readonly zeroDuplicateParallelLanes: boolean;
  readonly singleNodeIntersections: boolean;
  readonly allRackPositionsAccessibleGlobal: boolean;
  readonly alternateRoutesPreserved: boolean;
}

export interface ExclusionRect {
  readonly minWorldX: number;
  readonly maxWorldX: number;
  readonly minWorldZ: number;
  readonly maxWorldZ: number;
}

export interface AutomationFieldOptions {
  readonly floorId?: string;
  readonly surfaceElevationFt?: number;
  readonly excludeRects?: readonly ExclusionRect[];
  readonly layoutMode?: NavigationLayoutMode;
}

export interface AutomationFieldData {
  readonly floorId: string;
  readonly layoutMode: NavigationLayoutMode;
  readonly surfaceElevationFt: number;
  readonly metrics: DerivedNavigationMetrics;
  readonly bayRows: number;
  readonly bayCols: number;
  readonly modules: readonly AutomationModuleData[];
  readonly moduleById: ReadonlyMap<string, AutomationModuleData>;
  readonly nodes: readonly NavigationNode[];
  readonly nodeById: ReadonlyMap<string, NavigationNode>;
  readonly totalCounts: ModuleNodeCounts;
  readonly validation: FieldValidationReport;
}

export interface FloorOptimizationMetrics {
  readonly floorId: string;
  readonly totalNodes: number;
  readonly storageBarcodes: number;
  readonly storageRackNodes: number;
  readonly bufferNodes: number;
  readonly travelBarcodes: number;
  readonly highwayNodes: number;
  readonly corridorNodes: number;
  readonly restrictedNodes: number;
  readonly intersectionNodes: number;
  readonly storageAreaSqFt: number;
  readonly storageUtilizationPct: number;
  readonly duplicateParallelLaneBlocks: number;
  readonly globalGraphConnected: boolean;
  readonly allRackPositionsAccessibleGlobal: boolean;
}

export interface NavigationOptimizationComparison {
  readonly beforeByFloor: readonly FloorOptimizationMetrics[];
  readonly afterByFloor: readonly FloorOptimizationMetrics[];
  readonly beforeTotal: FloorOptimizationMetrics;
  readonly afterTotal: FloorOptimizationMetrics;
  readonly delta: {
    readonly storageBarcodesDelta: number;
    readonly storageBarcodesPct: number;
    readonly travelBarcodesDelta: number;
    readonly travelBarcodesPct: number;
    readonly highwayNodesDelta: number;
    readonly highwayNodesPct: number;
    readonly recoveredStorageAreaSqFt: number;
    readonly utilizationGainPctPoints: number;
    readonly eliminatedDuplicateBlocks: number;
  };
}

const NODE_ID_REGEX = /^L\d{2}-M\d{2}-(ST|TR|HW|BF|RS)-\d{4}$/;

/**
 * Computes navigation cell pitch and pillar clearance envelopes from configurable placeholders.
 */
export function computeDerivedNavigationMetrics(
  config: TridentStructuralConfig,
): DerivedNavigationMetrics {
  const nav: NavigationGridConfig = config.navigation;
  const col = config.column;

  const cellPitchXFt = Math.max(
    nav.rackLengthXFt + nav.rackClearanceFt,
    nav.robotWidthFt + nav.equipmentClearanceFt,
  );
  const cellPitchZFt = Math.max(
    nav.rackDepthZFt + nav.rackClearanceFt,
    nav.robotLengthFt + nav.equipmentClearanceFt,
  );

  const pillarExclusionHalfXFt = col.widthXFt / 2 + nav.pillarClearanceBufferFt;
  const pillarExclusionHalfZFt = col.depthYFt / 2 + nav.pillarClearanceBufferFt;
  const navEnvelopeHalfFt = Math.max(
    nav.loadedTurningDiameterFt / 2,
    nav.rackLengthXFt / 2,
    nav.rackDepthZFt / 2,
  );

  return {
    cellPitchXFt: Number(cellPitchXFt.toFixed(4)),
    cellPitchZFt: Number(cellPitchZFt.toFixed(4)),
    pillarExclusionHalfXFt: Number(pillarExclusionHalfXFt.toFixed(4)),
    pillarExclusionHalfZFt: Number(pillarExclusionHalfZFt.toFixed(4)),
    navEnvelopeHalfFt: Number(navEnvelopeHalfFt.toFixed(4)),
  };
}

/**
 * Checks if a node center + robot/rack envelope intrudes into any structural column exclusion zone.
 */
export function isInsidePillarExclusionZone(
  worldX: number,
  worldZ: number,
  structuralModel: StructuralModelData,
  metrics: DerivedNavigationMetrics,
): boolean {
  const reachX = metrics.pillarExclusionHalfXFt + metrics.navEnvelopeHalfFt - 1e-4;
  const reachZ = metrics.pillarExclusionHalfZFt + metrics.navEnvelopeHalfFt - 1e-4;

  for (const col of structuralModel.columns) {
    if (Math.abs(worldX - col.worldX) < reachX && Math.abs(worldZ - col.worldZ) < reachZ) {
      return true;
    }
  }
  return false;
}

function buildSecondaryAxisIndices(
  count: number,
  midStart: number,
  midEnd: number,
  rackBlockDepth: number,
): Set<number> {
  const indices = new Set<number>([0, count - 1]);
  const stride = Math.max(2, rackBlockDepth + 1);

  for (let i = midStart - stride; i > 1; i -= stride) {
    indices.add(i);
  }
  for (let i = midEnd + stride; i < count - 2; i += stride) {
    indices.add(i);
  }
  return indices;
}

/**
 * Single-lane horizontal aisle indices (Z-axis rows) inside one module.
 * Shared boundary keeps row 0; only the outer South perimeter bays include row (rows - 1).
 * Adjacent modules share row 0 of the southern neighbor across the seam so no parallel duplicate lanes occur.
 */
function buildSingleLaneHorizontalAisles(
  rows: number,
  midRow: number,
  rackBlockDepth: number,
  hasSouthPerimeter: boolean,
): Set<number> {
  const indices = new Set<number>([0]);
  const stride = Math.max(2, rackBlockDepth + 1);

  for (let r = midRow - stride; r >= 2; r -= stride) {
    indices.add(r);
  }

  let lastNorthIdx = midRow;
  if (hasSouthPerimeter) {
    indices.add(rows - 1);
    for (let r = midRow + stride; r <= rows - 3; r += stride) {
      indices.add(r);
      lastNorthIdx = r;
    }
    if (rows - 1 - lastNorthIdx > stride && rows - 3 > lastNorthIdx) {
      indices.add(Math.min(rows - 3, lastNorthIdx + stride));
    }
  } else {
    for (let r = midRow + stride; r <= rows - 2; r += stride) {
      indices.add(r);
      lastNorthIdx = r;
    }
    if (rows - 2 - lastNorthIdx >= 2) {
      indices.add(rows - 2);
    }
  }

  return indices;
}

/**
 * Single-lane vertical cross-aisles (X-axis cols) preserving multiple cyclic alternate routes
 * without creating parallel duplicate lanes inside a bay or across East-West bay seams.
 */
function buildSingleLaneVerticalAisles(
  cols: number,
  midCol: number,
  hasEastPerimeter: boolean,
): Set<number> {
  const indices = new Set<number>([0]);
  const westCross = Math.floor(midCol / 2);
  if (westCross >= 2 && westCross <= midCol - 2) {
    indices.add(westCross);
  }

  const eastBound = hasEastPerimeter ? cols - 1 : cols;
  const eastCross = midCol + Math.floor((eastBound - midCol) / 2);
  if (eastCross >= midCol + 2 && eastCross <= cols - 3) {
    indices.add(eastCross);
  }

  if (hasEastPerimeter) {
    indices.add(cols - 1);
  }

  return indices;
}

interface RawCellSpec {
  gx: number;
  gz: number;
  worldX: number;
  worldZ: number;
  planXFt: number;
  planYFt: number;
  classification: NodeClassification;
  subType: NodeSubType;
  barcodeType: BarcodeType;
  isIntersection: boolean;
  isTurningLocation: boolean;
  isMaintenanceAccess: boolean;
  obstructed: boolean;
  rackEligible: boolean;
  isSharedBoundaryLane: boolean;
}

export interface ModuleGenerationInput {
  bayRow: number;
  bayCol: number;
  bayRows?: number;
  bayCols?: number;
  moduleId: string;
  floorId?: string;
  layoutMode?: NavigationLayoutMode;
  operationType: ModuleOperationType;
  gridBoundsLabel: string;
  minWorldX: number;
  maxWorldX: number;
  minWorldZ: number;
  maxWorldZ: number;
  structuralModel: StructuralModelData;
  metrics: DerivedNavigationMetrics;
  excludeRects?: readonly ExclusionRect[];
}

/**
 * Generates one self-contained, validated Automation Module template inside a single structural bay.
 */
export function generateAutomationModule(input: ModuleGenerationInput): AutomationModuleData {
  const {
    bayRow,
    bayCol,
    moduleId,
    operationType,
    gridBoundsLabel,
    minWorldX,
    maxWorldX,
    minWorldZ,
    maxWorldZ,
    structuralModel,
    metrics,
    excludeRects,
  } = input;

  const { building, navigation } = structuralModel.config;
  const floorId = input.floorId ?? navigation.floorId;
  const layoutMode: NavigationLayoutMode = input.layoutMode ?? navigation.layoutMode;
  const bayRows = input.bayRows ?? Math.max(1, structuralModel.yLines.length - 1);
  const bayCols = input.bayCols ?? Math.max(1, structuralModel.xLines.length - 1);
  const hasEastPerimeter = bayCol === bayCols - 1;
  const hasSouthPerimeter = bayRow === bayRows - 1;
  const isSingleLane = layoutMode === 'single_lane_optimized';
  const halfLength = building.lengthFt / 2;
  const halfWidth = building.widthFt / 2;

  const spanXFt = maxWorldX - minWorldX;
  const spanZFt = maxWorldZ - minWorldZ;

  const cols = Math.max(6, Math.floor(spanXFt / metrics.cellPitchXFt));
  const rows = Math.max(6, Math.floor(spanZFt / metrics.cellPitchZFt));
  const stepXFt = Number((spanXFt / cols).toFixed(6));
  const stepZFt = Number((spanZFt / rows).toFixed(6));

  const midColEnd = isSingleLane ? Math.floor((cols - 1) / 2) : Math.floor(cols / 2);
  const midColStart = isSingleLane ? midColEnd : Math.max(1, midColEnd - 1);
  const midRowEnd = isSingleLane ? Math.floor((rows - 1) / 2) : Math.floor(rows / 2);
  const midRowStart = isSingleLane ? midRowEnd : Math.max(1, midRowEnd - 1);

  const secCols = isSingleLane
    ? buildSingleLaneVerticalAisles(cols, midColStart, hasEastPerimeter)
    : buildSecondaryAxisIndices(cols, midColStart, midColEnd, navigation.rackBlockDepth);
  const secRows = isSingleLane
    ? buildSingleLaneHorizontalAisles(rows, midRowStart, navigation.rackBlockDepth, hasSouthPerimeter)
    : buildSecondaryAxisIndices(rows, midRowStart, midRowEnd, navigation.rackBlockDepth);

  // Build initial 2D cell grid
  const gridCells: RawCellSpec[][] = [];

  for (let gz = 0; gz < rows; gz++) {
    const rowArr: RawCellSpec[] = [];
    const worldZ = Number((minWorldZ + (gz + 0.5) * stepZFt).toFixed(4));
    const planYFt = Number((worldZ + halfWidth).toFixed(4));

    for (let gx = 0; gx < cols; gx++) {
      const worldX = Number((minWorldX + (gx + 0.5) * stepXFt).toFixed(4));
      const planXFt = Number((worldX + halfLength).toFixed(4));

      const inPillarExclusion = isInsidePillarExclusionZone(
        worldX,
        worldZ,
        structuralModel,
        metrics,
      );

      const inTransferOpening =
        excludeRects?.some(
          (r) =>
            worldX >= r.minWorldX - 0.5 &&
            worldX <= r.maxWorldX + 0.5 &&
            worldZ >= r.minWorldZ - 0.5 &&
            worldZ <= r.maxWorldZ + 0.5,
        ) ?? false;

      const isPrimaryCol = gx >= midColStart && gx <= midColEnd;
      const isPrimaryRow = gz >= midRowStart && gz <= midRowEnd;
      const isPrimary = isPrimaryCol || isPrimaryRow;

      const isOuterPerimeter = isSingleLane
        ? (gx === 0 && bayCol === 0) ||
          (gx === cols - 1 && hasEastPerimeter) ||
          (gz === 0 && bayRow === 0) ||
          (gz === rows - 1 && hasSouthPerimeter)
        : gx === 0 || gx === cols - 1 || gz === 0 || gz === rows - 1;
      const isSharedSeam =
        isSingleLane && ((gx === 0 && bayCol > 0) || (gz === 0 && bayRow > 0));
      const isBoundaryProtected = isOuterPerimeter || isSharedSeam;

      const isSecondaryCol = secCols.has(gx);
      const isSecondaryRow = secRows.has(gz);
      const isSecondary = !isPrimary && (isSecondaryCol || isSecondaryRow);

      let classification: NodeClassification;
      let subType: NodeSubType;
      let barcodeType: BarcodeType;
      let isIntersection = false;
      let isTurningLocation = false;
      let isMaintenanceAccess = false;
      let obstructed = false;
      let rackEligible = false;
      let isSharedBoundaryLane = false;

      if (inPillarExclusion) {
        classification = 'RS';
        subType = 'pillar_exclusion';
        barcodeType = 'none';
        obstructed = true;
      } else if (inTransferOpening) {
        classification = 'RS';
        subType = 'vertical_lift_shaft';
        barcodeType = 'none';
        obstructed = true;
      } else if (isPrimary) {
        classification = 'HW';
        isIntersection =
          (isPrimaryCol && isPrimaryRow) ||
          (isPrimaryCol && isSecondaryRow) ||
          (isPrimaryRow && isSecondaryCol);
        isTurningLocation = isIntersection;
        subType = isIntersection ? 'highway_intersection' : 'primary_highway';
        barcodeType = 'travel';
        isMaintenanceAccess = isOuterPerimeter;
        isSharedBoundaryLane = isSharedSeam;
      } else if (isSecondary) {
        classification = 'TR';
        isIntersection = isSecondaryCol && isSecondaryRow;
        isTurningLocation = isIntersection;
        isMaintenanceAccess = isOuterPerimeter;
        isSharedBoundaryLane = isSharedSeam;
        subType = isOuterPerimeter
          ? 'maintenance_recovery'
          : isIntersection
            ? 'corridor_intersection'
            : 'secondary_corridor';
        barcodeType = 'travel';
      } else {
        // Default storage or temporary buffer cell
        const nearEWHwy = gz === midRowStart - 1 || gz === midRowEnd + 1;
        const nearNSHwy =
          (gx >= midColStart - 2 && gx <= midColStart - 1) ||
          (gx >= midColEnd + 1 && gx <= midColEnd + 2);
        const isDefaultBuffer = nearEWHwy && nearNSHwy;

        if (isDefaultBuffer) {
          classification = 'BF';
          subType = 'temporary_buffer';
        } else {
          classification = 'ST';
          subType = 'rack_storage';
        }
        barcodeType = 'storage';
        rackEligible = true;
      }

      // Apply module operational specialization while strictly preserving HW, boundary TR, RS, and shaft openings
      if (!inPillarExclusion && !inTransferOpening && !isPrimary && !isBoundaryProtected) {
        const inSouthHalf = gz > midRowEnd;
        const inWestHalf = gx < midColStart;
        const isInteriorQuadCenter = isSingleLane
          ? (gx === 2 || gx === cols - 4) && (gz === 4 || gz === 5 || gz === rows - 7 || gz === rows - 6)
          : (gx === Math.floor(midColStart / 2) ||
              gx === Math.floor(midColStart / 2) + 1 ||
              gx === midColEnd + Math.floor((cols - 1 - midColEnd) / 2) ||
              gx === midColEnd + Math.floor((cols - 1 - midColEnd) / 2) + 1) &&
            (gz === Math.floor(midRowStart / 2) ||
              gz === Math.floor(midRowStart / 2) + 1 ||
              gz === midRowEnd + Math.floor((rows - 1 - midRowEnd) / 2) ||
              gz === midRowEnd + Math.floor((rows - 1 - midRowEnd) / 2) + 1);

        if (isSingleLane) {
          if (operationType === 'picking' && inSouthHalf) {
            if (isSecondary) {
              subType = 'picking_aisle';
            } else {
              classification = 'BF';
              subType = 'picking_station';
              barcodeType = 'storage';
              rackEligible = true;
            }
          } else if (operationType === 'replenishment' && inWestHalf) {
            if (!isSecondary) {
              classification = 'BF';
              subType = 'replenishment_buffer';
              barcodeType = 'storage';
              rackEligible = true;
            }
          } else if (operationType === 'vertical_transport') {
            if (isInteriorQuadCenter) {
              classification = 'RS';
              subType = 'vertical_lift_shaft';
              barcodeType = 'none';
              obstructed = true;
              rackEligible = false;
              isIntersection = false;
              isTurningLocation = false;
            } else if (
              classification === 'ST' &&
              (gx === midColStart - 2 || gx === midColEnd + 2 || gx === 1 || gx === cols - 3)
            ) {
              classification = 'BF';
              subType = 'lift_handover_buffer';
              barcodeType = 'storage';
              rackEligible = true;
            }
          } else if (operationType === 'maintenance') {
            if (isSecondary) {
              subType = 'maintenance_bay';
              isMaintenanceAccess = true;
            } else if (classification === 'ST' && gx >= midColStart - 2 && gx <= midColEnd + 2) {
              classification = 'BF';
              subType = 'diagnostic_buffer';
              barcodeType = 'storage';
              rackEligible = true;
            }
          }
        } else {
          // Legacy dual-lane operational specialization
          if (operationType === 'picking' && inSouthHalf) {
            if (gx % 2 === 1 && gz >= midRowEnd + 2 && gz <= rows - 3) {
              classification = 'BF';
              subType = 'picking_station';
              barcodeType = 'storage';
              rackEligible = true;
              isIntersection = false;
              isTurningLocation = false;
            } else {
              classification = 'TR';
              subType = 'picking_aisle';
              barcodeType = 'travel';
              rackEligible = false;
              isIntersection = isSecondaryCol && isSecondaryRow;
              isTurningLocation = true;
            }
          } else if (operationType === 'replenishment' && inWestHalf) {
            if (gz % 2 === 1 && gx >= 2 && gx <= midColStart - 2) {
              classification = 'BF';
              subType = 'replenishment_buffer';
              barcodeType = 'storage';
              rackEligible = true;
              isIntersection = false;
              isTurningLocation = false;
            } else {
              classification = 'TR';
              subType = 'secondary_corridor';
              barcodeType = 'travel';
              rackEligible = false;
              isIntersection = isSecondaryCol && isSecondaryRow;
              isTurningLocation = true;
            }
          } else if (operationType === 'vertical_transport') {
            if (isInteriorQuadCenter) {
              classification = 'RS';
              subType = 'vertical_lift_shaft';
              barcodeType = 'none';
              obstructed = true;
              rackEligible = false;
              isIntersection = false;
              isTurningLocation = false;
            } else if (classification === 'ST' && (gx === midColStart - 2 || gx === midColEnd + 2)) {
              classification = 'BF';
              subType = 'lift_handover_buffer';
              barcodeType = 'storage';
              rackEligible = true;
            }
          } else if (operationType === 'maintenance') {
            if (classification === 'ST') {
              if (gx >= midColStart - 2 && gx <= midColEnd + 2) {
                classification = 'BF';
                subType = 'diagnostic_buffer';
                barcodeType = 'storage';
                rackEligible = true;
              } else {
                classification = 'TR';
                subType = 'maintenance_bay';
                barcodeType = 'travel';
                rackEligible = false;
                isMaintenanceAccess = true;
                isTurningLocation = true;
              }
            }
          }
        }
      }

      rowArr.push({
        gx,
        gz,
        worldX,
        worldZ,
        planXFt,
        planYFt,
        classification,
        subType,
        barcodeType,
        isIntersection,
        isTurningLocation,
        isMaintenanceAccess,
        obstructed,
        rackEligible,
        isSharedBoundaryLane,
      });
    }
    gridCells.push(rowArr);
  }

  // Post-pass in single-lane mode: resolve any ST/BF pocket isolated by dynamic RS shafts/pillars
  // by opening a single-cell TR spur without forming a 2x2 parallel corridor block.
  if (isSingleLane) {
    const isCor = (cx: number, cz: number): boolean => {
      if (cx < 0 || cx >= cols || cz < 0 || cz >= rows) return false;
      const cell = gridCells[cz][cx];
      return !cell.obstructed && (cell.classification === 'HW' || cell.classification === 'TR');
    };
    const wouldMake2x2Corridor = (cx: number, cz: number): boolean => {
      for (const ox of [-1, 0]) {
        for (const oz of [-1, 0]) {
          const x0 = cx + ox;
          const z0 = cz + oz;
          if (x0 < 0 || x0 + 1 >= cols || z0 < 0 || z0 + 1 >= rows) continue;
          const allCor = [
            [x0, z0],
            [x0 + 1, z0],
            [x0, z0 + 1],
            [x0 + 1, z0 + 1],
          ].every(([px, pz]) => (px === cx && pz === cz) || isCor(px, pz));
          if (allCor) return true;
        }
      }
      return false;
    };
    const hasCorNeighbor = (cx: number, cz: number): boolean =>
      isCor(cx - 1, cz) || isCor(cx + 1, cz) || isCor(cx, cz - 1) || isCor(cx, cz + 1);

    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      for (let gz = 0; gz < rows; gz++) {
        for (let gx = 0; gx < cols; gx++) {
          const c = gridCells[gz][gx];
          if (c.obstructed || (c.classification !== 'ST' && c.classification !== 'BF')) continue;
          if (hasCorNeighbor(gx, gz)) continue;

          // If adjacent across an interior boundary seam where neighbor's col 0 / row 0 is open TR, check first
          const acrossEastIsOpen =
            gx === cols - 1 &&
            !hasEastPerimeter &&
            !isInsidePillarExclusionZone(c.worldX + stepXFt, c.worldZ, structuralModel, metrics) &&
            !(excludeRects?.some(
              (r) =>
                c.worldX + stepXFt >= r.minWorldX - 0.5 &&
                c.worldX + stepXFt <= r.maxWorldX + 0.5 &&
                c.worldZ >= r.minWorldZ - 0.5 &&
                c.worldZ <= r.maxWorldZ + 0.5,
            ) ?? false);
          const acrossSouthIsOpen =
            gz === rows - 1 &&
            !hasSouthPerimeter &&
            !isInsidePillarExclusionZone(c.worldX, c.worldZ + stepZFt, structuralModel, metrics) &&
            !(excludeRects?.some(
              (r) =>
                c.worldX >= r.minWorldX - 0.5 &&
                c.worldX <= r.maxWorldX + 0.5 &&
                c.worldZ + stepZFt >= r.minWorldZ - 0.5 &&
                c.worldZ + stepZFt <= r.maxWorldZ + 0.5,
            ) ?? false);
          if (acrossEastIsOpen || acrossSouthIsOpen) continue;

          // Open a single-cell TR spur adjacent to an existing corridor that feeds this isolated pocket
          let bridged = false;
          for (const [dx, dz] of [
            [0, -1],
            [0, 1],
            [-1, 0],
            [1, 0],
          ]) {
            const bx = gx + dx;
            const bz = gz + dz;
            if (bx <= 0 || bx >= cols - 1 || bz <= 0 || bz >= rows - 1) continue;
            const bridge = gridCells[bz][bx];
            if (bridge.obstructed || (bridge.classification !== 'ST' && bridge.classification !== 'BF')) {
              continue;
            }
            if (hasCorNeighbor(bx, bz) && !wouldMake2x2Corridor(bx, bz)) {
              bridge.classification = 'TR';
              bridge.subType = 'secondary_corridor';
              bridge.barcodeType = 'travel';
              bridge.rackEligible = false;
              bridge.isTurningLocation = true;
              bridged = true;
              changed = true;
              break;
            }
          }
          if (!bridged && hasCorNeighbor(gx, gz) === false) {
            // Convert completely trapped clearance pocket adjacent to multiple RS obstacles into buffer-free clearance RS
            if (
              isCor(gx - 1, gz) === false &&
              isCor(gx + 1, gz) === false &&
              isCor(gx, gz - 1) === false &&
              isCor(gx, gz + 1) === false
            ) {
              const adjRsCount = [
                [gx - 1, gz],
                [gx + 1, gz],
                [gx, gz - 1],
                [gx, gz + 1],
              ].filter(
                ([px, pz]) =>
                  px >= 0 && px < cols && pz >= 0 && pz < rows && gridCells[pz][px].obstructed,
              ).length;
              if (adjRsCount >= 2) {
                c.classification = 'RS';
                c.subType = 'pillar_exclusion';
                c.barcodeType = 'none';
                c.obstructed = true;
                c.rackEligible = false;
                changed = true;
              }
            }
          }
        }
      }
      if (!changed) break;
    }
  }

  // Assign deterministic unique IDs per module & classification (e.g., L00-M01-ST-0001)
  const seqCounters: Record<NodeClassification, number> = {
    ST: 0,
    TR: 0,
    HW: 0,
    BF: 0,
    RS: 0,
  };

  const idGrid: string[][] = [];
  for (let gz = 0; gz < rows; gz++) {
    const idRow: string[] = [];
    for (let gx = 0; gx < cols; gx++) {
      const cls = gridCells[gz][gx].classification;
      seqCounters[cls] += 1;
      const seq = String(seqCounters[cls]).padStart(4, '0');
      idRow.push(`${floorId}-${moduleId}-${cls}-${seq}`);
    }
    idGrid.push(idRow);
  }

  const isNavigableCorridor = (c: RawCellSpec) =>
    !c.obstructed && (c.classification === 'HW' || c.classification === 'TR');

  // Construct NavigationNode instances with intra-module graph edges & directional rules
  const nodes: NavigationNode[] = [];
  const countsMutable = {
    total: 0,
    ST: 0,
    TR: 0,
    HW: 0,
    BF: 0,
    RS: 0,
    intersections: 0,
    turningLocations: 0,
    maintenanceNodes: 0,
    storageBarcodes: 0,
    travelBarcodes: 0,
  };

  const deltas: Array<{ dir: TravelDirection; dx: number; dz: number }> = [
    { dir: 'N', dx: 0, dz: -1 },
    { dir: 'S', dx: 0, dz: 1 },
    { dir: 'W', dx: -1, dz: 0 },
    { dir: 'E', dx: 1, dz: 0 },
  ];

  const activeLaneWidthFt = isSingleLane
    ? Number(Math.max(navigation.corridorLaneWidthFt, navigation.robotWidthFt + 0.5).toFixed(2))
    : Number(Math.min(stepXFt, stepZFt).toFixed(2));

  for (let gz = 0; gz < rows; gz++) {
    for (let gx = 0; gx < cols; gx++) {
      const cell = gridCells[gz][gx];
      const id = idGrid[gz][gx];
      const neighbors: string[] = [];
      const allowedDirections: TravelDirection[] = [];

      let trafficFlowPolicy: TrafficFlowPolicy;
      if (cell.obstructed || cell.classification === 'RS') {
        trafficFlowPolicy = 'restricted';
      } else if (cell.classification === 'ST' || cell.classification === 'BF') {
        trafficFlowPolicy = 'dock_access_only';
      } else if (cell.isIntersection) {
        trafficFlowPolicy = 'reservation_controlled';
      } else if (!isSingleLane && cell.classification === 'HW') {
        if (gx === midColStart && !(gz >= midRowStart && gz <= midRowEnd)) {
          trafficFlowPolicy = 'one_way_south';
        } else if (gx === midColEnd && !(gz >= midRowStart && gz <= midRowEnd)) {
          trafficFlowPolicy = 'one_way_north';
        } else if (gz === midRowStart && !(gx >= midColStart && gx <= midColEnd)) {
          trafficFlowPolicy = 'one_way_west';
        } else {
          trafficFlowPolicy = 'one_way_east';
        }
      } else {
        trafficFlowPolicy = 'bidirectional_single_lane';
      }

      if (!cell.obstructed && cell.classification !== 'RS') {
        const selfIsCorridor = isNavigableCorridor(cell);

        for (const { dir, dx, dz } of deltas) {
          const nx = gx + dx;
          const nz = gz + dz;
          if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;

          const neighborCell = gridCells[nz][nx];
          if (neighborCell.obstructed || neighborCell.classification === 'RS') continue;

          const neighborIsCorridor = isNavigableCorridor(neighborCell);

          // Corridor nodes connect to corridor neighbors and adjacent ST/BF dock cells;
          // ST/BF dock cells only connect to adjacent corridor (HW/TR) access nodes.
          if (selfIsCorridor) {
            let dirAllowed = true;
            // Enforce dual-lane directional spine only in legacy_dual_lane mode
            if (
              !isSingleLane &&
              cell.classification === 'HW' &&
              !cell.isIntersection &&
              neighborIsCorridor
            ) {
              if (gx === midColStart && !(gz >= midRowStart && gz <= midRowEnd)) {
                dirAllowed = dir === 'S';
              } else if (gx === midColEnd && !(gz >= midRowStart && gz <= midRowEnd)) {
                dirAllowed = dir === 'N';
              } else if (gz === midRowStart && !(gx >= midColStart && gx <= midColEnd)) {
                dirAllowed = dir === 'W';
              } else if (gz === midRowEnd && !(gx >= midColStart && gx <= midColEnd)) {
                dirAllowed = dir === 'E';
              }
            }
            if (dirAllowed) {
              neighbors.push(idGrid[nz][nx]);
              allowedDirections.push(dir);
            }
          } else if (neighborIsCorridor) {
            neighbors.push(idGrid[nz][nx]);
            allowedDirections.push(dir);
          }
        }
      }

      const reservationZoneId =
        cell.isIntersection && !cell.obstructed
          ? `${floorId}-${moduleId}-RZ-${String(gx).padStart(2, '0')}-${String(gz).padStart(2, '0')}`
          : null;

      let collisionGroupId: string;
      if (reservationZoneId) {
        collisionGroupId = `RZ:${floorId}-${moduleId}-${gx}-${gz}`;
      } else if (cell.classification === 'HW') {
        const isNs = gx >= midColStart && gx <= midColEnd;
        collisionGroupId = `HW:${floorId}-${moduleId}-${isNs ? 'NS' : 'EW'}`;
      } else if (cell.isSharedBoundaryLane) {
        collisionGroupId = `SEAM:${floorId}-${gx === 0 ? `W-${bayRow}-${bayCol}` : `N-${bayRow}-${bayCol}`}`;
      } else {
        collisionGroupId = `${cell.classification}:${floorId}-${moduleId}`;
      }

      const isCorridorNode =
        !cell.obstructed && (cell.classification === 'HW' || cell.classification === 'TR');

      const node: NavigationNode = {
        id,
        floorId,
        moduleId,
        worldX: cell.worldX,
        worldZ: cell.worldZ,
        planXFt: cell.planXFt,
        planYFt: cell.planYFt,
        localCol: gx,
        localRow: gz,
        cellWidthFt: stepXFt,
        cellDepthFt: stepZFt,
        classification: cell.classification,
        subType: cell.subType,
        barcodeType: cell.barcodeType,
        isIntersection: cell.isIntersection,
        isTurningLocation: cell.isTurningLocation,
        isMaintenanceAccess: cell.isMaintenanceAccess,
        allowedDirections,
        neighbors,
        obstructed: cell.obstructed,
        rackEligible: cell.rackEligible,
        laneWidthFt: isCorridorNode ? activeLaneWidthFt : 0,
        trafficFlowPolicy,
        reservationZoneId,
        collisionGroupId,
        isSharedBoundaryLane: cell.isSharedBoundaryLane,
      };

      nodes.push(node);
      countsMutable.total += 1;
      countsMutable[cell.classification] += 1;
      if (cell.isIntersection) countsMutable.intersections += 1;
      if (cell.isTurningLocation) countsMutable.turningLocations += 1;
      if (cell.isMaintenanceAccess) countsMutable.maintenanceNodes += 1;
      if (cell.barcodeType === 'storage') countsMutable.storageBarcodes += 1;
      if (cell.barcodeType === 'travel') countsMutable.travelBarcodes += 1;
    }
  }

  const cellAreaSqFt = stepXFt * stepZFt;
  const storageAreaSqFt = Number((countsMutable.storageBarcodes * cellAreaSqFt).toFixed(2));
  const storageUtilizationPct =
    countsMutable.total > 0
      ? Number(((countsMutable.storageBarcodes / countsMutable.total) * 100).toFixed(2))
      : 0;

  const baseModule: Omit<AutomationModuleData, 'validation'> = {
    moduleId,
    floorId,
    bayRow,
    bayCol,
    bayRows,
    bayCols,
    hasEastPerimeter,
    hasSouthPerimeter,
    layoutMode,
    operationType,
    gridBoundsLabel,
    minWorldX,
    maxWorldX,
    minWorldZ,
    maxWorldZ,
    spanXFt,
    spanZFt,
    centerX: Number(((minWorldX + maxWorldX) / 2).toFixed(4)),
    centerZ: Number(((minWorldZ + maxWorldZ) / 2).toFixed(4)),
    cols,
    rows,
    stepXFt,
    stepZFt,
    midColStart,
    midColEnd,
    midRowStart,
    midRowEnd,
    nodes,
    counts: {
      ...countsMutable,
      storageAreaSqFt,
      storageUtilizationPct,
    },
  };

  const validation = validateAutomationModule(baseModule, structuralModel, metrics);

  return {
    ...baseModule,
    validation,
  };
}

/**
 * Validates one Automation Module for unique naming, pillar clearance, rack access,
 * highway port continuity, and navigable graph connectivity.
 */
export function validateAutomationModule(
  mod: Omit<AutomationModuleData, 'validation'>,
  structuralModel: StructuralModelData,
  metrics: DerivedNavigationMetrics,
): ModuleValidationReport {
  const nodeMap = new Map<string, NavigationNode>();
  let namingConventionValid = true;
  let zeroTravelInPillarZones = true;
  let zeroBarcodesInPillarZones = true;
  let rackClearanceValid = true;

  for (const node of mod.nodes) {
    nodeMap.set(node.id, node);
    if (!NODE_ID_REGEX.test(node.id)) {
      namingConventionValid = false;
    }
    const inPillar = isInsidePillarExclusionZone(
      node.worldX,
      node.worldZ,
      structuralModel,
      metrics,
    );
    if (inPillar) {
      if (node.classification !== 'RS' || node.neighbors.length > 0 || !node.obstructed) {
        zeroTravelInPillarZones = false;
      }
      if (node.barcodeType !== 'none') {
        zeroBarcodesInPillarZones = false;
      }
    }
    if (node.rackEligible && inPillar) {
      rackClearanceValid = false;
    }
  }

  const allIdsUnique = nodeMap.size === mod.nodes.length;

  // Verify every ST and BF position has at least one connected navigable corridor neighbor
  // (or sits on a recovered interior E/S seam served by the adjacent shared corridor).
  const allRackPositionsAccessible = mod.nodes
    .filter((n) => n.classification === 'ST' || n.classification === 'BF')
    .every((n) => {
      const hasIntraCorridor = n.neighbors.some((nid) => {
        const nb = nodeMap.get(nid);
        return nb !== undefined && (nb.classification === 'HW' || nb.classification === 'TR');
      });
      if (hasIntraCorridor) return true;
      if (mod.layoutMode === 'single_lane_optimized') {
        const onSharedEastDock = n.localCol === mod.cols - 1 && !mod.hasEastPerimeter;
        const onSharedSouthDock = n.localRow === mod.rows - 1 && !mod.hasSouthPerimeter;
        if (onSharedEastDock || onSharedSouthDock) return true;
      }
      return false;
    });

  // Undirected BFS over HW + TR corridor nodes inside the module
  const corridorNodes = mod.nodes.filter(
    (n) => !n.obstructed && (n.classification === 'HW' || n.classification === 'TR'),
  );
  const undirectedAdj = new Map<string, string[]>();
  for (const n of corridorNodes) {
    if (!undirectedAdj.has(n.id)) undirectedAdj.set(n.id, []);
    for (const nid of n.neighbors) {
      const nb = nodeMap.get(nid);
      if (nb && !nb.obstructed && (nb.classification === 'HW' || nb.classification === 'TR')) {
        undirectedAdj.get(n.id)!.push(nb.id);
        if (!undirectedAdj.has(nb.id)) undirectedAdj.set(nb.id, []);
        undirectedAdj.get(nb.id)!.push(n.id);
      }
    }
  }

  let navigableGraphConnected = corridorNodes.length > 0;
  if (corridorNodes.length > 0) {
    const visited = new Set<string>([corridorNodes[0].id]);
    const queue: string[] = [corridorNodes[0].id];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const nxt of undirectedAdj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    navigableGraphConnected = visited.size === corridorNodes.length;
  }

  const nodeAt = (gx: number, gz: number) => mod.nodes[gz * mod.cols + gx];
  const portOpen = (gx: number, gz: number) => {
    const n = nodeAt(gx, gz);
    return n !== undefined && !n.obstructed && n.classification === 'HW';
  };

  const highwayPortsOpen = {
    N: portOpen(mod.midColStart, 0) && portOpen(mod.midColEnd, 0),
    S: portOpen(mod.midColStart, mod.rows - 1) && portOpen(mod.midColEnd, mod.rows - 1),
    W: portOpen(0, mod.midRowStart) && portOpen(0, mod.midRowEnd),
    E: portOpen(mod.cols - 1, mod.midRowStart) && portOpen(mod.cols - 1, mod.midRowEnd),
  };

  const isValid =
    allIdsUnique &&
    namingConventionValid &&
    zeroTravelInPillarZones &&
    zeroBarcodesInPillarZones &&
    rackClearanceValid &&
    navigableGraphConnected &&
    allRackPositionsAccessible &&
    highwayPortsOpen.N &&
    highwayPortsOpen.S &&
    highwayPortsOpen.E &&
    highwayPortsOpen.W;

  return {
    moduleId: mod.moduleId,
    allIdsUnique,
    namingConventionValid,
    zeroTravelInPillarZones,
    zeroBarcodesInPillarZones,
    rackClearanceValid,
    navigableGraphConnected,
    allRackPositionsAccessible,
    highwayPortsOpen,
    isValid,
  };
}

/**
 * Replicates the validated Automation Module template across every structural bay
 * and stitches cross-module primary highways and boundary corridors into a unified graph.
 */
export function generateAutomationField(
  structuralModel: StructuralModelData,
  moduleAssignments: Readonly<Record<string, ModuleOperationType>> = {},
  options: AutomationFieldOptions = {},
): AutomationFieldData {
  const metrics = computeDerivedNavigationMetrics(structuralModel.config);
  const floorId = options.floorId ?? structuralModel.config.navigation.floorId;
  const layoutMode: NavigationLayoutMode =
    options.layoutMode ?? structuralModel.config.navigation.layoutMode;
  const surfaceElevationFt =
    options.surfaceElevationFt ?? structuralModel.elevations.datumFt;
  const { xLines, yLines } = structuralModel;

  const bayRows = Math.max(0, yLines.length - 1);
  const bayCols = Math.max(0, xLines.length - 1);

  const modules: AutomationModuleData[] = [];
  const moduleById = new Map<string, AutomationModuleData>();
  const moduleGrid: AutomationModuleData[][] = [];

  let moduleSeq = 1;

  for (let r = 0; r < bayRows; r++) {
    const rowModules: AutomationModuleData[] = [];
    const yNorth = yLines[r];
    const ySouth = yLines[r + 1];

    for (let c = 0; c < bayCols; c++) {
      const xWest = xLines[c];
      const xEast = xLines[c + 1];

      const moduleId = `M${String(moduleSeq++).padStart(2, '0')}`;
      const operationType = moduleAssignments[moduleId] ?? 'storage';
      const gridBoundsLabel = `${yNorth.label}–${ySouth.label} / ${xWest.label}–${xEast.label}`;

      const mod = generateAutomationModule({
        bayRow: r,
        bayCol: c,
        bayRows,
        bayCols,
        moduleId,
        floorId,
        layoutMode,
        operationType,
        gridBoundsLabel,
        minWorldX: xWest.worldPositionFt,
        maxWorldX: xEast.worldPositionFt,
        minWorldZ: yNorth.worldPositionFt,
        maxWorldZ: ySouth.worldPositionFt,
        structuralModel,
        metrics,
        excludeRects: options.excludeRects,
      });

      modules.push(mod);
      moduleById.set(moduleId, mod);
      rowModules.push(mod);
    }
    moduleGrid.push(rowModules);
  }

  // Stitch cross-module boundary edges (highways, shared corridors, and recovered boundary ST/BF docks)
  const isCorridor = (n: NavigationNode) => n.classification === 'HW' || n.classification === 'TR';
  const isDock = (n: NavigationNode) => n.classification === 'ST' || n.classification === 'BF';

  const addDirectionalLink = (
    from: NavigationNode,
    to: NavigationNode,
    dir: TravelDirection,
  ) => {
    if (!from.neighbors.includes(to.id)) {
      from.neighbors.push(to.id);
    }
    if (!from.allowedDirections.includes(dir)) {
      from.allowedDirections.push(dir);
    }
  };

  const linkBoundaryPair = (
    a: NavigationNode,
    b: NavigationNode,
    dirAtoB: TravelDirection,
    dirBtoA: TravelDirection,
  ) => {
    if (a.obstructed || b.obstructed) return;
    if (a.classification === 'RS' || b.classification === 'RS') return;

    const aCor = isCorridor(a);
    const bCor = isCorridor(b);
    const validEdge =
      (aCor && bCor) || (aCor && isDock(b)) || (isDock(a) && bCor);
    if (!validEdge) return;

    addDirectionalLink(a, b, dirAtoB);
    addDirectionalLink(b, a, dirBtoA);
  };

  let boundarySeamsChecked = 0;
  let boundarySeamsConnected = 0;
  const requiredHwPortsPerSeam = layoutMode === 'single_lane_optimized' ? 1 : 2;

  // East-West seams between horizontally adjacent structural bays
  for (let r = 0; r < bayRows; r++) {
    for (let c = 0; c < bayCols - 1; c++) {
      const westMod = moduleGrid[r][c];
      const eastMod = moduleGrid[r][c + 1];
      const rows = Math.min(westMod.rows, eastMod.rows);
      let hwConnectedCount = 0;

      for (let gz = 0; gz < rows; gz++) {
        const a = westMod.nodes[gz * westMod.cols + (westMod.cols - 1)];
        const b = eastMod.nodes[gz * eastMod.cols + 0];
        linkBoundaryPair(a, b, 'E', 'W');
        if (a.classification === 'HW' && b.classification === 'HW' && a.neighbors.includes(b.id)) {
          hwConnectedCount += 1;
        }
      }

      boundarySeamsChecked += 1;
      if (hwConnectedCount >= requiredHwPortsPerSeam) {
        boundarySeamsConnected += 1;
      }
    }
  }

  // North-South seams between vertically adjacent structural bays
  for (let r = 0; r < bayRows - 1; r++) {
    for (let c = 0; c < bayCols; c++) {
      const northMod = moduleGrid[r][c];
      const southMod = moduleGrid[r + 1][c];
      const cols = Math.min(northMod.cols, southMod.cols);
      let hwConnectedCount = 0;

      for (let gx = 0; gx < cols; gx++) {
        const a = northMod.nodes[(northMod.rows - 1) * northMod.cols + gx];
        const b = southMod.nodes[gx];
        linkBoundaryPair(a, b, 'S', 'N');
        if (a.classification === 'HW' && b.classification === 'HW' && a.neighbors.includes(b.id)) {
          hwConnectedCount += 1;
        }
      }

      boundarySeamsChecked += 1;
      if (hwConnectedCount >= requiredHwPortsPerSeam) {
        boundarySeamsConnected += 1;
      }
    }
  }

  const allNodes: NavigationNode[] = [];
  const nodeById = new Map<string, NavigationNode>();

  const totalCounts = {
    total: 0,
    ST: 0,
    TR: 0,
    HW: 0,
    BF: 0,
    RS: 0,
    intersections: 0,
    turningLocations: 0,
    maintenanceNodes: 0,
    storageBarcodes: 0,
    travelBarcodes: 0,
    storageAreaSqFt: 0,
  };

  for (const mod of modules) {
    for (const node of mod.nodes) {
      allNodes.push(node);
      nodeById.set(node.id, node);
    }
    totalCounts.total += mod.counts.total;
    totalCounts.ST += mod.counts.ST;
    totalCounts.TR += mod.counts.TR;
    totalCounts.HW += mod.counts.HW;
    totalCounts.BF += mod.counts.BF;
    totalCounts.RS += mod.counts.RS;
    totalCounts.intersections += mod.counts.intersections;
    totalCounts.turningLocations += mod.counts.turningLocations;
    totalCounts.maintenanceNodes += mod.counts.maintenanceNodes;
    totalCounts.storageBarcodes += mod.counts.storageBarcodes;
    totalCounts.travelBarcodes += mod.counts.travelBarcodes;
    totalCounts.storageAreaSqFt += mod.counts.storageAreaSqFt;
  }

  const floorStorageAreaSqFt = Number(totalCounts.storageAreaSqFt.toFixed(2));
  const floorStorageUtilizationPct =
    totalCounts.total > 0
      ? Number(((totalCounts.storageBarcodes / totalCounts.total) * 100).toFixed(2))
      : 0;

  // Global BFS connectivity check over all non-obstructed HW + TR corridor nodes
  const globalCorridorNodes = allNodes.filter(
    (n) => !n.obstructed && (n.classification === 'HW' || n.classification === 'TR'),
  );
  let globalGraphConnected = globalCorridorNodes.length > 0;
  const corridorEdgeSet = new Set<string>();

  for (const curNode of globalCorridorNodes) {
    for (const nxtId of curNode.neighbors) {
      const nxt = nodeById.get(nxtId);
      if (nxt && !nxt.obstructed && (nxt.classification === 'HW' || nxt.classification === 'TR')) {
        const edgeKey = curNode.id < nxt.id ? `${curNode.id}|${nxt.id}` : `${nxt.id}|${curNode.id}`;
        corridorEdgeSet.add(edgeKey);
      }
    }
  }

  if (globalCorridorNodes.length > 0) {
    const visited = new Set<string>([globalCorridorNodes[0].id]);
    const queue: string[] = [globalCorridorNodes[0].id];
    while (queue.length > 0) {
      const curId = queue.shift()!;
      const curNode = nodeById.get(curId);
      if (!curNode) continue;
      for (const nxtId of curNode.neighbors) {
        const nxt = nodeById.get(nxtId);
        if (
          nxt &&
          !nxt.obstructed &&
          (nxt.classification === 'HW' || nxt.classification === 'TR') &&
          !visited.has(nxtId)
        ) {
          visited.add(nxtId);
          queue.push(nxtId);
        }
      }
    }
    globalGraphConnected = visited.size === globalCorridorNodes.length;
  }

  // Global check: count any 2x2 parallel corridor blocks across the assembled floor grid
  let duplicateParallelLaneBlocks = 0;
  if (bayRows > 0 && bayCols > 0) {
    const modCols = modules[0].cols;
    const modRows = modules[0].rows;
    const uniformGrid = modules.every((m) => m.cols === modCols && m.rows === modRows);
    if (uniformGrid) {
      const totalCols = bayCols * modCols;
      const totalRows = bayRows * modRows;
      const corMatrix: boolean[][] = Array.from({ length: totalRows }, () =>
        Array<boolean>(totalCols).fill(false),
      );
      for (const mod of modules) {
        const baseX = mod.bayCol * modCols;
        const baseZ = mod.bayRow * modRows;
        for (const n of mod.nodes) {
          corMatrix[baseZ + n.localRow][baseX + n.localCol] =
            !n.obstructed && (n.classification === 'HW' || n.classification === 'TR');
        }
      }
      for (let gz = 0; gz < totalRows - 1; gz++) {
        for (let gx = 0; gx < totalCols - 1; gx++) {
          if (
            corMatrix[gz][gx] &&
            corMatrix[gz][gx + 1] &&
            corMatrix[gz + 1][gx] &&
            corMatrix[gz + 1][gx + 1]
          ) {
            duplicateParallelLaneBlocks += 1;
          }
        }
      }
    }
  }

  // Global check: every ST and BF position has >= 1 navigable HW/TR neighbor in stitched graph
  const allRackPositionsAccessibleGlobal = allNodes
    .filter((n) => n.classification === 'ST' || n.classification === 'BF')
    .every((n) =>
      n.neighbors.some((nid) => {
        const nb = nodeById.get(nid);
        return nb !== undefined && !nb.obstructed && (nb.classification === 'HW' || nb.classification === 'TR');
      }),
    );

  // Check single-node HWxHW crossing per bay and cyclic alternate routes across modules
  const singleNodeIntersections = modules.every(
    (m) => m.midColStart === m.midColEnd && m.midRowStart === m.midRowEnd,
  );
  const cyclomaticCount =
    globalCorridorNodes.length > 0
      ? corridorEdgeSet.size - globalCorridorNodes.length + 1
      : 0;
  const alternateRoutesPreserved =
    globalGraphConnected && cyclomaticCount >= Math.max(1, modules.length);

  const validation: FieldValidationReport = {
    moduleCount: modules.length,
    layoutMode,
    prototypeValid: modules[0]?.validation.isValid ?? false,
    allModulesValid: modules.length > 0 && modules.every((m) => m.validation.isValid),
    allNodeIdsUnique: nodeById.size === allNodes.length,
    zeroPillarZoneViolations: modules.every(
      (m) => m.validation.zeroTravelInPillarZones && m.validation.zeroBarcodesInPillarZones,
    ),
    crossModuleHighwayContinuity:
      boundarySeamsChecked > 0 && boundarySeamsConnected === boundarySeamsChecked,
    globalGraphConnected,
    boundarySeamsChecked,
    boundarySeamsConnected,
    duplicateParallelLaneBlocks,
    zeroDuplicateParallelLanes: duplicateParallelLaneBlocks === 0,
    singleNodeIntersections,
    allRackPositionsAccessibleGlobal,
    alternateRoutesPreserved,
  };

  return {
    floorId,
    layoutMode,
    surfaceElevationFt,
    metrics,
    bayRows,
    bayCols,
    modules,
    moduleById,
    nodes: allNodes,
    nodeById,
    totalCounts: {
      ...totalCounts,
      storageAreaSqFt: floorStorageAreaSqFt,
      storageUtilizationPct: floorStorageUtilizationPct,
    },
    validation,
  };
}

function summarizeFloorMetrics(field: AutomationFieldData): FloorOptimizationMetrics {
  return {
    floorId: field.floorId,
    totalNodes: field.totalCounts.total,
    storageBarcodes: field.totalCounts.storageBarcodes,
    storageRackNodes: field.totalCounts.ST,
    bufferNodes: field.totalCounts.BF,
    travelBarcodes: field.totalCounts.travelBarcodes,
    highwayNodes: field.totalCounts.HW,
    corridorNodes: field.totalCounts.TR,
    restrictedNodes: field.totalCounts.RS,
    intersectionNodes: field.totalCounts.intersections,
    storageAreaSqFt: field.totalCounts.storageAreaSqFt,
    storageUtilizationPct: field.totalCounts.storageUtilizationPct,
    duplicateParallelLaneBlocks: field.validation.duplicateParallelLaneBlocks,
    globalGraphConnected: field.validation.globalGraphConnected,
    allRackPositionsAccessibleGlobal: field.validation.allRackPositionsAccessibleGlobal,
  };
}

function aggregateFloorMetrics(rows: readonly FloorOptimizationMetrics[]): FloorOptimizationMetrics {
  const sum = rows.reduce(
    (acc, r) => ({
      totalNodes: acc.totalNodes + r.totalNodes,
      storageBarcodes: acc.storageBarcodes + r.storageBarcodes,
      storageRackNodes: acc.storageRackNodes + r.storageRackNodes,
      bufferNodes: acc.bufferNodes + r.bufferNodes,
      travelBarcodes: acc.travelBarcodes + r.travelBarcodes,
      highwayNodes: acc.highwayNodes + r.highwayNodes,
      corridorNodes: acc.corridorNodes + r.corridorNodes,
      restrictedNodes: acc.restrictedNodes + r.restrictedNodes,
      intersectionNodes: acc.intersectionNodes + r.intersectionNodes,
      storageAreaSqFt: acc.storageAreaSqFt + r.storageAreaSqFt,
      duplicateParallelLaneBlocks:
        acc.duplicateParallelLaneBlocks + r.duplicateParallelLaneBlocks,
      globalGraphConnected: acc.globalGraphConnected && r.globalGraphConnected,
      allRackPositionsAccessibleGlobal:
        acc.allRackPositionsAccessibleGlobal && r.allRackPositionsAccessibleGlobal,
    }),
    {
      totalNodes: 0,
      storageBarcodes: 0,
      storageRackNodes: 0,
      bufferNodes: 0,
      travelBarcodes: 0,
      highwayNodes: 0,
      corridorNodes: 0,
      restrictedNodes: 0,
      intersectionNodes: 0,
      storageAreaSqFt: 0,
      duplicateParallelLaneBlocks: 0,
      globalGraphConnected: true,
      allRackPositionsAccessibleGlobal: true,
    },
  );

  return {
    floorId: 'ALL',
    ...sum,
    storageAreaSqFt: Number(sum.storageAreaSqFt.toFixed(2)),
    storageUtilizationPct:
      sum.totalNodes > 0 ? Number(((sum.storageBarcodes / sum.totalNodes) * 100).toFixed(2)) : 0,
  };
}

/**
 * Computes exact Before (legacy_dual_lane) vs After (single_lane_optimized) quantitative metrics
 * across L00, L01, and L02 using identical structural bays, operational roles, and vertical shaft cutouts.
 */
export function computeNavigationOptimizationComparison(
  structuralModel: StructuralModelData,
  moduleAssignments: Readonly<Record<string, ModuleOperationType>> = {},
  floorConfigs: readonly {
    floorId: string;
    surfaceElevationFt: number;
    excludeRects?: readonly ExclusionRect[];
  }[] = [
    { floorId: 'L00', surfaceElevationFt: structuralModel.elevations.datumFt },
    { floorId: 'L01', surfaceElevationFt: 27.0 },
    { floorId: 'L02', surfaceElevationFt: 54.0 },
  ],
): NavigationOptimizationComparison {
  const beforeByFloor = floorConfigs.map((fc) =>
    summarizeFloorMetrics(
      generateAutomationField(structuralModel, moduleAssignments, {
        ...fc,
        layoutMode: 'legacy_dual_lane',
      }),
    ),
  );
  const afterByFloor = floorConfigs.map((fc) =>
    summarizeFloorMetrics(
      generateAutomationField(structuralModel, moduleAssignments, {
        ...fc,
        layoutMode: 'single_lane_optimized',
      }),
    ),
  );

  const beforeTotal = aggregateFloorMetrics(beforeByFloor);
  const afterTotal = aggregateFloorMetrics(afterByFloor);

  const pct = (delta: number, base: number) =>
    base !== 0 ? Number(((delta / base) * 100).toFixed(2)) : 0;

  const storageBarcodesDelta = afterTotal.storageBarcodes - beforeTotal.storageBarcodes;
  const travelBarcodesDelta = afterTotal.travelBarcodes - beforeTotal.travelBarcodes;
  const highwayNodesDelta = afterTotal.highwayNodes - beforeTotal.highwayNodes;

  return {
    beforeByFloor,
    afterByFloor,
    beforeTotal,
    afterTotal,
    delta: {
      storageBarcodesDelta,
      storageBarcodesPct: pct(storageBarcodesDelta, beforeTotal.storageBarcodes),
      travelBarcodesDelta,
      travelBarcodesPct: pct(travelBarcodesDelta, beforeTotal.travelBarcodes),
      highwayNodesDelta,
      highwayNodesPct: pct(highwayNodesDelta, beforeTotal.highwayNodes),
      recoveredStorageAreaSqFt: Number(
        (afterTotal.storageAreaSqFt - beforeTotal.storageAreaSqFt).toFixed(2),
      ),
      utilizationGainPctPoints: Number(
        (afterTotal.storageUtilizationPct - beforeTotal.storageUtilizationPct).toFixed(2),
      ),
      eliminatedDuplicateBlocks:
        beforeTotal.duplicateParallelLaneBlocks - afterTotal.duplicateParallelLaneBlocks,
    },
  };
}
