import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig, type ModuleOperationType } from '../config/buildingConfig';
import { generateStructuralModel } from './structuralModel';
import {
  computeDerivedNavigationMetrics,
  computeNavigationOptimizationComparison,
  generateAutomationField,
  isInsidePillarExclusionZone,
} from './automationField';
import { generateStructuralFramework } from './structuralFramework';

describe('Project Trident Stage 01.4 — Modular Automation Field', () => {
  it('validates prototype module M01 across all 10 functional elements, IDs, clearances, and connectivity', () => {
    const config = cloneDefaultConfig();
    const structuralModel = generateStructuralModel(config);
    const field = generateAutomationField(structuralModel);
    const m01 = field.moduleById.get('M01');

    expect(m01).toBeDefined();
    expect(m01!.cols).toBe(20);
    expect(m01!.rows).toBe(20);
    expect(m01!.nodes).toHaveLength(400);
    expect(m01!.validation.isValid).toBe(true);
    expect(m01!.validation.allIdsUnique).toBe(true);
    expect(m01!.validation.namingConventionValid).toBe(true);
    expect(m01!.validation.zeroTravelInPillarZones).toBe(true);
    expect(m01!.validation.zeroBarcodesInPillarZones).toBe(true);
    expect(m01!.validation.rackClearanceValid).toBe(true);
    expect(m01!.validation.navigableGraphConnected).toBe(true);
    expect(m01!.validation.allRackPositionsAccessible).toBe(true);
    expect(m01!.validation.highwayPortsOpen).toEqual({
      N: true,
      S: true,
      E: true,
      W: true,
    });

    // All 10 required node classifications/features present in M01
    expect(m01!.counts.ST).toBeGreaterThan(0);
    expect(m01!.counts.TR).toBeGreaterThan(0);
    expect(m01!.counts.HW).toBeGreaterThan(0);
    expect(m01!.counts.BF).toBeGreaterThan(0);
    expect(m01!.counts.RS).toBeGreaterThan(0);
    expect(m01!.counts.intersections).toBeGreaterThan(0);
    expect(m01!.counts.turningLocations).toBeGreaterThan(0);
    expect(m01!.counts.maintenanceNodes).toBeGreaterThan(0);

    // Exact node naming examples present
    expect(field.nodeById.get('L00-M01-ST-0001')).toBeDefined();
    expect(field.nodeById.get('L00-M01-TR-0001')).toBeDefined();
    expect(field.nodeById.get('L00-M01-HW-0001')).toBeDefined();
    expect(field.nodeById.get('L00-M01-BF-0001')).toBeDefined();
    expect(field.nodeById.get('L00-M01-RS-0001')).toBeDefined();
  });

  it('replicates validated template across all 50 structural bays with full cross-module highway continuity', () => {
    const structuralModel = generateStructuralModel(cloneDefaultConfig());
    const field = generateAutomationField(structuralModel);

    expect(field.modules).toHaveLength(50);
    expect(field.bayCols).toBe(10);
    expect(field.bayRows).toBe(5);
    expect(field.nodes).toHaveLength(20_000);
    expect(field.validation.moduleCount).toBe(50);
    expect(field.validation.prototypeValid).toBe(true);
    expect(field.validation.allModulesValid).toBe(true);
    expect(field.validation.allNodeIdsUnique).toBe(true);
    expect(field.validation.zeroPillarZoneViolations).toBe(true);
    expect(field.validation.crossModuleHighwayContinuity).toBe(true);
    expect(field.validation.globalGraphConnected).toBe(true);

    // 9 horizontal seams * 5 rows + 4 vertical seams * 10 cols = 45 + 40 = 85 seams
    expect(field.validation.boundarySeamsChecked).toBe(85);
    expect(field.validation.boundarySeamsConnected).toBe(85);

    // Confirm M01 East highway node directly links to M02 West highway node
    const m01 = field.moduleById.get('M01')!;
    const m02 = field.moduleById.get('M02')!;
    const m01EastHw = m01.nodes[m01.midRowEnd * m01.cols + (m01.cols - 1)];
    const m02WestHw = m02.nodes[m02.midRowEnd * m02.cols + 0];

    expect(m01EastHw.classification).toBe('HW');
    expect(m02WestHw.classification).toBe('HW');
    expect(m01EastHw.neighbors).toContain(m02WestHw.id);
    expect(m02WestHw.neighbors).toContain(m01EastHw.id);
  });

  it('supports reassigning individual modules to operational roles without breaking highway continuity', () => {
    const structuralModel = generateStructuralModel(cloneDefaultConfig());
    const assignments: Record<string, ModuleOperationType> = {
      M01: 'picking',
      M05: 'replenishment',
      M12: 'vertical_transport',
      M25: 'maintenance',
    };

    const field = generateAutomationField(structuralModel, assignments);

    expect(field.moduleById.get('M01')!.operationType).toBe('picking');
    expect(field.moduleById.get('M05')!.operationType).toBe('replenishment');
    expect(field.moduleById.get('M12')!.operationType).toBe('vertical_transport');
    expect(field.moduleById.get('M25')!.operationType).toBe('maintenance');

    // Vertical transport includes obstructed lift shafts in addition to corner pillar RS
    expect(field.moduleById.get('M12')!.counts.RS).toBeGreaterThan(
      field.moduleById.get('M02')!.counts.RS,
    );

    expect(field.validation.allModulesValid).toBe(true);
    expect(field.validation.crossModuleHighwayContinuity).toBe(true);
    expect(field.validation.globalGraphConnected).toBe(true);
    expect(field.validation.zeroPillarZoneViolations).toBe(true);
  });

  it('recomputes navigation cell pitch and pillar exclusion zones dynamically when parameters change', () => {
    const cfg = cloneDefaultConfig();
    cfg.navigation.rackLengthXFt = 5.0;
    cfg.navigation.rackClearanceFt = 1.25;
    cfg.navigation.pillarClearanceBufferFt = 5.0;

    const structuralModel = generateStructuralModel(cfg);
    const metrics = computeDerivedNavigationMetrics(cfg);
    const field = generateAutomationField(structuralModel);

    expect(metrics.cellPitchXFt).toBe(6.25);
    expect(field.moduleById.get('M01')!.cols).toBe(16);
    expect(field.validation.zeroPillarZoneViolations).toBe(true);

    for (const node of field.nodes) {
      if (isInsidePillarExclusionZone(node.worldX, node.worldZ, structuralModel, metrics)) {
        expect(node.classification).toBe('RS');
        expect(node.barcodeType).toBe('none');
        expect(node.neighbors).toHaveLength(0);
      }
    }
  });

  it('generates elevated floor fields (L01, L02) with zero barcodes over vertical transfer openings', () => {
    const cfg = cloneDefaultConfig();
    const structuralModel = generateStructuralModel(cfg);
    const excludeRects = [{ minWorldX: -485, maxWorldX: -465, minWorldZ: -235, maxWorldZ: -215 }];
    const l01Field = generateAutomationField(structuralModel, {}, {
      floorId: 'L01',
      surfaceElevationFt: 27,
      excludeRects,
    });

    expect(l01Field.floorId).toBe('L01');
    expect(l01Field.surfaceElevationFt).toBe(27);
    expect(l01Field.validation.globalGraphConnected).toBe(true);
    expect(l01Field.validation.crossModuleHighwayContinuity).toBe(true);

    const nodesInHole = l01Field.nodes.filter(
      (n) =>
        n.worldX >= -485.5 &&
        n.worldX <= -464.5 &&
        n.worldZ >= -235.5 &&
        n.worldZ <= -214.5,
    );
    expect(nodesInHole.length).toBeGreaterThan(0);
    for (const node of nodesInHole) {
      expect(node.classification).toBe('RS');
      expect(node.barcodeType).toBe('none');
      expect(node.obstructed).toBe(true);
    }
  });
});

describe('Project Trident Stage 02.4 — Single-Lane Navigation Optimization', () => {
  it('enforces strict single-lane corridors, 1-node highway intersections, and zero duplicate parallel lanes across 50 bays', () => {
    const cfg = cloneDefaultConfig();
    const model = generateStructuralModel(cfg);
    const field = generateAutomationField(model);

    expect(field.layoutMode).toBe('single_lane_optimized');
    expect(field.validation.zeroDuplicateParallelLanes).toBe(true);
    expect(field.validation.duplicateParallelLaneBlocks).toBe(0);
    expect(field.validation.singleNodeIntersections).toBe(true);
    expect(field.validation.allRackPositionsAccessibleGlobal).toBe(true);
    expect(field.validation.alternateRoutesPreserved).toBe(true);
    expect(field.validation.crossModuleHighwayContinuity).toBe(true);
    expect(field.validation.globalGraphConnected).toBe(true);

    const m01 = field.moduleById.get('M01')!;
    const m02 = field.moduleById.get('M02')!;

    // Single central highway intersection node (1x1 rather than 2x2)
    expect(m01.midColStart).toBe(m01.midColEnd);
    expect(m01.midRowStart).toBe(m01.midRowEnd);
    const centerHw = m01.nodes[m01.midRowStart * m01.cols + m01.midColStart];
    expect(centerHw.classification).toBe('HW');
    expect(centerHw.isIntersection).toBe(true);
    expect(centerHw.trafficFlowPolicy).toBe('reservation_controlled');
    expect(centerHw.reservationZoneId).toBeTruthy();

    // Shared East-West boundary: M01 East interior edge recovers ST storage and stitches to M02 West shared TR
    const m01EastInterior = m01.nodes[1 * m01.cols + (m01.cols - 1)];
    const m02WestShared = m02.nodes[1 * m02.cols + 0];
    expect(m01EastInterior.classification).toBe('ST');
    expect(m02WestShared.classification).toBe('TR');
    expect(m02WestShared.isSharedBoundaryLane).toBe(true);
    expect(m01EastInterior.neighbors).toContain(m02WestShared.id);
    expect(m02WestShared.neighbors).toContain(m01EastInterior.id);
  });

  it('maintains single-lane compliance and global rack accessibility across all 5 operational module roles', () => {
    const model = generateStructuralModel(cloneDefaultConfig());
    const assignments: Record<string, ModuleOperationType> = {
      M01: 'picking',
      M11: 'replenishment',
      M15: 'vertical_transport',
      M26: 'maintenance',
    };
    const field = generateAutomationField(model, assignments);

    expect(field.validation.allModulesValid).toBe(true);
    expect(field.validation.zeroDuplicateParallelLanes).toBe(true);
    expect(field.validation.duplicateParallelLaneBlocks).toBe(0);
    expect(field.validation.allRackPositionsAccessibleGlobal).toBe(true);
    expect(field.validation.alternateRoutesPreserved).toBe(true);
    expect(field.validation.globalGraphConnected).toBe(true);
  });

  it('scales physical lane width from loaded robot envelope while keeping reservation & traffic policies', () => {
    const cfg = cloneDefaultConfig();
    cfg.navigation.corridorLaneWidthFt = 6.25;
    const field = generateAutomationField(generateStructuralModel(cfg));
    const sampleHw = field.nodes.find((n) => n.classification === 'HW' && !n.isIntersection)!;
    const sampleSt = field.nodes.find((n) => n.classification === 'ST')!;

    expect(sampleHw.laneWidthFt).toBe(6.25);
    expect(sampleHw.trafficFlowPolicy).toBe('bidirectional_single_lane');
    expect(sampleHw.collisionGroupId).toContain('HW:L00-');
    expect(sampleSt.laneWidthFt).toBe(0);
    expect(sampleSt.trafficFlowPolicy).toBe('dock_access_only');
  });

  it('demonstrates recovered storage, reduced travel/highway barcodes, and 100% accessibility across L00/L01/L02', () => {
    const model = generateStructuralModel(cloneDefaultConfig());
    const ground = generateAutomationField(model);
    const framework = generateStructuralFramework(model, ground);

    const comparison = computeNavigationOptimizationComparison(model, {}, [
      { floorId: 'L00', surfaceElevationFt: model.elevations.datumFt },
      {
        floorId: 'L01',
        surfaceElevationFt: framework.firstFloorFflFt,
        excludeRects: framework.shafts.filter((s) => s.floorId === 'L01'),
      },
      {
        floorId: 'L02',
        surfaceElevationFt: framework.secondFloorFflFt,
        excludeRects: framework.shafts.filter((s) => s.floorId === 'L02'),
      },
    ]);

    expect(comparison.beforeTotal.totalNodes).toBe(60_000);
    expect(comparison.afterTotal.totalNodes).toBe(60_000);
    expect(comparison.beforeTotal.duplicateParallelLaneBlocks).toBeGreaterThan(0);
    expect(comparison.afterTotal.duplicateParallelLaneBlocks).toBe(0);

    expect(comparison.delta.storageBarcodesDelta).toBeGreaterThan(0);
    expect(comparison.delta.travelBarcodesDelta).toBeLessThan(0);
    expect(comparison.delta.highwayNodesDelta).toBeLessThan(0);
    expect(comparison.delta.recoveredStorageAreaSqFt).toBeGreaterThan(0);
    expect(comparison.delta.utilizationGainPctPoints).toBeGreaterThan(0);

    for (const fl of comparison.afterByFloor) {
      expect(fl.duplicateParallelLaneBlocks).toBe(0);
      expect(fl.globalGraphConnected).toBe(true);
      expect(fl.allRackPositionsAccessibleGlobal).toBe(true);
    }
  });
});
