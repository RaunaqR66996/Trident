import type { TridentStructuralConfig } from '../config/buildingConfig';

export interface GridLineAxis {
  readonly index: number;
  readonly label: string;
  /** Architectural plan position in feet measured from the West/North origin (0..span). */
  readonly planPositionFt: number;
  /** Centered Three.js world coordinate in feet (-span/2..+span/2). */
  readonly worldPositionFt: number;
}

export type ColumnStructuralRole = 'Corner' | 'Perimeter' | 'Interior';

export interface ColumnInstanceData {
  readonly id: string;
  readonly sequenceIndex: number;
  readonly gridRow: string;
  readonly gridCol: string;
  readonly gridIntersection: string;
  readonly rowIndex: number;
  readonly colIndex: number;
  /** Architectural plan X coordinate in feet (0..lengthFt, West to East). */
  readonly planXFt: number;
  /** Architectural plan Y coordinate in feet (0..widthFt, North to South). */
  readonly planYFt: number;
  /** Centered Three.js world X coordinate in feet. */
  readonly worldX: number;
  /** Centered Three.js world Z coordinate in feet. */
  readonly worldZ: number;
  /** Vertical midpoint Y coordinate in Three.js feet (datumFt + heightFt / 2). */
  readonly centerYFt: number;
  readonly baseElevationFt: number;
  readonly topElevationFt: number;
  readonly widthXFt: number;
  readonly depthYFt: number;
  readonly heightFt: number;
  readonly role: ColumnStructuralRole;
  readonly tributaryAreaSqFt: number;
}

export interface StructuralElevations {
  readonly datumFt: number;
  readonly topOfSlabFt: number;
  readonly bottomOfSlabFt: number;
  readonly bottomOfFoundationFt: number;
  readonly topOfColumnsFt: number;
}

export interface StructuralValidationReport {
  readonly allIdsUnique: boolean;
  readonly columnCountMatchesGrid: boolean;
  readonly allAlignedToGrid: boolean;
  readonly allWithinFootprint: boolean;
  readonly tributaryAreaMatchesFootprint: boolean;
}

export interface StructuralModelData {
  readonly config: TridentStructuralConfig;
  readonly footprintAreaSqFt: number;
  readonly plannedGrossFloorAreaSqFt: number;
  readonly xLines: readonly GridLineAxis[];
  readonly yLines: readonly GridLineAxis[];
  readonly baysX: number;
  readonly baysY: number;
  readonly isUniformGridX: boolean;
  readonly isUniformGridY: boolean;
  readonly columns: readonly ColumnInstanceData[];
  readonly columnById: ReadonlyMap<string, ColumnInstanceData>;
  readonly elevations: StructuralElevations;
  readonly validation: StructuralValidationReport;
}

const EPSILON = 1e-6;

/**
 * Converts a 0-based row index to standard architectural grid letters
 * (0 -> 'A', 25 -> 'Z', 26 -> 'AA', 27 -> 'AB', etc.).
 */
export function indexToGridLetters(index: number): string {
  if (index < 0 || !Number.isInteger(index)) {
    throw new RangeError(`Grid index must be a non-negative integer, received ${index}`);
  }
  let n = index;
  let result = '';
  do {
    result = String.fromCharCode(65 + (n % 26)) + result;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return result;
}

/**
 * Generates grid axis positions along a total building span.
 * Starts at 0, increments by `spacingFt` while strictly below `totalSpanFt - EPSILON`,
 * and always terminates at the exact `totalSpanFt` perimeter boundary.
 */
export function generateAxisPositions(totalSpanFt: number, spacingFt: number): number[] {
  if (totalSpanFt <= 0 || spacingFt <= 0) {
    throw new RangeError('Building span and grid spacing must be positive numbers.');
  }
  const positions: number[] = [0];
  let current = spacingFt;
  while (current < totalSpanFt - EPSILON) {
    positions.push(Number(current.toFixed(6)));
    current += spacingFt;
  }
  positions.push(Number(totalSpanFt.toFixed(6)));
  return positions;
}

/**
 * Formats a measurement in feet into architectural feet-and-inches notation (e.g., 1,000'-0").
 */
export function formatFeetInches(feetValue: number, signed = false): string {
  const absVal = Math.abs(feetValue);
  const totalInches = Math.round(absVal * 12);
  const wholeFeet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;

  const signPrefix =
    totalInches === 0 ? (signed ? '+' : '') : feetValue < 0 ? '-' : signed ? '+' : '';

  return `${signPrefix}${wholeFeet.toLocaleString('en-US')}'-${inches}"`;
}

/**
 * Generates the complete parametric Stage 01 structural model:
 * footprint metrics, elevation datum stack, X/Y structural grid axes,
 * uniquely identified columns at every grid intersection, and geometric self-checks.
 */
export function generateStructuralModel(config: TridentStructuralConfig): StructuralModelData {
  const { building, grid, column, foundation } = config;

  const lengthFt = Math.max(1, building.lengthFt);
  const widthFt = Math.max(1, building.widthFt);
  const spacingXFt = Math.max(1, grid.spacingXFt);
  const spacingYFt = Math.max(1, grid.spacingYFt);

  const halfLength = lengthFt / 2;
  const halfWidth = widthFt / 2;

  const rawXPositions = generateAxisPositions(lengthFt, spacingXFt);
  const rawYPositions = generateAxisPositions(widthFt, spacingYFt);

  const xLines: GridLineAxis[] = rawXPositions.map((pos, idx) => ({
    index: idx,
    label: String(idx + 1),
    planPositionFt: pos,
    worldPositionFt: Number((pos - halfLength).toFixed(6)),
  }));

  const yLines: GridLineAxis[] = rawYPositions.map((pos, idx) => ({
    index: idx,
    label: indexToGridLetters(idx),
    planPositionFt: pos,
    worldPositionFt: Number((pos - halfWidth).toFixed(6)),
  }));

  const baysX = Math.max(0, xLines.length - 1);
  const baysY = Math.max(0, yLines.length - 1);

  const isUniformGridX =
    baysX > 0 &&
    xLines
      .slice(1)
      .every((line, i) => Math.abs(line.planPositionFt - xLines[i].planPositionFt - spacingXFt) < 1e-4);

  const isUniformGridY =
    baysY > 0 &&
    yLines
      .slice(1)
      .every((line, i) => Math.abs(line.planPositionFt - yLines[i].planPositionFt - spacingYFt) < 1e-4);

  const datumFt = foundation.datumElevationFt;
  const topOfSlabFt = datumFt;
  const bottomOfSlabFt = datumFt - foundation.slabThicknessFt;
  const bottomOfFoundationFt = bottomOfSlabFt - foundation.foundationDepthFt;
  const topOfColumnsFt = datumFt + column.heightFt;

  const elevations: StructuralElevations = {
    datumFt,
    topOfSlabFt,
    bottomOfSlabFt,
    bottomOfFoundationFt,
    topOfColumnsFt,
  };

  const colPadWidth = Math.max(2, String(xLines.length).length);
  const columns: ColumnInstanceData[] = [];
  const columnById = new Map<string, ColumnInstanceData>();

  let sequenceIndex = 1;

  for (let r = 0; r < yLines.length; r++) {
    const yLine = yLines[r];
    const isRowEdge = r === 0 || r === yLines.length - 1;

    const prevY = r === 0 ? yLine.planPositionFt : (yLines[r - 1].planPositionFt + yLine.planPositionFt) / 2;
    const nextY =
      r === yLines.length - 1
        ? yLine.planPositionFt
        : (yLine.planPositionFt + yLines[r + 1].planPositionFt) / 2;
    const tributaryDepthFt = nextY - prevY;

    for (let c = 0; c < xLines.length; c++) {
      const xLine = xLines[c];
      const isColEdge = c === 0 || c === xLines.length - 1;

      const prevX = c === 0 ? xLine.planPositionFt : (xLines[c - 1].planPositionFt + xLine.planPositionFt) / 2;
      const nextX =
        c === xLines.length - 1
          ? xLine.planPositionFt
          : (xLine.planPositionFt + xLines[c + 1].planPositionFt) / 2;
      const tributaryWidthFt = nextX - prevX;

      const paddedCol = xLine.label.padStart(colPadWidth, '0');
      const id = `${grid.columnIdPrefix}${yLine.label}-${paddedCol}`;

      const role: ColumnStructuralRole =
        isRowEdge && isColEdge ? 'Corner' : isRowEdge || isColEdge ? 'Perimeter' : 'Interior';

      const colData: ColumnInstanceData = {
        id,
        sequenceIndex: sequenceIndex++,
        gridRow: yLine.label,
        gridCol: xLine.label,
        gridIntersection: `${yLine.label} / ${xLine.label}`,
        rowIndex: r,
        colIndex: c,
        planXFt: xLine.planPositionFt,
        planYFt: yLine.planPositionFt,
        worldX: xLine.worldPositionFt,
        worldZ: yLine.worldPositionFt,
        centerYFt: Number((datumFt + column.heightFt / 2).toFixed(6)),
        baseElevationFt: datumFt,
        topElevationFt: topOfColumnsFt,
        widthXFt: column.widthXFt,
        depthYFt: column.depthYFt,
        heightFt: column.heightFt,
        role,
        tributaryAreaSqFt: Number((tributaryWidthFt * tributaryDepthFt).toFixed(4)),
      };

      columns.push(colData);
      columnById.set(id, colData);
    }
  }

  const footprintAreaSqFt = lengthFt * widthFt;
  const plannedGrossFloorAreaSqFt = footprintAreaSqFt * building.plannedFloors;

  const totalTributaryArea = columns.reduce((acc, col) => acc + col.tributaryAreaSqFt, 0);

  const validation: StructuralValidationReport = {
    allIdsUnique: columnById.size === columns.length,
    columnCountMatchesGrid: columns.length === xLines.length * yLines.length,
    allAlignedToGrid: columns.every((col) => {
      const xLine = xLines[col.colIndex];
      const yLine = yLines[col.rowIndex];
      return (
        Math.abs(col.worldX - xLine.worldPositionFt) < EPSILON &&
        Math.abs(col.worldZ - yLine.worldPositionFt) < EPSILON
      );
    }),
    allWithinFootprint: columns.every(
      (col) =>
        col.planXFt >= -EPSILON &&
        col.planXFt <= lengthFt + EPSILON &&
        col.planYFt >= -EPSILON &&
        col.planYFt <= widthFt + EPSILON,
    ),
    tributaryAreaMatchesFootprint: Math.abs(totalTributaryArea - footprintAreaSqFt) < 1e-2,
  };

  return {
    config,
    footprintAreaSqFt,
    plannedGrossFloorAreaSqFt,
    xLines,
    yLines,
    baysX,
    baysY,
    isUniformGridX,
    isUniformGridY,
    columns,
    columnById,
    elevations,
    validation,
  };
}
