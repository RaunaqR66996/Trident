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

export interface TridentWorkerRequest {
  readonly requestId: number;
  readonly config: TridentStructuralConfig;
  readonly moduleAssignments: Readonly<Record<string, ModuleOperationType>>;
  readonly comparisonOnly?: boolean;
}

export interface TridentWorkerResponse {
  readonly requestId: number;
  readonly computeMs: number;
  readonly comparisonOnly: boolean;
  readonly model?: StructuralModelData;
  readonly groundField?: AutomationFieldData;
  readonly framework?: StructuralFrameworkData;
  readonly l01Field?: AutomationFieldData;
  readonly l02Field?: AutomationFieldData;
  readonly navigationComparison: NavigationOptimizationComparison;
}

self.onmessage = (event: MessageEvent<TridentWorkerRequest>) => {
  const { requestId, config, moduleAssignments, comparisonOnly = false } = event.data;
  const t0 = performance.now();

  const model = generateStructuralModel(config);
  const initialGroundField = generateAutomationField(model, moduleAssignments);
  const framework = generateStructuralFramework(model, initialGroundField);

  const l01ExcludeRects = framework.shafts.filter((s) => s.floorId === 'L01');
  const l02ExcludeRects = framework.shafts.filter((s) => s.floorId === 'L02');
  // Stage 04.7 consistency: Ground floor (L00) vertical lift landing zones align to L01 shaft XY projections
  const l00ExcludeRects = l01ExcludeRects;

  const groundField = generateAutomationField(model, moduleAssignments, {
    floorId: 'L00',
    surfaceElevationFt: model.elevations.datumFt,
    excludeRects: l00ExcludeRects,
  });

  const l01Field = comparisonOnly
    ? undefined
    : generateAutomationField(model, moduleAssignments, {
        floorId: 'L01',
        surfaceElevationFt: framework.firstFloorFflFt,
        excludeRects: l01ExcludeRects,
      });

  const l02Field = comparisonOnly
    ? undefined
    : generateAutomationField(model, moduleAssignments, {
        floorId: 'L02',
        surfaceElevationFt: framework.secondFloorFflFt,
        excludeRects: l02ExcludeRects,
      });

  const navigationComparison = computeNavigationOptimizationComparison(
    model,
    moduleAssignments,
    [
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
    ],
  );

  const computeMs = Number((performance.now() - t0).toFixed(2));

  const payload: TridentWorkerResponse = comparisonOnly
    ? {
        requestId,
        computeMs,
        comparisonOnly: true,
        navigationComparison,
      }
    : {
        requestId,
        computeMs,
        comparisonOnly: false,
        model,
        groundField,
        framework,
        l01Field,
        l02Field,
        navigationComparison,
      };

  self.postMessage(payload);
};
