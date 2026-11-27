import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import { createDefaultMasterZoningConfig } from '../zoning/facilityZoningDefaults';
import { analyzeMasterFacilityZoning } from '../zoning/facilityZoningEngine';
import {
  DEFAULT_MASTER_FACILITY_ASSUMPTIONS,
  DEFAULT_ZONE_VISIBILITY,
  buildMasterFacilityModel,
  facilityPlanToWorld,
  worldToFacilityPlan,
} from './masterFacilityModel';
import { ViewportToolbar } from '../components/ui/ViewportToolbar';
import { HeaderOverlay } from '../components/ui/HeaderOverlay';
import type { VisibilityState } from '../types/viewport';

function buildFixture() {
  const config = cloneDefaultConfig();
  const model = generateStructuralModel(config);
  const initL00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(model, initL00);
  const l01Shafts = framework.shafts.filter((s) => s.floorId === 'L01');
  const l02Shafts = framework.shafts.filter((s) => s.floorId === 'L02');
  const l00 = generateAutomationField(model, undefined, {
    floorId: 'L00',
    excludeRects: l01Shafts,
  });
  const l01 = generateAutomationField(model, undefined, {
    floorId: 'L01',
    surfaceElevationFt: framework.firstFloorFflFt,
    excludeRects: l01Shafts,
  });
  const l02 = generateAutomationField(model, undefined, {
    floorId: 'L02',
    surfaceElevationFt: framework.secondFloorFflFt,
    excludeRects: l02Shafts,
  });
  const zoning = analyzeMasterFacilityZoning(createDefaultMasterZoningConfig(), [l00, l01, l02]);
  const facility = buildMasterFacilityModel(model, framework, zoning);
  return { model, framework, zoning, facility };
}

describe('Project Trident Stage 05.2.1 — Master Facility Footprint & Spatial Architecture', () => {
  it('establishes all 5 primary zones around the preserved Z02 core with zero overlaps and unique IDs', () => {
    const { model, facility } = buildFixture();

    expect(facility.zones.map((z) => z.zoneId)).toEqual(['Z01', 'Z02', 'Z03', 'Z04', 'Z05']);
    expect(facility.validation.zeroOverlaps).toBe(true);
    expect(facility.validation.overlapPairs).toEqual([]);
    expect(facility.validation.allIdsUnique).toBe(true);
    expect(facility.validation.duplicateIds).toEqual([]);
    expect(facility.validation.corePreservedAtOrigin).toBe(true);
    expect(facility.validation.allValid).toBe(true);

    // Z02 preserves exact 1,000 × 500 ft footprint centered on (0,0,0)
    const z02 = facility.zoneById.Z02;
    expect(z02.worldBounds.minX).toBe(-500);
    expect(z02.worldBounds.maxX).toBe(500);
    expect(z02.worldBounds.minZ).toBe(-250);
    expect(z02.worldBounds.maxZ).toBe(250);
    expect(z02.lengthXFt).toBe(model.config.building.lengthFt);
    expect(z02.widthZFt).toBe(model.config.building.widthFt);
    expect(z02.floors.map((f) => f.elevationFt)).toEqual([0, 27, 54]);
  });

  it('implements unified engineering coordinates mapping world XZ to facility NW plan coordinates', () => {
    const { facility } = buildFixture();
    const { minX, minZ } = facility.bounds;

    expect(facility.coordinateSystem.units).toBe('ft');
    expect(facility.coordinateSystem.totalLengthFt).toBe(1360);
    expect(facility.coordinateSystem.totalWidthFt).toBe(860);

    // Core origin (0, 0) maps cleanly inside facility plan coordinates
    const coreOriginInPlan = worldToFacilityPlan(0, 0, minX, minZ);
    expect(coreOriginInPlan.planXFt).toBe(DEFAULT_MASTER_FACILITY_ASSUMPTIONS.westReserveWidthFt + 500);
    expect(coreOriginInPlan.planYFt).toBe(DEFAULT_MASTER_FACILITY_ASSUMPTIONS.northInboundDepthFt + 250);

    const roundTrip = facilityPlanToWorld(
      coreOriginInPlan.planXFt,
      coreOriginInPlan.planYFt,
      minX,
      minZ,
    );
    expect(roundTrip.worldX).toBe(0);
    expect(roundTrip.worldZ).toBe(0);
  });

  it('calculates gross, usable, and allocated areas independently across every zone and the facility total', () => {
    const { facility } = buildFixture();

    expect(facility.totals.footprintSqFt).toBe(1360 * 860);
    expect(facility.validation.footprintExact).toBe(true);
    expect(facility.validation.areaHierarchyValid).toBe(true);

    for (const z of facility.zones) {
      expect(z.areaMetrics.grossAreaSqFt).toBeGreaterThanOrEqual(z.areaMetrics.usableAreaSqFt);
      expect(z.areaMetrics.usableAreaSqFt).toBeGreaterThanOrEqual(z.areaMetrics.allocatedAreaSqFt);
    }

    expect(facility.totals.grossAreaSqFt).toBeGreaterThan(facility.totals.usableAreaSqFt);
    expect(facility.totals.usableAreaSqFt).toBeGreaterThan(facility.totals.allocatedAreaSqFt);
  });

  it('recomputes expanded boundaries & interfaces parametrically when preliminary dimensions change', () => {
    const { model, framework, zoning } = buildFixture();
    const updated = buildMasterFacilityModel(model, framework, zoning, {
      ...DEFAULT_MASTER_FACILITY_ASSUMPTIONS,
      northInboundDepthFt: 240,
      westReserveWidthFt: 300,
    });

    expect(updated.coordinateSystem.totalLengthFt).toBe(1440);
    expect(updated.coordinateSystem.totalWidthFt).toBe(920);
    expect(updated.validation.zeroOverlaps).toBe(true);
    expect(updated.validation.corePreservedAtOrigin).toBe(true);
    expect(updated.interfaces).toHaveLength(8);
  });

  it('exposes Facility zone selection, visibility, and envelope toggles cleanly in the UI props', () => {
    const { model, framework, facility } = buildFixture();
    const noop = () => {};
    const vis: VisibilityState = {
      columns: true,
      concreteSlabs: true,
      steelDecking: true,
      primaryGirders: true,
      secondaryBeams: true,
      trusses: true,
      structuralConnections: true,
      automationGrid: true,
      loadPaths: false,
      shaftReservations: true,
      grid: true,
      dimensions: true,
      moduleBoundaries: true,
      primaryHighways: true,
      secondaryHighways: true,
      intersections: true,
      storageBarcodes: true,
      travelBarcodes: true,
      restrictedLocations: true,
      deployedRacks: true,
      deployedRobots: true,
      deployedStations: true,
      deployedCharging: true,
      facilityZones: true,
      zoneLabels: true,
      exteriorWalls: true,
      internalPartitions: false,
      roofs: false,
      orientationIndicator: true,
      inboundOperations: true,
      inboundPathways: true,
      inboundMaintenanceEnvelopes: false,
      reserveStorage: true,
      reserveReplenishmentFlows: true,
      reserveTrafficLanes: true,
      outboundOperations: true,
      outboundStreams: true,
      outboundExceptions: true,
      verticalTransport: true,
      verticalMaintenanceEnvelopes: false,
    };

    const html = renderToStaticMarkup(
      createElement(ViewportToolbar, {
        projectBar: createElement(HeaderOverlay, { model, framework }),
        viewPreset: 'isometric',
        selectedFloor: 'ALL',
        selectedMacroZone: 'Z01',
        zoneVisibility: DEFAULT_ZONE_VISIBILITY,
        framingMode: 'deep_steel_girder',
        navigationLayoutMode: 'single_lane_optimized',
        deploymentScope: 'full_facility',
        showLoadedRacks: true,
        visibility: vis,
        slabOpacity: 0.88,
        showZoneBoundaries: true,
        showZoneNames: true,
        legendOpen: false,
        fullscreenViewport: false,
        explorerOpen: false,
        explorerPinned: false,
        inspectorOpen: false,
        inspectorPinned: true,
        framingOpen: false,
        modulesOpen: false,
        configOpen: false,
        layoutEditorOpen: false,
        onSelectViewPreset: noop,
        onSelectFloor: noop,
        onSelectMacroZone: noop,
        onToggleZoneVisibility: noop,
        onFitFacility: noop,
        onFitSection: noop,
        onResetView: noop,
        onChangeFramingMode: noop,
        onChangeNavigationLayoutMode: noop,
        onChangeDeploymentScope: noop,
        onToggleLoadedRacks: noop,
        onToggleVisibility: noop,
        onChangeSlabOpacity: noop,
        onToggleZoneBoundaries: noop,
        onToggleZoneNames: noop,
        onToggleLegend: noop,
        onToggleFullscreen: noop,
        onToggleExplorer: noop,
        onToggleFraming: noop,
        onToggleModules: noop,
        onToggleConfig: noop,
        onTogglePerf: noop,
        onToggleEquipMgr: noop,
        onOpenEngineeringTab: noop,
        onToggleInspector: noop,
        onToggleLayoutEditor: noop,
        initialOpenMenu: 'display',
      }),
    );

    expect(html).toContain('Facility');
    expect(html).toContain('Z01');
    expect(html).toContain('Display');
    expect(html).toContain('Internal Partitions');
    expect(facility.retainedEnclosures).toHaveLength(4);
    expect(facility.interfaces.every((i) => i.openPlanByDefault)).toBe(true);
  });
});
