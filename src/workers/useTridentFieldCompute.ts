import { useEffect, useRef, useState } from 'react';
import type {
  ModuleOperationType,
  TridentStructuralConfig,
} from '../config/buildingConfig';
import {
  computeNavigationOptimizationComparison,
  generateAutomationField,
  type AutomationFieldData,
  type NavigationOptimizationComparison,
} from '../model/automationField';
import {
  generateStructuralFramework,
  type StructuralFrameworkData,
} from '../model/structuralFramework';
import {
  generateStructuralModel,
  type StructuralModelData,
} from '../model/structuralModel';
import type { TridentWorkerRequest, TridentWorkerResponse } from './tridentCompute.worker';

export interface TridentComputedState {
  readonly model: StructuralModelData;
  readonly groundField: AutomationFieldData;
  readonly framework: StructuralFrameworkData;
  readonly l01Field: AutomationFieldData;
  readonly l02Field: AutomationFieldData;
  readonly navigationComparison: NavigationOptimizationComparison;
  readonly lastRebuildMs: number;
  readonly workerEnabled: boolean;
}

function hydrateFieldMaps(field: AutomationFieldData): AutomationFieldData {
  if (field.moduleById instanceof Map && field.nodeById instanceof Map) {
    return field;
  }
  return {
    ...field,
    moduleById: new Map(field.modules.map((m) => [m.moduleId, m])),
    nodeById: new Map(field.nodes.map((n) => [n.id, n])),
  };
}

function hydrateModelMaps(model: StructuralModelData): StructuralModelData {
  if (model.columnById instanceof Map) return model;
  return {
    ...model,
    columnById: new Map(model.columns.map((c) => [c.id, c])),
  };
}

function hydrateFrameworkMaps(fw: StructuralFrameworkData): StructuralFrameworkData {
  if (fw.memberById instanceof Map && fw.columnConnectedMembers instanceof Map) {
    return fw;
  }
  const allMembers = [...fw.primaryMembers, ...fw.secondaryBeams, ...fw.connections];
  const memberById = new Map(allMembers.map((m) => [m.id, m]));
  const columnConnectedMembers = new Map<string, string[]>();
  for (const m of allMembers) {
    for (const cid of m.connectedColumnIds) {
      const list = columnConnectedMembers.get(cid);
      if (list) list.push(m.id);
      else columnConnectedMembers.set(cid, [m.id]);
    }
  }
  return { ...fw, memberById, columnConnectedMembers };
}

function createEmptyComparison(): NavigationOptimizationComparison {
  const emptyFloor = {
    floorId: 'ALL',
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
    storageUtilizationPct: 0,
    duplicateParallelLaneBlocks: 0,
    globalGraphConnected: true,
    allRackPositionsAccessibleGlobal: true,
  };
  return {
    beforeByFloor: [],
    afterByFloor: [],
    beforeTotal: emptyFloor,
    afterTotal: emptyFloor,
    delta: {
      storageBarcodesDelta: 0,
      storageBarcodesPct: 0,
      travelBarcodesDelta: 0,
      travelBarcodesPct: 0,
      highwayNodesDelta: 0,
      highwayNodesPct: 0,
      recoveredStorageAreaSqFt: 0,
      utilizationGainPctPoints: 0,
      eliminatedDuplicateBlocks: 0,
    },
  };
}

function computePrimarySync(
  config: TridentStructuralConfig,
  moduleAssignments: Readonly<Record<string, ModuleOperationType>>,
  includeComparison: boolean,
): TridentComputedState {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const model = generateStructuralModel(config);
  const initialGroundField = generateAutomationField(model, moduleAssignments);
  const framework = generateStructuralFramework(model, initialGroundField);

  const l01ExcludeRects = framework.shafts.filter((s) => s.floorId === 'L01');
  const l02ExcludeRects = framework.shafts.filter((s) => s.floorId === 'L02');
  const l00ExcludeRects = l01ExcludeRects;

  const groundField = generateAutomationField(model, moduleAssignments, {
    floorId: 'L00',
    surfaceElevationFt: model.elevations.datumFt,
    excludeRects: l00ExcludeRects,
  });

  const l01Field = generateAutomationField(model, moduleAssignments, {
    floorId: 'L01',
    surfaceElevationFt: framework.firstFloorFflFt,
    excludeRects: l01ExcludeRects,
  });

  const l02Field = generateAutomationField(model, moduleAssignments, {
    floorId: 'L02',
    surfaceElevationFt: framework.secondFloorFflFt,
    excludeRects: l02ExcludeRects,
  });

  const navigationComparison = includeComparison
    ? computeNavigationOptimizationComparison(model, moduleAssignments, [
        {
          floorId: 'L00',
          surfaceElevationFt: model.elevations.datumFt,
          excludeRects: l00ExcludeRects,
        },
        {
          floorId: 'L01',
          surfaceElevationFt: framework.firstFloorFflFt,
          excludeRects: l01ExcludeRects,
        },
        {
          floorId: 'L02',
          surfaceElevationFt: framework.secondFloorFflFt,
          excludeRects: l02ExcludeRects,
        },
      ])
    : createEmptyComparison();

  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    model,
    groundField,
    framework,
    l01Field,
    l02Field,
    navigationComparison,
    lastRebuildMs: Number((now - t0).toFixed(2)),
    workerEnabled: typeof Worker !== 'undefined',
  };
}

/**
 * Computes structural geometry and multi-floor navigation fields with zero initial blank frames,
 * then offloads all subsequent config/module recalculations and before-vs-after comparisons
 * to a dedicated Web Worker to keep main-thread rendering locked near 60 FPS.
 */
export function useTridentFieldCompute(
  config: TridentStructuralConfig,
  moduleAssignments: Readonly<Record<string, ModuleOperationType>>,
): TridentComputedState {
  const hasWorkerSupport = typeof Worker !== 'undefined';

  // First mount: compute active 3 floors immediately without blocking on 6-floor comparison table
  const [state, setState] = useState<TridentComputedState>(() =>
    computePrimarySync(config, moduleAssignments, !hasWorkerSupport),
  );

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const isFirstEffectRef = useRef(true);

  useEffect(() => {
    if (!hasWorkerSupport) return;

    const worker = new Worker(new URL('./tridentCompute.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent<TridentWorkerResponse>) => {
      const msg = e.data;
      if (msg.requestId !== requestIdRef.current) return;

      if (msg.comparisonOnly) {
        setState((prev) => ({
          ...prev,
          navigationComparison: msg.navigationComparison,
          lastRebuildMs: msg.computeMs,
          workerEnabled: true,
        }));
      } else if (
        msg.model &&
        msg.groundField &&
        msg.framework &&
        msg.l01Field &&
        msg.l02Field
      ) {
        setState({
          model: hydrateModelMaps(msg.model),
          groundField: hydrateFieldMaps(msg.groundField),
          framework: hydrateFrameworkMaps(msg.framework),
          l01Field: hydrateFieldMaps(msg.l01Field),
          l02Field: hydrateFieldMaps(msg.l02Field),
          navigationComparison: msg.navigationComparison,
          lastRebuildMs: msg.computeMs,
          workerEnabled: true,
        });
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [hasWorkerSupport]);

  useEffect(() => {
    if (!hasWorkerSupport || !workerRef.current) {
      if (isFirstEffectRef.current) {
        isFirstEffectRef.current = false;
        return;
      }
      setState(computePrimarySync(config, moduleAssignments, true));
      return;
    }

    const reqId = ++requestIdRef.current;
    const req: TridentWorkerRequest = {
      requestId: reqId,
      config,
      moduleAssignments,
      comparisonOnly: isFirstEffectRef.current,
    };
    isFirstEffectRef.current = false;
    workerRef.current.postMessage(req);
  }, [config, moduleAssignments, hasWorkerSupport]);

  return state;
}
