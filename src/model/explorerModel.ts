import type { AutomationFieldData, AutomationModuleData } from './automationField';
import type { StructuralFrameworkData } from './structuralFramework';
import { formatFeetInches, type StructuralModelData } from './structuralModel';
import type {
  FloorLevelId,
  SectionId,
  SectionSelectionState,
  SelectedFloor,
} from '../types/viewport';

export interface FloorExplorerMeta {
  readonly id: FloorLevelId;
  readonly title: string;
  readonly shortLabel: string;
}

export const FLOOR_EXPLORER_META: Record<FloorLevelId, FloorExplorerMeta> = {
  L00: {
    id: 'L00',
    title: 'L00 — Pallet Fulfillment',
    shortLabel: 'Pallet Fulfillment',
  },
  L01: {
    id: 'L01',
    title: 'L01 — Case Fulfillment',
    shortLabel: 'Case Fulfillment',
  },
  L02: {
    id: 'L02',
    title: 'L02 — Each Fulfillment',
    shortLabel: 'Each Fulfillment',
  },
};

export const SECTION_IDS: readonly SectionId[] = ['A', 'B', 'C', 'D', 'E'];

export interface InspectionSectionDef {
  readonly id: SectionId;
  readonly label: string;
  readonly bayColStart: number;
  readonly bayColEnd: number;
  readonly moduleIds: readonly string[];
  readonly minWorldX: number;
  readonly maxWorldX: number;
  readonly minWorldZ: number;
  readonly maxWorldZ: number;
  readonly gridSpanLabel: string;
}

export interface ExplorerBounds3D {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface SelectionInspectionMetrics {
  readonly floorId: SelectedFloor;
  readonly floorTitle: string;
  readonly selectionLabel: string;
  readonly elevationSummary: string;
  readonly grossAreaSqFt: number;
  readonly bayCount: number;
  readonly columnCount: number;
  readonly storageNodeCount: number;
  readonly bufferNodeCount: number;
  readonly travelNodeCount: number;
  readonly highwayNodeCount: number;
  readonly restrictedNodeCount: number;
  readonly totalNodeCount: number;
}

export interface ExplorerSelectionResult {
  readonly selectedFloor: SelectedFloor;
  readonly activeFloorIds: readonly FloorLevelId[];
  readonly activeModuleIds: ReadonlySet<string>;
  readonly activeModules: readonly AutomationModuleData[];
  readonly activeColumnIds: ReadonlySet<string>;
  readonly isEntireFloor: boolean;
  readonly bounds: ExplorerBounds3D;
  readonly metrics: SelectionInspectionMetrics;
}

/**
 * Partitions the structural bay grid along the X-axis into 5 configurable inspection sections (A–E).
 * On the default 10×5 (50-bay) facility, each section contains 2×5 = 10 structural bays.
 */
export function buildInspectionSections(
  groundField: AutomationFieldData,
): InspectionSectionDef[] {
  const bayCols = Math.max(1, groundField.bayCols);
  const sections: InspectionSectionDef[] = [];

  for (let i = 0; i < SECTION_IDS.length; i++) {
    const id = SECTION_IDS[i];
    const colStart = Math.floor((i * bayCols) / SECTION_IDS.length);
    const colEnd = Math.floor(((i + 1) * bayCols) / SECTION_IDS.length) - 1;

    const matching = groundField.modules.filter(
      (m) => m.bayCol >= colStart && m.bayCol <= colEnd,
    );

    if (matching.length === 0) {
      sections.push({
        id,
        label: `Section ${id}`,
        bayColStart: colStart,
        bayColEnd: colStart,
        moduleIds: [],
        minWorldX: 0,
        maxWorldX: 0,
        minWorldZ: 0,
        maxWorldZ: 0,
        gridSpanLabel: '—',
      });
      continue;
    }

    let minWorldX = Infinity;
    let maxWorldX = -Infinity;
    let minWorldZ = Infinity;
    let maxWorldZ = -Infinity;

    for (const m of matching) {
      if (m.minWorldX < minWorldX) minWorldX = m.minWorldX;
      if (m.maxWorldX > maxWorldX) maxWorldX = m.maxWorldX;
      if (m.minWorldZ < minWorldZ) minWorldZ = m.minWorldZ;
      if (m.maxWorldZ > maxWorldZ) maxWorldZ = m.maxWorldZ;
    }

    sections.push({
      id,
      label: `Section ${id}`,
      bayColStart: colStart,
      bayColEnd: colEnd,
      moduleIds: matching.map((m) => m.moduleId),
      minWorldX,
      maxWorldX,
      minWorldZ,
      maxWorldZ,
      gridSpanLabel: `Grid ${colStart + 1}–${colEnd + 2}`,
    });
  }

  return sections;
}

/**
 * Computes visual vertical separation offset for exploded multi-floor viewing.
 * Never mutates engineering elevations stored in StructuralModelData or StructuralFrameworkData.
 */
export function computeFloorVisualOffsetY(
  floorId: FloorLevelId,
  selectedFloor: SelectedFloor,
  floorSeparationFt: number,
): number {
  if (selectedFloor !== 'ALL' || floorSeparationFt <= 0) {
    return 0;
  }
  if (floorId === 'L01') return floorSeparationFt;
  if (floorId === 'L02') return floorSeparationFt * 2;
  return 0;
}

/**
 * Resolves the active floors, structural bays, deduplicated columns, 3D bounding box,
 * and live model-derived inspection metrics for the current Floor & Section Explorer state.
 */
export function resolveExplorerSelection(
  selectedFloor: SelectedFloor,
  selection: SectionSelectionState,
  sections: readonly InspectionSectionDef[],
  structuralModel: StructuralModelData,
  floorFields: readonly AutomationFieldData[],
  framework: StructuralFrameworkData,
  floorSeparationFt: number,
): ExplorerSelectionResult {
  const groundField = floorFields[0];
  const activeFloorIds: FloorLevelId[] =
    selectedFloor === 'ALL' ? ['L00', 'L01', 'L02'] : [selectedFloor];

  const activeModuleIds = new Set<string>();
  let isEntireFloor = false;
  let selectionLabel = 'Entire Floor (50 Bays)';

  if (selection.mode === 'bay' && selection.selectedBayId) {
    const bay = groundField.moduleById.get(selection.selectedBayId);
    if (bay) {
      activeModuleIds.add(bay.moduleId);
      selectionLabel = `Bay ${bay.moduleId} (${bay.gridBoundsLabel})`;
    }
  } else if (selection.mode === 'sections' && selection.selectedSections.length > 0) {
    const picked = selection.selectedSections.filter((sid) =>
      sections.some((s) => s.id === sid && s.moduleIds.length > 0),
    );
    if (picked.length === SECTION_IDS.length) {
      isEntireFloor = true;
      for (const m of groundField.modules) activeModuleIds.add(m.moduleId);
      selectionLabel = `All Sections A–E (${groundField.modules.length} Bays)`;
    } else if (picked.length > 0) {
      for (const sid of picked) {
        const sec = sections.find((s) => s.id === sid);
        sec?.moduleIds.forEach((mid) => activeModuleIds.add(mid));
      }
      selectionLabel =
        picked.length === 1 ? `Section ${picked[0]}` : `Sections ${picked.join(' + ')}`;
    }
  }

  if (activeModuleIds.size === 0) {
    isEntireFloor = true;
    for (const m of groundField.modules) {
      activeModuleIds.add(m.moduleId);
    }
    selectionLabel = `Entire Floor (${groundField.modules.length} Bays)`;
  }

  const activeModules = groundField.modules.filter((m) => activeModuleIds.has(m.moduleId));

  // Resolve exact unique structural columns bordering all active bays
  const activeColumnIds = new Set<string>();
  const xCount = structuralModel.xLines.length;
  for (const mod of activeModules) {
    const corners: Array<[number, number]> = [
      [mod.bayRow, mod.bayCol],
      [mod.bayRow, mod.bayCol + 1],
      [mod.bayRow + 1, mod.bayCol],
      [mod.bayRow + 1, mod.bayCol + 1],
    ];
    for (const [r, c] of corners) {
      const col = structuralModel.columns[r * xCount + c];
      if (col) activeColumnIds.add(col.id);
    }
  }

  // Compute plan area & navigation node sums strictly from active floors & active bays
  const singleFloorAreaSqFt = activeModules.reduce(
    (sum, m) => sum + m.spanXFt * m.spanZFt,
    0,
  );
  const grossAreaSqFt = Number((singleFloorAreaSqFt * activeFloorIds.length).toFixed(2));

  let storageNodeCount = 0;
  let bufferNodeCount = 0;
  let travelNodeCount = 0;
  let highwayNodeCount = 0;
  let restrictedNodeCount = 0;
  let totalNodeCount = 0;

  for (const ff of floorFields) {
    if (!activeFloorIds.includes(ff.floorId as FloorLevelId)) continue;
    for (const mod of ff.modules) {
      if (!activeModuleIds.has(mod.moduleId)) continue;
      storageNodeCount += mod.counts.ST;
      bufferNodeCount += mod.counts.BF;
      travelNodeCount += mod.counts.TR;
      highwayNodeCount += mod.counts.HW;
      restrictedNodeCount += mod.counts.RS;
      totalNodeCount += mod.counts.total;
    }
  }

  // Compute visual 3D bounding box for camera framing
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const mod of activeModules) {
    if (mod.minWorldX < minX) minX = mod.minWorldX;
    if (mod.maxWorldX > maxX) maxX = mod.maxWorldX;
    if (mod.minWorldZ < minZ) minZ = mod.minWorldZ;
    if (mod.maxWorldZ > maxZ) maxZ = mod.maxWorldZ;
  }

  const l01Slab = framework.floorSlabs[1];
  const l02Slab = framework.floorSlabs[2];
  const offL01 = computeFloorVisualOffsetY('L01', selectedFloor, floorSeparationFt);
  const offL02 = computeFloorVisualOffsetY('L02', selectedFloor, floorSeparationFt);

  let minY = Infinity;
  let maxY = -Infinity;

  if (activeFloorIds.includes('L00')) {
    minY = Math.min(minY, structuralModel.elevations.bottomOfFoundationFt);
    maxY = Math.max(maxY, framework.firstFloorElevationFt);
  }
  if (activeFloorIds.includes('L01')) {
    const l01Bot = (l01Slab?.lowestFramingSoffitFt ?? framework.firstFloorElevationFt - 6) + offL01;
    const l01Top = (selectedFloor === 'L01' ? framework.secondFloorElevationFt : framework.firstFloorFflFt + 18) + offL01;
    minY = Math.min(minY, l01Bot);
    maxY = Math.max(maxY, l01Top);
  }
  if (activeFloorIds.includes('L02')) {
    const l02Bot = (l02Slab?.lowestFramingSoffitFt ?? framework.secondFloorElevationFt - 6) + offL02;
    const l02Top = structuralModel.elevations.topOfColumnsFt + offL02;
    minY = Math.min(minY, l02Bot);
    maxY = Math.max(maxY, l02Top);
  }

  const floorTitle =
    selectedFloor === 'ALL'
      ? 'All Levels (L00 · L01 · L02)'
      : FLOOR_EXPLORER_META[selectedFloor].title;

  const elevationSummary =
    selectedFloor === 'ALL'
      ? `L00 ${formatFeetInches(structuralModel.elevations.datumFt, true)} · L01 ${formatFeetInches(framework.firstFloorFflFt, true)} · L02 ${formatFeetInches(framework.secondFloorFflFt, true)}`
      : selectedFloor === 'L00'
        ? `FFL ${formatFeetInches(structuralModel.elevations.datumFt, true)} (Slab-on-Grade)`
        : selectedFloor === 'L01'
          ? `FFL ${formatFeetInches(framework.firstFloorFflFt, true)} (Steel ${formatFeetInches(framework.firstFloorElevationFt, true)})`
          : `FFL ${formatFeetInches(framework.secondFloorFflFt, true)} (Steel ${formatFeetInches(framework.secondFloorElevationFt, true)})`;

  return {
    selectedFloor,
    activeFloorIds,
    activeModuleIds,
    activeModules,
    activeColumnIds,
    isEntireFloor,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
    metrics: {
      floorId: selectedFloor,
      floorTitle,
      selectionLabel,
      elevationSummary,
      grossAreaSqFt,
      bayCount: activeModules.length,
      columnCount: activeColumnIds.size,
      storageNodeCount,
      bufferNodeCount,
      travelNodeCount,
      highwayNodeCount,
      restrictedNodeCount,
      totalNodeCount,
    },
  };
}
