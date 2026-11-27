import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EngineeringShowcasePage } from '../components/showcase/EngineeringShowcasePage';
import { ShowcaseGallery } from '../components/showcase/ShowcaseGallery';
import { ShowcasePresentationMode } from '../components/showcase/ShowcasePresentationMode';
import { ViewportToolbar } from '../components/ui/ViewportToolbar';
import { cloneDefaultConfig } from '../config/buildingConfig';
import {
  DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  buildFacilityDeployment,
} from '../equipment/facilityDeploymentEngine';
import { buildMasterFacilityModel } from '../facility/masterFacilityModel';
import { buildInboundOperationsModel } from '../inbound/inboundOperationsModel';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralFramework } from '../model/structuralFramework';
import { generateStructuralModel } from '../model/structuralModel';
import { buildOutboundOperationsModel } from '../outbound/outboundOperationsModel';
import { buildReserveStorageModel } from '../reserve/reserveStorageModel';
import type { VisibilityState } from '../types/viewport';
import { buildVerticalTransportModel } from '../vertical/verticalTransportModel';
import { buildWalkCollisionGrid } from '../walk/walkCollisionGrid';
import { buildWalkNavigationGraph } from '../walk/walkNavigationGraph';
import { createDefaultMasterZoningConfig } from '../zoning/facilityZoningDefaults';
import { analyzeMasterFacilityZoning } from '../zoning/facilityZoningEngine';
import {
  SHOWCASE_GALLERY_BY_ID,
  SHOWCASE_GALLERY_ITEMS,
} from './showcaseAssets';
import {
  SHOWCASE_PRESENTATION_SLIDES,
  buildShowcaseLiveSpecs,
} from './showcaseData';

function createLiveSpecsFixture() {
  const config = cloneDefaultConfig();
  const model = generateStructuralModel(config);
  const initialL00 = generateAutomationField(model, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(model, initialL00);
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
  const floorFields = [l00, l01, l02] as const;
  const facilityDeployment = buildFacilityDeployment(
    model,
    framework,
    floorFields,
    DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  );
  const zoningAnalysis = analyzeMasterFacilityZoning(
    createDefaultMasterZoningConfig(),
    floorFields,
  );
  const masterFacility = buildMasterFacilityModel(model, framework, zoningAnalysis);
  const inboundOperations = buildInboundOperationsModel(masterFacility.zoneById.Z01);
  const reserveStorage = buildReserveStorageModel(
    masterFacility.zoneById.Z04.worldBounds,
    masterFacility.zoneById.Z04.clearHeightFt,
  );
  const outboundOperations = buildOutboundOperationsModel(masterFacility.zoneById.Z03);
  const verticalTransport = buildVerticalTransportModel(model, framework);
  const walkGraph = buildWalkNavigationGraph({
    structuralModel: model,
    framework,
    masterFacility,
    floorFields,
    facilityDeployment,
    inboundOperations,
    reserveStorage,
    outboundOperations,
  });
  const walkCollisionGrid = buildWalkCollisionGrid({
    structuralModel: model,
    framework,
    masterFacility,
    facilityDeployment,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
  });

  return buildShowcaseLiveSpecs({
    model,
    framework,
    masterFacility,
    floorFields,
    facilityDeployment,
    zoningAnalysis,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
    walkGraph,
    walkCollisionGrid,
  });
}

const DEFAULT_TEST_VISIBILITY: VisibilityState = {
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

const noop = () => undefined;

describe('Project TRIDENT Integrated Engineering Showcase', () => {
  it('derives accurate live specifications from active models with conceptual boundaries', () => {
    const specs = createLiveSpecsFixture();

    expect(specs.generatedFromLiveModel).toBe(true);
    expect(specs.isValidatedOperatingCapacity).toBe(false);
    expect(specs.facility.totalLengthFt).toBe(1360);
    expect(specs.facility.totalWidthFt).toBe(860);
    expect(specs.facility.zoneCount).toBe(5);
    expect(specs.floors).toHaveLength(3);
    expect(specs.structure.columnsCount).toBe(66);
    expect(specs.automation.totalRacks).toBeGreaterThan(20000);
    expect(specs.automation.totalRobots).toBeGreaterThan(0);
    expect(specs.operations.inboundDockCount).toBeGreaterThan(0);
    expect(specs.operations.outboundDockCount).toBeGreaterThan(0);
    expect(specs.operations.verticalLiftCount).toBeGreaterThan(0);
    expect(specs.operations.walkNodesCount).toBeGreaterThan(0);
    expect(specs.disclaimers.overall).toContain('Modeled digital-twin specifications');
  });

  it('registers all 17 authentic WebGL gallery captures and 10 presentation slides', () => {
    expect(SHOWCASE_GALLERY_ITEMS).toHaveLength(17);
    for (const item of SHOWCASE_GALLERY_ITEMS) {
      expect(item.id.length).toBeGreaterThan(0);
      expect(item.targetId.length).toBeGreaterThan(0);
      expect(item.imageUrl.length).toBeGreaterThan(0);
    }

    expect(SHOWCASE_PRESENTATION_SLIDES).toHaveLength(10);
    for (const slide of SHOWCASE_PRESENTATION_SLIDES) {
      expect(slide.imageIds.length).toBeGreaterThan(0);
      for (const imgId of slide.imageIds) {
        expect(SHOWCASE_GALLERY_BY_ID[imgId]).toBeDefined();
      }
    }
  });

  it('renders EngineeringShowcasePage with Blue Ship Sync branding, live metrics, and disclaimers', () => {
    const specs = createLiveSpecsFixture();
    const html = renderToStaticMarkup(
      createElement(EngineeringShowcasePage, {
        specs,
        onClose: noop,
        onOpenPresentation: noop,
        onExploreIn3D: noop,
      }),
    );

    expect(html).toContain('BLUE SHIP SYNC LLC');
    expect(html).toContain('Project TRIDENT');
    expect(html).toContain('L00 · Ground Fulfillment');
    expect(html).toContain('L01 · Elevated Mid Level');
    expect(html).toContain('L02 · Upper Level');
    expect(html).toContain('MODELED SPECIFICATION BOUNDARY');
    expect(html).toContain('Complete Facility Isometric Overview');
    expect(html).toContain('TRIDENT Walk — Human-Scale Street View');
    expect(html).toContain('Return to 3D Workspace');
  });

  it('renders ShowcaseGallery and ShowcasePresentationMode cleanly', () => {
    const specs = createLiveSpecsFixture();
    const galleryHtml = renderToStaticMarkup(
      createElement(ShowcaseGallery, {
        items: SHOWCASE_GALLERY_ITEMS,
        onExploreIn3D: noop,
      }),
    );
    expect(galleryHtml).toContain('Explore in 3D');
    expect(galleryHtml).toContain('Open-Plan Interior Sightlines');

    const presHtml = renderToStaticMarkup(
      createElement(ShowcasePresentationMode, {
        specs,
        onExitToWorkspace: noop,
        onOpenShowcase: noop,
        onExploreIn3D: noop,
      }),
    );
    expect(presHtml).toContain('Slide 01 / 10');
    expect(presHtml).toContain('Open Full Facility in 3D');
    expect(presHtml).toContain('Showcase View');
    expect(presHtml).toContain('Exit to 3D');
  });

  it('renders the Showcase trigger button in ViewportToolbar', () => {
    const toolbarHtml = renderToStaticMarkup(
      createElement(ViewportToolbar, {
        viewPreset: 'isometric',
        selectedFloor: 'ALL',
        framingMode: 'deep_steel_girder',
        navigationLayoutMode: 'single_lane_optimized',
        deploymentScope: 'full_facility',
        showLoadedRacks: true,
        visibility: DEFAULT_TEST_VISIBILITY,
        slabOpacity: 0.88,
        showZoneBoundaries: true,
        showZoneNames: true,
        legendOpen: false,
        fullscreenViewport: false,
        explorerOpen: false,
        explorerPinned: false,
        inspectorOpen: false,
        inspectorPinned: false,
        framingOpen: false,
        modulesOpen: false,
        configOpen: false,
        layoutEditorOpen: false,
        onSelectViewPreset: noop,
        onSelectFloor: noop,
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
        onOpenShowcase: noop,
      }),
    );

    expect(toolbarHtml).toContain('cad-bar-btn-showcase');
    expect(toolbarHtml).toContain('Showcase');
  });
});
