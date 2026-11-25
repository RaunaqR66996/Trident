import {
  FRAMING_SYSTEM_META,
  type FramingDisplayMode,
  type FramingSystemType,
  type StructuralFrameworkConfig,
} from '../config/buildingConfig';
import type { AutomationFieldData } from './automationField';
import type { StructuralModelData } from './structuralModel';

export type StructuralMemberKind =
  | 'primary_girder'
  | 'truss'
  | 'secondary_beam'
  | 'connection';

export type MemberOrientation = 'EW' | 'NS' | 'NODE';

export interface Point3Ft {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface StructuralMemberData {
  readonly id: string;
  readonly kind: StructuralMemberKind;
  readonly floorId: string;
  readonly framingSystem: FramingSystemType;
  readonly orientation: MemberOrientation;
  readonly moduleId?: string;
  readonly isShaftHeader?: boolean;
  readonly startPos: Point3Ft;
  readonly endPos: Point3Ft;
  readonly centerPos: Point3Ft;
  readonly centerToCenterSpanFt: number;
  readonly clearSpanFt: number;
  readonly widthFt: number;
  readonly depthFt: number;
  readonly topElevationFt: number;
  readonly bottomElevationFt: number;
  readonly clearHeightBelowFt: number;
  readonly profileLabel: string;
  readonly materialLabel: string;
  readonly connectedMemberIds: string[];
  readonly connectedColumnIds: string[];
  readonly panelCount?: number;
}

export interface ShaftReservation {
  readonly id: string;
  readonly floorId: string;
  readonly moduleId: string;
  readonly purpose: string;
  readonly minWorldX: number;
  readonly maxWorldX: number;
  readonly minWorldZ: number;
  readonly maxWorldZ: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly widthFt: number;
  readonly depthFt: number;
  readonly headerBeamIds: string[];
}

export interface FloorSlabLevelData {
  readonly floorId: 'L00' | 'L01' | 'L02';
  readonly label: string;
  readonly systemType: 'slab_on_grade' | 'composite_concrete_deck';
  readonly topOfSteelFt: number;
  readonly deckBottomFt: number;
  readonly deckTopFt: number;
  readonly deckThicknessFt: number;
  readonly concreteBottomFt: number;
  readonly topElevationFt: number;
  readonly concreteThicknessFt: number;
  readonly totalFloorBuildFt: number;
  readonly lowestFramingSoffitFt: number | null;
  readonly clearHeightAboveFt: number;
  readonly clearHeightBelowFt: number | null;
}

export type LoadPathTier = 'secondary' | 'primary' | 'column' | 'foundation';

export interface LoadPathSegment {
  readonly id: string;
  readonly tier: LoadPathTier;
  readonly start: Point3Ft;
  readonly end: Point3Ft;
  readonly framingSystem?: FramingSystemType;
}

export interface SystemComparisonMetrics {
  readonly system: FramingSystemType;
  readonly label: string;
  readonly shortCode: string;
  readonly primaryDepthFt: number;
  readonly primaryWidthFt: number;
  readonly spanToDepthRatio: number;
  readonly soffitElevationFt: number;
  readonly automationClearHeightFt: number;
  readonly clearanceMarginFt: number;
  readonly envelopeClear: boolean;
  readonly mepPassThrough: string;
  readonly materialSummary: string;
  readonly tradeoffSummary: string;
}

export interface FrameworkValidationReport {
  readonly totalMembers: number;
  readonly primaryCount: number;
  readonly trussCount: number;
  readonly secondaryCount: number;
  readonly connectionCount: number;
  readonly shaftCount: number;
  readonly allIdsUnique: boolean;
  readonly allPrimaryAnchoredToColumns: boolean;
  readonly allSecondaryAnchoredToPrimary: boolean;
  readonly envelopeClearanceSatisfied: boolean;
  readonly noExposedBeamsAboveSlabs: boolean;
  readonly shaftsClearOfBeams: boolean;
  readonly verticalLoadPathContinuous: boolean;
  readonly lowestSoffitFt: number;
  readonly l00ClearHeadroomFt: number;
  readonly l01ClearHeadroomFt: number;
  readonly clearanceMarginFt: number;
}

export interface StructuralFrameworkData {
  readonly floorId: string;
  readonly framingMode: FramingDisplayMode;
  readonly firstFloorElevationFt: number;
  readonly secondFloorElevationFt: number;
  readonly firstFloorFflFt: number;
  readonly secondFloorFflFt: number;
  readonly automationClearHeightFt: number;
  readonly floorSlabs: readonly FloorSlabLevelData[];
  readonly members: readonly StructuralMemberData[];
  readonly memberById: ReadonlyMap<string, StructuralMemberData>;
  readonly primaryMembers: readonly StructuralMemberData[];
  readonly secondaryBeams: readonly StructuralMemberData[];
  readonly connections: readonly StructuralMemberData[];
  readonly shafts: readonly ShaftReservation[];
  readonly loadPaths: readonly LoadPathSegment[];
  readonly comparison: readonly SystemComparisonMetrics[];
  readonly columnConnectedMembers: ReadonlyMap<string, readonly string[]>;
  readonly validation: FrameworkValidationReport;
}

function getSystemDims(
  system: FramingSystemType,
  fw: StructuralFrameworkConfig,
): { depthFt: number; widthFt: number; profileLabel: string } {
  if (system === 'long_span_truss') {
    return {
      depthFt: fw.trussDepthFt,
      widthFt: fw.trussWidthFt,
      profileLabel: `Warren Truss ${fw.trussDepthFt.toFixed(1)} ft D × ${fw.trussWidthFt.toFixed(1)} ft W (${fw.trussPanelCount} panels)`,
    };
  }
  if (system === 'hybrid_steel_concrete') {
    return {
      depthFt: fw.hybridGirderDepthFt,
      widthFt: fw.hybridGirderWidthFt,
      profileLabel: `Hybrid Girder ${fw.hybridGirderDepthFt.toFixed(1)} ft D × ${fw.hybridGirderWidthFt.toFixed(1)} ft W`,
    };
  }
  return {
    depthFt: fw.deepGirderDepthFt,
    widthFt: fw.deepGirderWidthFt,
    profileLabel: `Steel Plate Girder ${fw.deepGirderDepthFt.toFixed(1)} ft D × ${fw.deepGirderWidthFt.toFixed(1)} ft W`,
  };
}

function resolveBayFramingSystem(
  bayColIndex: number,
  totalBaysX: number,
  mode: FramingDisplayMode,
): FramingSystemType {
  if (mode !== 'compare') {
    return mode;
  }
  const z1 = Math.max(1, Math.round(totalBaysX * 0.3));
  const z2 = Math.max(z1 + 1, Math.round(totalBaysX * 0.7));
  if (bayColIndex < z1) return 'deep_steel_girder';
  if (bayColIndex < z2) return 'long_span_truss';
  return 'hybrid_steel_concrete';
}

function resolveNsLineFramingSystem(
  colIndex: number,
  totalBaysX: number,
  mode: FramingDisplayMode,
): FramingSystemType {
  if (mode !== 'compare') {
    return mode;
  }
  const z1 = Math.max(1, Math.round(totalBaysX * 0.3));
  const z2 = Math.max(z1 + 1, Math.round(totalBaysX * 0.7));
  if (colIndex <= z1) return 'deep_steel_girder';
  if (colIndex <= z2) return 'long_span_truss';
  return 'hybrid_steel_concrete';
}

function linkMembersBidirectional(a: StructuralMemberData, b: StructuralMemberData) {
  if (!a.connectedMemberIds.includes(b.id)) {
    a.connectedMemberIds.push(b.id);
  }
  if (!b.connectedMemberIds.includes(a.id)) {
    b.connectedMemberIds.push(a.id);
  }
}

/**
 * Generates the conceptual multi-level structural framework and composite floor slabs:
 * L00 slab-on-grade, L01 & L02 primary/secondary framing + steel decking + composite concrete slabs,
 * vertical material transfer shaft openings, continuous column load paths, and 3-system comparisons.
 */
export function generateStructuralFramework(
  structuralModel: StructuralModelData,
  automationField: AutomationFieldData,
): StructuralFrameworkData {
  const { config, xLines, yLines, baysX, baysY, columns, elevations } = structuralModel;
  const fw = config.framework;
  const colCfg = config.column;
  const clearLimitEl = fw.automationClearHeightFt;

  const l00Ffl = elevations.datumFt;
  const l01SteelTop = fw.firstFloorElevationFt;
  const l01DeckTop = Number((l01SteelTop + fw.steelDeckThicknessFt).toFixed(4));
  const l01Ffl = Number((l01DeckTop + fw.firstFloorSlabThicknessFt).toFixed(4));

  const l02SteelTop = fw.secondFloorElevationFt;
  const l02DeckTop = Number((l02SteelTop + fw.steelDeckThicknessFt).toFixed(4));
  const l02Ffl = Number((l02DeckTop + fw.secondFloorSlabThicknessFt).toFixed(4));

  const members: StructuralMemberData[] = [];
  const memberById = new Map<string, StructuralMemberData>();
  const primaryMembers: StructuralMemberData[] = [];
  const secondaryBeams: StructuralMemberData[] = [];
  const connections: StructuralMemberData[] = [];
  const shafts: ShaftReservation[] = [];
  const loadPaths: LoadPathSegment[] = [];

  const columnConnectedMembers = new Map<string, string[]>();
  for (const col of columns) {
    columnConnectedMembers.set(col.id, []);
  }

  const registerMember = (m: StructuralMemberData) => {
    members.push(m);
    memberById.set(m.id, m);
    if (m.kind === 'primary_girder' || m.kind === 'truss') {
      primaryMembers.push(m);
    } else if (m.kind === 'secondary_beam') {
      secondaryBeams.push(m);
    } else {
      connections.push(m);
    }
  };

  const buildElevatedFramingLevel = (
    levelId: 'L01' | 'L02',
    topEl: number,
    floorBelowFfl: number,
  ): number => {
    let levelLowestSoffit = topEl - fw.secondaryBeamDepthFt;

    // 1. Column-to-Beam Connections
    const connectionByColId = new Map<string, StructuralMemberData>();
    for (const col of columns) {
      const sys = resolveNsLineFramingSystem(col.colIndex, baysX, fw.framingMode);
      const sysDims = getSystemDims(sys, fw);
      const connDepth = sysDims.depthFt + fw.connectionCollarHeightPadFt;
      const connWidth = colCfg.widthXFt + fw.connectionCollarMarginFt * 2;
      const connId = `${levelId}-CN-${col.id}`;
      const bottomEl = Number((topEl - connDepth).toFixed(4));

      const conn: StructuralMemberData = {
        id: connId,
        kind: 'connection',
        floorId: levelId,
        framingSystem: sys,
        orientation: 'NODE',
        startPos: { x: col.worldX, y: topEl, z: col.worldZ },
        endPos: { x: col.worldX, y: bottomEl, z: col.worldZ },
        centerPos: {
          x: col.worldX,
          y: Number((topEl - connDepth / 2).toFixed(4)),
          z: col.worldZ,
        },
        centerToCenterSpanFt: 0,
        clearSpanFt: 0,
        widthFt: connWidth,
        depthFt: connDepth,
        topElevationFt: topEl,
        bottomElevationFt: bottomEl,
        clearHeightBelowFt: Number((bottomEl - floorBelowFfl).toFixed(4)),
        profileLabel: `Collar Seat ${connWidth.toFixed(1)}×${connWidth.toFixed(1)}×${connDepth.toFixed(1)} ft`,
        materialLabel:
          sys === 'hybrid_steel_concrete'
            ? 'Concrete Corbel + Steel Dowel Collar (Placeholder)'
            : 'Bolted Moment/Shear Collar Plate Assembly (Placeholder)',
        connectedMemberIds: [],
        connectedColumnIds: [col.id],
      };

      registerMember(conn);
      connectionByColId.set(col.id, conn);
      columnConnectedMembers.get(col.id)!.push(conn.id);
    }

    // 2. Primary Girders / Trusses — East-West spans
    const ewGrid = new Map<string, StructuralMemberData>();
    const colPad = Math.max(2, String(xLines.length).length);

    for (let r = 0; r < yLines.length; r++) {
      const yLine = yLines[r];
      for (let c = 0; c < baysX; c++) {
        const xW = xLines[c];
        const xE = xLines[c + 1];
        const sys = resolveBayFramingSystem(c, baysX, fw.framingMode);
        const dims = getSystemDims(sys, fw);
        const kind: StructuralMemberKind =
          sys === 'long_span_truss' ? 'truss' : 'primary_girder';
        const prefix = sys === 'long_span_truss' ? 'TR' : 'PG';

        const wColId = `${config.grid.columnIdPrefix}${yLine.label}-${xW.label.padStart(colPad, '0')}`;
        const eColId = `${config.grid.columnIdPrefix}${yLine.label}-${xE.label.padStart(colPad, '0')}`;
        const id = `${levelId}-${prefix}-${yLine.label}-${xW.label.padStart(colPad, '0')}-${xE.label.padStart(colPad, '0')}`;

        const startX = Number((xW.worldPositionFt + colCfg.widthXFt / 2).toFixed(4));
        const endX = Number((xE.worldPositionFt - colCfg.widthXFt / 2).toFixed(4));
        const c2cSpan = Number((xE.worldPositionFt - xW.worldPositionFt).toFixed(4));
        const clearSpan = Number(Math.max(1, endX - startX).toFixed(4));
        const centerX = Number(((startX + endX) / 2).toFixed(4));
        const centerY = Number((topEl - dims.depthFt / 2).toFixed(4));
        const bottomEl = Number((topEl - dims.depthFt).toFixed(4));
        levelLowestSoffit = Math.min(levelLowestSoffit, bottomEl);

        const girder: StructuralMemberData = {
          id,
          kind,
          floorId: levelId,
          framingSystem: sys,
          orientation: 'EW',
          startPos: { x: startX, y: centerY, z: yLine.worldPositionFt },
          endPos: { x: endX, y: centerY, z: yLine.worldPositionFt },
          centerPos: { x: centerX, y: centerY, z: yLine.worldPositionFt },
          centerToCenterSpanFt: c2cSpan,
          clearSpanFt: clearSpan,
          widthFt: dims.widthFt,
          depthFt: dims.depthFt,
          topElevationFt: topEl,
          bottomElevationFt: bottomEl,
          clearHeightBelowFt: Number((bottomEl - floorBelowFfl).toFixed(4)),
          profileLabel: dims.profileLabel,
          materialLabel: FRAMING_SYSTEM_META[sys].materialSummary,
          connectedMemberIds: [],
          connectedColumnIds: [wColId, eColId],
          panelCount: sys === 'long_span_truss' ? fw.trussPanelCount : undefined,
        };

        registerMember(girder);
        ewGrid.set(`${r}:${c}`, girder);

        const wConn = connectionByColId.get(wColId);
        const eConn = connectionByColId.get(eColId);
        if (wConn) linkMembersBidirectional(girder, wConn);
        if (eConn) linkMembersBidirectional(girder, eConn);
        columnConnectedMembers.get(wColId)?.push(girder.id);
        columnConnectedMembers.get(eColId)?.push(girder.id);

        loadPaths.push(
          {
            id: `LP-${girder.id}-W`,
            tier: 'primary',
            start: { x: centerX, y: centerY, z: yLine.worldPositionFt },
            end: { x: xW.worldPositionFt, y: centerY, z: yLine.worldPositionFt },
            framingSystem: sys,
          },
          {
            id: `LP-${girder.id}-E`,
            tier: 'primary',
            start: { x: centerX, y: centerY, z: yLine.worldPositionFt },
            end: { x: xE.worldPositionFt, y: centerY, z: yLine.worldPositionFt },
            framingSystem: sys,
          },
        );
      }
    }

    // 3. Primary Girders / Trusses — North-South spans
    const nsGrid = new Map<string, StructuralMemberData>();
    for (let c = 0; c < xLines.length; c++) {
      const xLine = xLines[c];
      for (let r = 0; r < baysY; r++) {
        const yN = yLines[r];
        const yS = yLines[r + 1];
        const sys = resolveNsLineFramingSystem(c, baysX, fw.framingMode);
        const dims = getSystemDims(sys, fw);
        const kind: StructuralMemberKind =
          sys === 'long_span_truss' ? 'truss' : 'primary_girder';
        const prefix = sys === 'long_span_truss' ? 'TR' : 'PG';

        const nColId = `${config.grid.columnIdPrefix}${yN.label}-${xLine.label.padStart(colPad, '0')}`;
        const sColId = `${config.grid.columnIdPrefix}${yS.label}-${xLine.label.padStart(colPad, '0')}`;
        const id = `${levelId}-${prefix}-${xLine.label.padStart(colPad, '0')}-${yN.label}-${yS.label}`;

        const startZ = Number((yN.worldPositionFt + colCfg.depthYFt / 2).toFixed(4));
        const endZ = Number((yS.worldPositionFt - colCfg.depthYFt / 2).toFixed(4));
        const c2cSpan = Number((yS.worldPositionFt - yN.worldPositionFt).toFixed(4));
        const clearSpan = Number(Math.max(1, endZ - startZ).toFixed(4));
        const centerZ = Number(((startZ + endZ) / 2).toFixed(4));
        const centerY = Number((topEl - dims.depthFt / 2).toFixed(4));
        const bottomEl = Number((topEl - dims.depthFt).toFixed(4));
        levelLowestSoffit = Math.min(levelLowestSoffit, bottomEl);

        const girder: StructuralMemberData = {
          id,
          kind,
          floorId: levelId,
          framingSystem: sys,
          orientation: 'NS',
          startPos: { x: xLine.worldPositionFt, y: centerY, z: startZ },
          endPos: { x: xLine.worldPositionFt, y: centerY, z: endZ },
          centerPos: { x: xLine.worldPositionFt, y: centerY, z: centerZ },
          centerToCenterSpanFt: c2cSpan,
          clearSpanFt: clearSpan,
          widthFt: dims.widthFt,
          depthFt: dims.depthFt,
          topElevationFt: topEl,
          bottomElevationFt: bottomEl,
          clearHeightBelowFt: Number((bottomEl - floorBelowFfl).toFixed(4)),
          profileLabel: dims.profileLabel,
          materialLabel: FRAMING_SYSTEM_META[sys].materialSummary,
          connectedMemberIds: [],
          connectedColumnIds: [nColId, sColId],
          panelCount: sys === 'long_span_truss' ? fw.trussPanelCount : undefined,
        };

        registerMember(girder);
        nsGrid.set(`${r}:${c}`, girder);

        const nConn = connectionByColId.get(nColId);
        const sConn = connectionByColId.get(sColId);
        if (nConn) linkMembersBidirectional(girder, nConn);
        if (sConn) linkMembersBidirectional(girder, sConn);
        columnConnectedMembers.get(nColId)?.push(girder.id);
        columnConnectedMembers.get(sColId)?.push(girder.id);

        loadPaths.push(
          {
            id: `LP-${girder.id}-N`,
            tier: 'primary',
            start: { x: xLine.worldPositionFt, y: centerY, z: centerZ },
            end: { x: xLine.worldPositionFt, y: centerY, z: yN.worldPositionFt },
            framingSystem: sys,
          },
          {
            id: `LP-${girder.id}-S`,
            tier: 'primary',
            start: { x: xLine.worldPositionFt, y: centerY, z: centerZ },
            end: { x: xLine.worldPositionFt, y: centerY, z: yS.worldPositionFt },
            framingSystem: sys,
          },
        );
      }
    }

    // 4. Secondary Beams & Reserved Vertical Material Transfer Shaft Openings
    const reservedSet = new Set(fw.reservedShaftModuleIds);
    const beamSpacing = Math.max(8, fw.secondaryBeamSpacingFt);

    for (const mod of automationField.modules) {
      const sys = resolveBayFramingSystem(mod.bayCol, baysX, fw.framingMode);
      const primaryDims = getSystemDims(sys, fw);

      const northGirder = ewGrid.get(`${mod.bayRow}:${mod.bayCol}`);
      const southGirder = ewGrid.get(`${mod.bayRow + 1}:${mod.bayCol}`);
      const westGirder = nsGrid.get(`${mod.bayRow}:${mod.bayCol}`);
      const eastGirder = nsGrid.get(`${mod.bayRow}:${mod.bayCol + 1}`);

      const northFaceZ = Number((mod.minWorldZ + primaryDims.widthFt / 2).toFixed(4));
      const southFaceZ = Number((mod.maxWorldZ - primaryDims.widthFt / 2).toFixed(4));
      const sbCenterY = Number((topEl - fw.secondaryBeamDepthFt / 2).toFixed(4));
      const sbBottomEl = Number((topEl - fw.secondaryBeamDepthFt).toFixed(4));

      const hasShaft =
        reservedSet.has(mod.moduleId) || mod.operationType === 'vertical_transport';
      let shaft: ShaftReservation | null = null;

      const beamXPositions: number[] = [];
      for (let lx = beamSpacing; lx < mod.spanXFt - 1e-3; lx += beamSpacing) {
        beamXPositions.push(Number((mod.minWorldX + lx).toFixed(4)));
      }

      if (hasShaft && mod.spanXFt >= 45 && mod.spanZFt >= 45) {
        const openingSizeX = Math.min(20, mod.spanXFt * 0.22);
        const openingSizeZ = Math.min(20, mod.spanZFt * 0.22);
        const minX = Number((mod.minWorldX + 15).toFixed(4));
        const maxX = Number((minX + openingSizeX).toFixed(4));
        const minZ = Number((mod.minWorldZ + 15).toFixed(4));
        const maxZ = Number((minZ + openingSizeZ).toFixed(4));

        shaft = {
          id: `${levelId}-SH-${mod.moduleId}`,
          floorId: levelId,
          moduleId: mod.moduleId,
          purpose:
            mod.operationType === 'vertical_transport'
              ? 'Vertical Material Transfer Lift (VRC) & MEP Shaft'
              : 'Reserved Vertical Material Transfer / MEP Shaft',
          minWorldX: minX,
          maxWorldX: maxX,
          minWorldZ: minZ,
          maxWorldZ: maxZ,
          centerX: Number(((minX + maxX) / 2).toFixed(4)),
          centerZ: Number(((minZ + maxZ) / 2).toFixed(4)),
          widthFt: Number((maxX - minX).toFixed(4)),
          depthFt: Number((maxZ - minZ).toFixed(4)),
          headerBeamIds: [],
        };
        shafts.push(shaft);
      }

      let sbSeq = 1;
      const flankingBeamsAtX = new Map<number, StructuralMemberData[]>();

      for (const bx of beamXPositions) {
        const intersectsShaft =
          shaft !== null && bx > shaft.minWorldX - 0.5 && bx < shaft.maxWorldX + 0.5;

        if (!intersectsShaft || !shaft) {
          const id = `${levelId}-${mod.moduleId}-SB-${String(sbSeq++).padStart(2, '0')}`;
          const clearSpan = Number((southFaceZ - northFaceZ).toFixed(4));
          const centerZ = Number(((northFaceZ + southFaceZ) / 2).toFixed(4));

          const sb: StructuralMemberData = {
            id,
            kind: 'secondary_beam',
            floorId: levelId,
            framingSystem: sys,
            orientation: 'NS',
            moduleId: mod.moduleId,
            startPos: { x: bx, y: sbCenterY, z: northFaceZ },
            endPos: { x: bx, y: sbCenterY, z: southFaceZ },
            centerPos: { x: bx, y: sbCenterY, z: centerZ },
            centerToCenterSpanFt: mod.spanZFt,
            clearSpanFt: clearSpan,
            widthFt: fw.secondaryBeamWidthFt,
            depthFt: fw.secondaryBeamDepthFt,
            topElevationFt: topEl,
            bottomElevationFt: sbBottomEl,
            clearHeightBelowFt: Number((sbBottomEl - floorBelowFfl).toFixed(4)),
            profileLabel: `Secondary Beam ${fw.secondaryBeamDepthFt.toFixed(1)} ft D × ${fw.secondaryBeamWidthFt.toFixed(1)} ft W`,
            materialLabel: 'Wide-Flange Steel Secondary Infill Beam (Placeholder)',
            connectedMemberIds: [],
            connectedColumnIds: [],
          };

          registerMember(sb);
          if (northGirder) linkMembersBidirectional(sb, northGirder);
          if (southGirder) linkMembersBidirectional(sb, southGirder);
          flankingBeamsAtX.set(bx, [sb]);

          loadPaths.push(
            {
              id: `LP-${sb.id}-N`,
              tier: 'secondary',
              start: { x: bx, y: sbCenterY, z: centerZ },
              end: { x: bx, y: sbCenterY, z: mod.minWorldZ },
            },
            {
              id: `LP-${sb.id}-S`,
              tier: 'secondary',
              start: { x: bx, y: sbCenterY, z: centerZ },
              end: { x: bx, y: sbCenterY, z: mod.maxWorldZ },
            },
          );
        } else {
          const segPairs: Array<{ z1: number; z2: number; girder?: StructuralMemberData; tag: 'N' | 'S' }> = [
            { z1: northFaceZ, z2: shaft.minWorldZ, girder: northGirder, tag: 'N' },
            { z1: shaft.maxWorldZ, z2: southFaceZ, girder: southGirder, tag: 'S' },
          ];
          const created: StructuralMemberData[] = [];

          for (const seg of segPairs) {
            if (seg.z2 - seg.z1 < 2) continue;
            const id = `${levelId}-${mod.moduleId}-SB-${String(sbSeq++).padStart(2, '0')}`;
            const centerZ = Number(((seg.z1 + seg.z2) / 2).toFixed(4));
            const span = Number((seg.z2 - seg.z1).toFixed(4));

            const sb: StructuralMemberData = {
              id,
              kind: 'secondary_beam',
              floorId: levelId,
              framingSystem: sys,
              orientation: 'NS',
              moduleId: mod.moduleId,
              startPos: { x: bx, y: sbCenterY, z: seg.z1 },
              endPos: { x: bx, y: sbCenterY, z: seg.z2 },
              centerPos: { x: bx, y: sbCenterY, z: centerZ },
              centerToCenterSpanFt: span,
              clearSpanFt: span,
              widthFt: fw.secondaryBeamWidthFt,
              depthFt: fw.secondaryBeamDepthFt,
              topElevationFt: topEl,
              bottomElevationFt: sbBottomEl,
              clearHeightBelowFt: Number((sbBottomEl - floorBelowFfl).toFixed(4)),
              profileLabel: `Trimmed Secondary Beam ${fw.secondaryBeamDepthFt.toFixed(1)} ft D × ${fw.secondaryBeamWidthFt.toFixed(1)} ft W`,
              materialLabel: 'Wide-Flange Steel Secondary Infill Beam (Placeholder)',
              connectedMemberIds: [],
              connectedColumnIds: [],
            };

            registerMember(sb);
            if (seg.girder) linkMembersBidirectional(sb, seg.girder);
            created.push(sb);

            loadPaths.push({
              id: `LP-${sb.id}`,
              tier: 'secondary',
              start: { x: bx, y: sbCenterY, z: centerZ },
              end: {
                x: bx,
                y: sbCenterY,
                z: seg.tag === 'N' ? mod.minWorldZ : mod.maxWorldZ,
              },
            });
          }
          flankingBeamsAtX.set(bx, created);
        }
      }

      if (shaft) {
        const leftSupportX =
          [...beamXPositions].filter((x) => x <= shaft!.minWorldX).pop() ?? mod.minWorldX;
        const rightSupportX =
          beamXPositions.find((x) => x >= shaft!.maxWorldX) ?? mod.maxWorldX;

        const leftHalfW =
          Math.abs(leftSupportX - mod.minWorldX) < 1e-3
            ? (westGirder?.widthFt ?? primaryDims.widthFt) / 2
            : fw.secondaryBeamWidthFt / 2;
        const rightHalfW =
          Math.abs(rightSupportX - mod.maxWorldX) < 1e-3
            ? (eastGirder?.widthFt ?? primaryDims.widthFt) / 2
            : fw.secondaryBeamWidthFt / 2;

        const hdrStartX = Number((leftSupportX + leftHalfW).toFixed(4));
        const hdrEndX = Number((rightSupportX - rightHalfW).toFixed(4));
        const hdrCenterX = Number(((hdrStartX + hdrEndX) / 2).toFixed(4));
        const hdrSpan = Number(Math.max(2, hdrEndX - hdrStartX).toFixed(4));

        const headerZs = [shaft.minWorldZ, shaft.maxWorldZ];
        headerZs.forEach((hz, idx) => {
          const hdrId = `${levelId}-${mod.moduleId}-HDR-0${idx + 1}`;
          const hdr: StructuralMemberData = {
            id: hdrId,
            kind: 'secondary_beam',
            floorId: levelId,
            framingSystem: sys,
            orientation: 'EW',
            moduleId: mod.moduleId,
            isShaftHeader: true,
            startPos: { x: hdrStartX, y: sbCenterY, z: hz },
            endPos: { x: hdrEndX, y: sbCenterY, z: hz },
            centerPos: { x: hdrCenterX, y: sbCenterY, z: hz },
            centerToCenterSpanFt: Number((rightSupportX - leftSupportX).toFixed(4)),
            clearSpanFt: hdrSpan,
            widthFt: fw.secondaryBeamWidthFt,
            depthFt: fw.secondaryBeamDepthFt,
            topElevationFt: topEl,
            bottomElevationFt: sbBottomEl,
            clearHeightBelowFt: Number((sbBottomEl - floorBelowFfl).toFixed(4)),
            profileLabel: `Shaft Header Beam ${fw.secondaryBeamDepthFt.toFixed(1)} ft D × ${fw.secondaryBeamWidthFt.toFixed(1)} ft W`,
            materialLabel: 'Wide-Flange Steel Shaft Header Beam (Placeholder)',
            connectedMemberIds: [],
            connectedColumnIds: [],
          };

          registerMember(hdr);
          shaft!.headerBeamIds.push(hdr.id);

          if (Math.abs(leftSupportX - mod.minWorldX) < 1e-3 && westGirder) {
            linkMembersBidirectional(hdr, westGirder);
          } else {
            flankingBeamsAtX.get(leftSupportX)?.forEach((b) => linkMembersBidirectional(hdr, b));
          }

          if (Math.abs(rightSupportX - mod.maxWorldX) < 1e-3 && eastGirder) {
            linkMembersBidirectional(hdr, eastGirder);
          } else {
            flankingBeamsAtX.get(rightSupportX)?.forEach((b) => linkMembersBidirectional(hdr, b));
          }

          for (const bx of beamXPositions) {
            if (bx > shaft!.minWorldX - 0.5 && bx < shaft!.maxWorldX + 0.5) {
              flankingBeamsAtX.get(bx)?.forEach((b) => linkMembersBidirectional(hdr, b));
            }
          }
        });
      }
    }

    return Number(levelLowestSoffit.toFixed(4));
  };

  // Build both elevated framing levels (L01 and L02)
  const l01LowestSoffitFt = buildElevatedFramingLevel('L01', l01SteelTop, l00Ffl);
  const l02LowestSoffitFt = buildElevatedFramingLevel('L02', l02SteelTop, l01Ffl);

  // Continuous Column Axial Load Paths (L02 -> L01 -> L00 -> Foundation) for all 66 columns
  for (const col of columns) {
    loadPaths.push(
      {
        id: `LP-COL-L02-${col.id}`,
        tier: 'column',
        start: { x: col.worldX, y: l02SteelTop, z: col.worldZ },
        end: { x: col.worldX, y: l01SteelTop, z: col.worldZ },
      },
      {
        id: `LP-COL-L01-${col.id}`,
        tier: 'column',
        start: { x: col.worldX, y: l01SteelTop, z: col.worldZ },
        end: { x: col.worldX, y: l00Ffl, z: col.worldZ },
      },
      {
        id: `LP-FND-${col.id}-W`,
        tier: 'foundation',
        start: { x: col.worldX, y: l00Ffl, z: col.worldZ },
        end: { x: col.worldX - 6, y: elevations.bottomOfFoundationFt, z: col.worldZ },
      },
      {
        id: `LP-FND-${col.id}-E`,
        tier: 'foundation',
        start: { x: col.worldX, y: l00Ffl, z: col.worldZ },
        end: { x: col.worldX + 6, y: elevations.bottomOfFoundationFt, z: col.worldZ },
      },
    );
  }

  // Floor slab definitions for all 3 operational levels
  const l00ClearHeadroomFt = Number((l01LowestSoffitFt - l00Ffl).toFixed(4));
  const l01ClearHeadroomFt = Number((l02LowestSoffitFt - l01Ffl).toFixed(4));
  const l02ClearHeadroomFt = Number((elevations.topOfColumnsFt - l02Ffl).toFixed(4));

  const floorSlabs: FloorSlabLevelData[] = [
    {
      floorId: 'L00',
      label: 'Ground Floor (Reinforced Concrete Slab-on-Grade)',
      systemType: 'slab_on_grade',
      topOfSteelFt: l00Ffl,
      deckBottomFt: l00Ffl,
      deckTopFt: l00Ffl,
      deckThicknessFt: 0,
      concreteBottomFt: elevations.bottomOfSlabFt,
      topElevationFt: l00Ffl,
      concreteThicknessFt: config.foundation.slabThicknessFt,
      totalFloorBuildFt: config.foundation.slabThicknessFt,
      lowestFramingSoffitFt: null,
      clearHeightAboveFt: l00ClearHeadroomFt,
      clearHeightBelowFt: null,
    },
    {
      floorId: 'L01',
      label: 'First Floor (Composite Concrete + Steel Deck)',
      systemType: 'composite_concrete_deck',
      topOfSteelFt: l01SteelTop,
      deckBottomFt: l01SteelTop,
      deckTopFt: l01DeckTop,
      deckThicknessFt: fw.steelDeckThicknessFt,
      concreteBottomFt: l01DeckTop,
      topElevationFt: l01Ffl,
      concreteThicknessFt: fw.firstFloorSlabThicknessFt,
      totalFloorBuildFt: Number(
        (fw.steelDeckThicknessFt + fw.firstFloorSlabThicknessFt).toFixed(4),
      ),
      lowestFramingSoffitFt: l01LowestSoffitFt,
      clearHeightAboveFt: l01ClearHeadroomFt,
      clearHeightBelowFt: l00ClearHeadroomFt,
    },
    {
      floorId: 'L02',
      label: 'Second Floor (Composite Concrete + Steel Deck)',
      systemType: 'composite_concrete_deck',
      topOfSteelFt: l02SteelTop,
      deckBottomFt: l02SteelTop,
      deckTopFt: l02DeckTop,
      deckThicknessFt: fw.steelDeckThicknessFt,
      concreteBottomFt: l02DeckTop,
      topElevationFt: l02Ffl,
      concreteThicknessFt: fw.secondFloorSlabThicknessFt,
      totalFloorBuildFt: Number(
        (fw.steelDeckThicknessFt + fw.secondFloorSlabThicknessFt).toFixed(4),
      ),
      lowestFramingSoffitFt: l02LowestSoffitFt,
      clearHeightAboveFt: l02ClearHeadroomFt,
      clearHeightBelowFt: l01ClearHeadroomFt,
    },
  ];

  // Comparative Analysis Across the Three Framing Alternatives (referenced to L01)
  const typicalBaySpanFt = Math.max(config.grid.spacingXFt, config.grid.spacingYFt);
  const systemsOrder: FramingSystemType[] = [
    'deep_steel_girder',
    'long_span_truss',
    'hybrid_steel_concrete',
  ];

  const comparison: SystemComparisonMetrics[] = systemsOrder.map((sys) => {
    const dims = getSystemDims(sys, fw);
    const meta = FRAMING_SYSTEM_META[sys];
    const soffitElevationFt = Number((l01SteelTop - dims.depthFt).toFixed(2));
    const clearanceMarginFt = Number((soffitElevationFt - clearLimitEl).toFixed(2));
    return {
      system: sys,
      label: meta.label,
      shortCode: meta.shortCode,
      primaryDepthFt: dims.depthFt,
      primaryWidthFt: dims.widthFt,
      spanToDepthRatio: Number((typicalBaySpanFt / Math.max(0.5, dims.depthFt)).toFixed(1)),
      soffitElevationFt,
      automationClearHeightFt: clearLimitEl,
      clearanceMarginFt,
      envelopeClear: clearanceMarginFt >= 0,
      mepPassThrough: meta.mepPassThrough,
      materialSummary: meta.materialSummary,
      tradeoffSummary: meta.tradeoffSummary,
    };
  });

  const minClearHeadroomFt = Math.min(l00ClearHeadroomFt, l01ClearHeadroomFt);
  const clearanceMarginFt = Number((minClearHeadroomFt - clearLimitEl).toFixed(4));

  const shaftsClearOfBeams = shafts.every((s) => {
    const modBeams = secondaryBeams.filter(
      (b) => b.floorId === s.floorId && b.moduleId === s.moduleId && !b.isShaftHeader,
    );
    return modBeams.every((b) => {
      const bx = b.centerPos.x;
      if (bx <= s.minWorldX + 0.1 || bx >= s.maxWorldX - 0.1) return true;
      const minZ = Math.min(b.startPos.z, b.endPos.z);
      const maxZ = Math.max(b.startPos.z, b.endPos.z);
      return maxZ <= s.minWorldZ + 0.05 || minZ >= s.maxWorldZ - 0.05;
    });
  });

  const noExposedBeamsAboveSlabs =
    l01SteelTop <= l01Ffl - 0.1 &&
    l02SteelTop <= l02Ffl - 0.1 &&
    members.every((m) =>
      m.floorId === 'L01' ? m.topElevationFt <= l01Ffl : m.topElevationFt <= l02Ffl,
    );

  const validation: FrameworkValidationReport = {
    totalMembers: members.length,
    primaryCount: primaryMembers.filter((m) => m.kind === 'primary_girder').length,
    trussCount: primaryMembers.filter((m) => m.kind === 'truss').length,
    secondaryCount: secondaryBeams.length,
    connectionCount: connections.length,
    shaftCount: shafts.length,
    allIdsUnique: memberById.size === members.length,
    allPrimaryAnchoredToColumns: primaryMembers.every(
      (m) =>
        m.connectedColumnIds.length === 2 &&
        m.connectedColumnIds.every((cid) => structuralModel.columnById.has(cid)),
    ),
    allSecondaryAnchoredToPrimary: secondaryBeams.every(
      (m) => m.connectedMemberIds.length >= 2,
    ),
    envelopeClearanceSatisfied: clearanceMarginFt >= -1e-4,
    noExposedBeamsAboveSlabs,
    shaftsClearOfBeams,
    verticalLoadPathContinuous:
      loadPaths.some((l) => l.tier === 'secondary') &&
      loadPaths.some((l) => l.tier === 'primary') &&
      loadPaths.filter((l) => l.tier === 'column').length === columns.length * 2 &&
      loadPaths.some((l) => l.tier === 'foundation'),
    lowestSoffitFt: l01LowestSoffitFt,
    l00ClearHeadroomFt,
    l01ClearHeadroomFt,
    clearanceMarginFt,
  };

  return {
    floorId: 'L01-L02',
    framingMode: fw.framingMode,
    firstFloorElevationFt: l01SteelTop,
    secondFloorElevationFt: l02SteelTop,
    firstFloorFflFt: l01Ffl,
    secondFloorFflFt: l02Ffl,
    automationClearHeightFt: clearLimitEl,
    floorSlabs,
    members,
    memberById,
    primaryMembers,
    secondaryBeams,
    connections,
    shafts,
    loadPaths,
    comparison,
    columnConnectedMembers,
    validation,
  };
}
