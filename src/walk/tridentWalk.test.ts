import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FacilityMinimap } from '../components/walk/FacilityMinimap';
import { FacilitySearchModal } from '../components/walk/FacilitySearchModal';
import { TridentWalkHud } from '../components/walk/TridentWalkHud';
import { WalkEquipmentCard } from '../components/walk/WalkEquipmentCard';
import { ViewportContextMenu } from '../components/ui/ViewportContextMenu';
import { DEFAULT_VIEWPORT_MOUSE_CONTROLS } from '../types/viewport';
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
import type { RendererTelemetrySnapshot } from '../types/rendering';
import { buildVerticalTransportModel } from '../vertical/verticalTransportModel';
import type { WalkSearchCategory } from './tridentWalkTypes';
import {
  buildWalkCollisionGrid,
  isSegmentClearOfColliders,
  resolveWalkMovement,
} from './walkCollisionGrid';
import { buildPredefinedGuidedTours } from './walkGuidedTours';
import { buildWalkNavigationGraph, findShortestWalkRoute } from './walkNavigationGraph';
import { buildFacilitySearchIndex, searchFacilityLocations } from './walkSearchIndex';
import { resolveWalkRenderState } from './walkVisibilityModel';
import { DEFAULT_ZONE_VISIBILITY } from '../facility/masterFacilityModel';

function createFullDigitalTwinFixture() {
  const config = cloneDefaultConfig();
  const structuralModel = generateStructuralModel(config);
  const initialL00 = generateAutomationField(structuralModel, undefined, { floorId: 'L00' });
  const framework = generateStructuralFramework(structuralModel, initialL00);
  const l01Shafts = framework.shafts.filter((s) => s.floorId === 'L01');
  const l02Shafts = framework.shafts.filter((s) => s.floorId === 'L02');
  const l00 = generateAutomationField(structuralModel, undefined, {
    floorId: 'L00',
    excludeRects: l01Shafts,
  });
  const l01 = generateAutomationField(structuralModel, undefined, {
    floorId: 'L01',
    surfaceElevationFt: framework.firstFloorFflFt,
    excludeRects: l01Shafts,
  });
  const l02 = generateAutomationField(structuralModel, undefined, {
    floorId: 'L02',
    surfaceElevationFt: framework.secondFloorFflFt,
    excludeRects: l02Shafts,
  });
  const floorFields = [l00, l01, l02] as const;
  const facilityDeployment = buildFacilityDeployment(
    structuralModel,
    framework,
    floorFields,
    DEFAULT_FACILITY_DEPLOYMENT_CONFIG
  );
  const masterFacility = buildMasterFacilityModel(structuralModel, framework);
  const inboundOperations = buildInboundOperationsModel(masterFacility.zoneById.Z01);
  const reserveStorage = buildReserveStorageModel(
    masterFacility.zoneById.Z04.worldBounds,
    masterFacility.zoneById.Z04.clearHeightFt
  );
  const outboundOperations = buildOutboundOperationsModel(masterFacility.zoneById.Z03);
  const verticalTransport = buildVerticalTransportModel(structuralModel, framework);

  const graph = buildWalkNavigationGraph({
    structuralModel,
    framework,
    masterFacility,
    floorFields,
    facilityDeployment,
    inboundOperations,
    reserveStorage,
    outboundOperations,
  });

  const collisionGrid = buildWalkCollisionGrid({
    structuralModel,
    framework,
    masterFacility,
    facilityDeployment,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
  });

  const searchItems = buildFacilitySearchIndex({
    graph,
    masterFacility,
    floorFields,
    facilityDeployment,
    inboundOperations,
    reserveStorage,
    outboundOperations,
    verticalTransport,
  });

  const tours = buildPredefinedGuidedTours(graph, searchItems);

  return {
    structuralModel,
    framework,
    floorFields,
    facilityDeployment,
    masterFacility,
    graph,
    collisionGrid,
    searchItems,
    tours,
  };
}

describe('Stage 05.2.11 — TRIDENT Walk Immersive Navigation Engine', () => {
  it('covers exterior yards, all 5 macro zones, admin control tower, and L00/L01/L02 via personnel-only vertical connectors', () => {
    const { graph } = createFullDigitalTwinFixture();

    const zonesCovered = new Set(graph.nodes.map((n) => n.zoneId));
    expect(zonesCovered.has('EXTERIOR')).toBe(true);
    expect(zonesCovered.has('Z01')).toBe(true);
    expect(zonesCovered.has('Z02')).toBe(true);
    expect(zonesCovered.has('Z03')).toBe(true);
    expect(zonesCovered.has('Z04')).toBe(true);
    expect(zonesCovered.has('Z05')).toBe(true);

    expect(graph.nodesByFloor.L00.length).toBeGreaterThan(15);
    expect(graph.nodesByFloor.L01.length).toBeGreaterThan(10);
    expect(graph.nodesByFloor.L02.length).toBeGreaterThan(10);

    // Every vertical connector must be a modeled stair or personnel elevator — NEVER material-only lifts
    expect(graph.connectors.length).toBe(4);
    for (const c of graph.connectors) {
      expect(c.isMaterialOnlyLift).toBe(false);
    }
    expect(graph.nodes.some((n) => n.id.includes('VMT'))).toBe(false);
    expect(graph.nodeById.has('TRD-WLK-Z05-CTRL-TOWER')).toBe(true);
  });

  it('routes across all three levels through personnel connectors and clearly rejects restricted MHE zones', () => {
    const { graph } = createFullDigitalTwinFixture();

    const multiFloorRoute = findShortestWalkRoute(
      graph,
      'TRD-WLK-EXT-NORTH',
      'TRD-WLK-Z02-L02-R1-C2',
      { pedestrianOnly: true }
    );
    expect(multiFloorRoute.reachable).toBe(true);
    expect(multiFloorRoute.floorTransitions.length).toBeGreaterThanOrEqual(1);
    expect(multiFloorRoute.totalDistanceFt).toBeGreaterThan(200);

    const restrictedRoute = findShortestWalkRoute(
      graph,
      'TRD-WLK-EXT-NORTH',
      'TRD-WLK-MHE-RESTRICTED',
      { pedestrianOnly: true }
    );
    expect(restrictedRoute.reachable).toBe(false);
    expect(restrictedRoute.unreachableReason).toMatch(/restricted MHE/i);
  });

  it('enforces spatial-hash collision detection against columns/racks/walls and floor elevation locks in Walk vs unrestricted Fly mode', () => {
    const { collisionGrid, structuralModel } = createFullDigitalTwinFixture();
    expect(collisionGrid.totalColliders).toBeGreaterThan(150);

    // Interior structural column sits at (0, 50)
    const sampleCol = structuralModel.columns.find((c) => c.worldX === 0 && c.worldZ === 50)!;
    expect(sampleCol).toBeDefined();

    // Try walking straight into column (0, 50) -> blocked in X/Z and locked to L00 eyeHeight = 5.5
    const walkBlocked = resolveWalkMovement(
      collisionGrid,
      'L00',
      [-8, 5.5, 50],
      [0, -20, 50], // also attempt falling below floor (-20)
      { mode: 'walk', eyeHeightFt: 5.5 }
    );
    expect(walkBlocked.collided).toBe(true);
    expect(walkBlocked.position[1]).toBe(5.5); // Never falls through slab

    // Same coordinate in Fly mode passes freely in 3D
    const flyUnrestricted = resolveWalkMovement(
      collisionGrid,
      'L00',
      [-8, 30, 50],
      [0, 62, 50],
      { mode: 'fly', eyeHeightFt: 5.5 }
    );
    expect(flyUnrestricted.collided).toBe(false);
    expect(flyUnrestricted.position[1]).toBe(62);
  });

  it('indexes and searches all 12 facility categories using existing model coordinates', () => {
    const { searchItems } = createFullDigitalTwinFixture();

    const expectedCategories: WalkSearchCategory[] = [
      'rack',
      'storage_location',
      'equipment',
      'amr',
      'induction_station',
      'picking_station',
      'dock_door',
      'floor_section',
      'structural_bay',
      'office_room',
      'charging_station',
      'maintenance_bay',
    ];
    const present = new Set(searchItems.map((i) => i.category));
    for (const cat of expectedCategories) {
      expect(present.has(cat)).toBe(true);
    }

    const bayHits = searchFacilityLocations(searchItems, 'M13', 'structural_bay');
    expect(bayHits.length).toBeGreaterThanOrEqual(1);
    const towerHits = searchFacilityLocations(searchItems, 'Control Tower', 'office_room');
    expect(towerHits[0].floorId).toBe('L01');
  });

  it('builds all 9 predefined operational guided tours anchored to valid graph nodes', () => {
    const { tours, graph } = createFullDigitalTwinFixture();

    expect(tours.map((t) => t.id)).toEqual([
      'executive_overview',
      'inbound_receiving',
      'pallet_fulfillment',
      'case_fulfillment',
      'each_fulfillment',
      'mixed_sku_palletization',
      'packaging_dispatch',
      'amr_transportation',
      'charging_maintenance',
    ]);

    for (const tour of tours) {
      expect(tour.waypoints.length).toBeGreaterThanOrEqual(3);
      expect(tour.estimatedDurationSec).toBeGreaterThan(15);
      for (const wp of tour.waypoints) {
        if (wp.nodeId) {
          expect(graph.nodeById.has(wp.nodeId)).toBe(true);
        }
      }
    }
  });

  it('renders HUD, Minimap, Universal Search Modal, and Equipment Card cleanly via React SSR', () => {
    const { masterFacility, floorFields, graph, searchItems, tours } =
      createFullDigitalTwinFixture();

    const sampleItem = searchItems.find((i) => i.category === 'dock_door')!;
    const telemetry: RendererTelemetrySnapshot = {
      fps: 60,
      frameTimeMs: 16.6,
      p95FrameTimeMs: 18.2,
      drawCalls: 42,
      triangles: 12000,
      visibleInstances: 24000,
      geometries: 18,
      textures: 4,
      jsHeapUsedMb: 128,
      jsHeapTotalMb: 256,
      gpuRenderer: 'Test Renderer',
      webglVersion: 'WebGL 2.0',
      webgpuSupported: false,
      webgpuAdapterName: null,
      activeLodTier: 'close',
      renderMode: 'demand',
      isIdle: false,
      framesRenderedTotal: 100,
      activeChunks: 5,
      frustumCulledChunks: 0,
      lastRebuildMs: 12,
      workerEnabled: true,
    };

    const pose = {
      x: 0,
      y: 5.5,
      z: -320,
      yawRad: 0,
      pitchRad: 0,
      fovDeg: 65,
      floorId: 'L00' as const,
      activeNodeId: 'TRD-WLK-Z01-QA',
      zoneId: 'Z01' as const,
      sectionId: 'C' as const,
      moduleId: null,
      locationLabel: 'Z01 Inbound · L00',
    };

    const hudHtml = renderToStaticMarkup(
      createElement(TridentWalkHud, {
        walkMode: 'street_view',
        pose,
        settings: {
          eyeHeightFt: 5.5,
          fovDeg: 68,
          visualPreset: 'balanced',
          lightingMode: 'daylight',
          floorVisibilityMode: 'full_facility',
          adaptiveQuality: true,
          floorSpecificRendering: false,
          showStreetArrows: true,
          showRouteRibbon: true,
        },
        telemetry,
        masterFacility,
        floorFields,
        graph,
        route: null,
        destinationPos: null,
        canStepBack: true,
        fullscreenViewport: false,
        searchItems,
        inspectedItem: sampleItem,
        tours,
        activeTourId: 'executive_overview',
        activeTourWaypointIndex: 0,
        tourPlaying: false,
        tourSpeed: 1,
        onChangeMode: () => undefined,
        onSwitchFloor: () => undefined,
        onStepBack: () => undefined,
        onResetOrientation: () => undefined,
        onAdjustZoomFov: () => undefined,
        onUpdateSettings: () => undefined,
        onClickMapNavigate: () => undefined,
        onSearchNavigate: () => undefined,
        onSearchShowOnMap: () => undefined,
        onSearchInspect: () => undefined,
        onSearchFitEngineering: () => undefined,
        onIsolate3DItem: () => undefined,
        onOpenDockedInspector: () => undefined,
        onCloseInspectedItem: () => undefined,
        onSelectTour: () => undefined,
        onToggleTourPlay: () => undefined,
        onStepTourWaypoint: () => undefined,
        onChangeTourSpeed: () => undefined,
        onSaveCustomTour: () => undefined,
        onDeleteCustomTour: () => undefined,
        onToggleFullscreen: () => undefined,
        onExitWalk: () => undefined,
      })
    );

    expect(hudHtml).toContain('TRIDENT WALK');
    expect(hudHtml).toContain('Exit Walk');
    expect(hudHtml).toContain(sampleItem.id);

    const searchHtml = renderToStaticMarkup(
      createElement(FacilitySearchModal, {
        open: true,
        items: searchItems.slice(0, 5),
        onNavigateTo: () => undefined,
        onShowOnMap: () => undefined,
        onInspectEquipment: () => undefined,
        onFitInEngineering: () => undefined,
        onClose: () => undefined,
      })
    );
    expect(searchHtml).toContain('Facility Search &amp; Routing');
    expect(searchHtml).toContain('Navigate To');

    const mapHtml = renderToStaticMarkup(
      createElement(FacilityMinimap, {
        masterFacility,
        floorFields,
        graph,
        pose,
        route: null,
        destinationPos: null,
        collapsed: false,
        expanded: false,
        onToggleCollapsed: () => undefined,
        onToggleExpanded: () => undefined,
        onClickMapNavigate: () => undefined,
      })
    );
    expect(mapHtml).toContain('Z02');

    const cardHtml = renderToStaticMarkup(
      createElement(WalkEquipmentCard, {
        item: sampleItem,
        onIsolate3D: () => undefined,
        onOpenDockedInspector: () => undefined,
        onNavigateTo: () => undefined,
        onClose: () => undefined,
      })
    );
    expect(cardHtml).toContain('Isolate in 3D');

    // Left-click / Right-click options & context menu coverage
    expect(DEFAULT_VIEWPORT_MOUSE_CONTROLS).toEqual({
      engineeringLeft: 'orbit',
      engineeringRight: 'pan_and_menu',
      walkLeft: 'drag_look',
      walkRight: 'context_menu',
    });

    const engMenuHtml = renderToStaticMarkup(
      createElement(ViewportContextMenu, {
        position: { x: 120, y: 120 },
        walkMode: 'engineering',
        selectedFloor: 'ALL',
        walkFloorId: 'L00',
        fullscreenViewport: false,
        onClose: () => undefined,
        onFitFacility: () => undefined,
        onFitSection: () => undefined,
        onResetView: () => undefined,
        onSelectFloor: () => undefined,
        onEnterWalk: () => undefined,
        onWalkStepBack: () => undefined,
        onWalkResetOrientation: () => undefined,
        onWalkChangeMode: () => undefined,
        onWalkSwitchFloor: () => undefined,
        onWalkOpenSearch: () => undefined,
        onExitWalk: () => undefined,
        onOpenInspector: () => undefined,
        onToggleFullscreen: () => undefined,
      })
    );
    expect(engMenuHtml).toContain('ENGINEERING VIEWPORT');
    expect(engMenuHtml).toContain('Enter TRIDENT Walk');

    const walkMenuHtml = renderToStaticMarkup(
      createElement(ViewportContextMenu, {
        position: { x: 200, y: 200 },
        walkMode: 'street_view',
        selectedFloor: 'L00',
        walkFloorId: 'L01',
        fullscreenViewport: false,
        onClose: () => undefined,
        onFitFacility: () => undefined,
        onFitSection: () => undefined,
        onResetView: () => undefined,
        onSelectFloor: () => undefined,
        onEnterWalk: () => undefined,
        onWalkStepBack: () => undefined,
        onWalkResetOrientation: () => undefined,
        onWalkChangeMode: () => undefined,
        onWalkSwitchFloor: () => undefined,
        onWalkOpenSearch: () => undefined,
        onExitWalk: () => undefined,
        onOpenInspector: () => undefined,
        onToggleFullscreen: () => undefined,
      })
    );
    expect(walkMenuHtml).toContain('TRIDENT WALK');
    expect(walkMenuHtml).toContain('Step Back to Previous Node');
  });

  it('Stage 05.2.11.1: keeps all 3 floors and facility zones visible in Full Facility mode on L00/L01/L02 and isolates only when Current Floor Only is explicitly chosen', () => {
    const { framework } = createFullDigitalTwinFixture();
    const dummyVis = {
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

    // Full Facility on L00: MUST render L00, L01, L02 continuously + opaque walls/roofs + true datums (0, 27, 54)
    const fullL00 = resolveWalkRenderState(
      'walk',
      'L00',
      'full_facility',
      ['L00'],
      dummyVis,
      { L00: 0, L01: 40, L02: 80 },
      { ...DEFAULT_ZONE_VISIBILITY, Z04: false }
    );
    expect(fullL00.structuralFloorIds).toEqual(['L00', 'L01', 'L02']);
    expect(fullL00.equipmentFloorIds).toEqual(['L00', 'L01', 'L02']);
    expect(fullL00.immersiveOpaqueEnvelopes).toBe(true);
    expect(fullL00.showRoofs).toBe(true);
    expect(fullL00.showExteriorWalls).toBe(true);
    expect(fullL00.effectiveFloorOffsets).toEqual({ L00: 0, L01: 0, L02: 0 });
    expect(fullL00.floorOpacityOverrides).toEqual({ L01: 1.0, L02: 1.0 });
    expect(fullL00.zoneVisibility).toEqual({ Z01: true, Z02: true, Z03: true, Z04: true, Z05: true });
    expect(framework.firstFloorFflFt).toBe(27);
    expect(framework.secondFloorFflFt).toBe(54);

    // Current Floor Only on L01: isolates L01 cleanly ONLY when explicitly selected
    const isoL01 = resolveWalkRenderState(
      'walk',
      'L01',
      'current_floor_only',
      ['L00', 'L01', 'L02'],
      dummyVis,
      { L00: 0, L01: 0, L02: 0 },
      DEFAULT_ZONE_VISIBILITY
    );
    expect(isoL01.structuralFloorIds).toEqual(['L01']);
    expect(isoL01.equipmentFloorIds).toEqual(['L01']);

    // Transparent Upper Floors on L00: L01 & L02 drop to 0.26 opacity while on L00
    const transL00 = resolveWalkRenderState(
      'walk',
      'L00',
      'transparent_upper',
      ['L00'],
      dummyVis,
      { L00: 0, L01: 0, L02: 0 },
      DEFAULT_ZONE_VISIBILITY
    );
    expect(transL00.structuralFloorIds).toEqual(['L00', 'L01', 'L02']);
    expect(transL00.floorOpacityOverrides).toEqual({ L01: 0.26, L02: 0.26 });

    // Transparent Upper Floors on L01: L01 opaque (1.0) while L02 translucent (0.26)
    const transL01 = resolveWalkRenderState(
      'walk',
      'L01',
      'transparent_upper',
      ['L01'],
      dummyVis,
      { L00: 0, L01: 0, L02: 0 },
      DEFAULT_ZONE_VISIBILITY
    );
    expect(transL01.floorOpacityOverrides).toEqual({ L01: 1.0, L02: 0.26 });

    // Structural View emphasizes steel framing across all 3 levels
    const structView = resolveWalkRenderState(
      'walk',
      'L00',
      'structural_view',
      ['L00'],
      dummyVis,
      { L00: 0, L01: 0, L02: 0 },
      DEFAULT_ZONE_VISIBILITY
    );
    expect(structView.structuralFloorIds).toEqual(['L00', 'L01', 'L02']);
    expect(structView.equipmentFloorIds).toEqual([]);
    expect(structView.hideNonStructuralEquipment).toBe(true);

    // Cutaway View removes roof & exterior walls while keeping all 3 floor levels
    const cutaway = resolveWalkRenderState(
      'walk',
      'L00',
      'cutaway_view',
      ['L00'],
      dummyVis,
      { L00: 0, L01: 0, L02: 0 },
      DEFAULT_ZONE_VISIBILITY
    );
    expect(cutaway.showRoofs).toBe(false);
    expect(cutaway.showExteriorWalls).toBe(false);
    expect(cutaway.structuralFloorIds).toEqual(['L00', 'L01', 'L02']);

    // Engineering mode preserves caller's activeFloorIds, offsets, and visibility unchanged
    const engRestore = resolveWalkRenderState(
      'engineering',
      'L00',
      'current_floor_only',
      ['L00'],
      dummyVis,
      { L00: 0, L01: 35, L02: 70 },
      DEFAULT_ZONE_VISIBILITY
    );
    expect(engRestore.isWalkActive).toBe(false);
    expect(engRestore.structuralFloorIds).toEqual(['L00']);
    expect(engRestore.effectiveFloorOffsets).toEqual({ L00: 0, L01: 35, L02: 70 });
    expect(engRestore.showInternalPartitions).toBe(false);
  });

  it('Stage 05.2.11.2: removes redundant inter-zone partition walls & collision barriers while preserving compound envelope and retained Z05 enclosures', () => {
    const { masterFacility, floorFields, graph, collisionGrid } = createFullDigitalTwinFixture();

    // 1. Crossings across all removed zone partitions (Z01<->Z02, Z02<->Z03, Z04<->Z01/Z02/Z03, Z02<->Z05) have ZERO invisible partition barriers
    const openCrossings: Array<{ name: string; from: [number, number]; to: [number, number] }> = [
      { name: 'Z01<->Z02 West Bay Crossing', from: [-350, -257], to: [-350, -246] },
      { name: 'Z01<->Z02 West Seam Crossing', from: [-250, -257], to: [-250, -246] },
      { name: 'Z01<->Z02 Center Seam Crossing', from: [-50, -257], to: [-50, -246] },
      { name: 'Z01<->Z02 East Seam Crossing', from: [250, -257], to: [250, -246] },
      { name: 'Z02<->Z03 West Seam Crossing', from: [-350, 246.5], to: [-350, 251.5] },
      { name: 'Z02<->Z03 Center Seam Crossing', from: [-50, 246.5], to: [-50, 251.5] },
      { name: 'Z02<->Z03 West Aisle Crossing', from: [-171, 247.5], to: [-171, 272] },
      { name: 'Z02<->Z03 East Aisle Crossing', from: [171, 247.5], to: [171, 272] },
      { name: 'Z02<->Z03 East Seam Crossing', from: [350, 246.5], to: [350, 251.5] },
      { name: 'Z04<->Z01 Crossing', from: [-512, -310], to: [-488, -310] },
      { name: 'Z04<->Z02 North Aisle Crossing', from: [-508, -200], to: [-496, -200] },
      { name: 'Z04<->Z02 Center Crossing', from: [-508, 0], to: [-496, 0] },
      { name: 'Z04<->Z02 South Aisle Crossing', from: [-508, 200], to: [-496, 200] },
      { name: 'Z04<->Z03 Pedestrian Corridor Crossing', from: [-508, 403.5], to: [-488, 403.5] },
      { name: 'Z02<->Z05 Open Concourse', from: [488, 0], to: [512, 0] },
    ];
    for (const c of openCrossings) {
      const res = isSegmentClearOfColliders(collisionGrid, 'L00', c.from, c.to);
      expect(res, `${c.name} blocked by ${res.blockedByLabel}`).toEqual({
        clear: true,
        blockedByLabel: null,
      });
    }

    const hasLegacyInterfaceCollider = Array.from(collisionGrid.cellsByFloor.L00.values()).some(
      (bucket) => bucket.some((box) => box.id.startsWith('TRD-IF-'))
    );
    expect(hasLegacyInterfaceCollider).toBe(false);

    // 2. External compound wall blocks direct smash through solid section, while yard gates (x=0 N/S, z=0 E/W) are open
    const extNorthBlocked = resolveWalkMovement(
      collisionGrid,
      'L00',
      [-120, 5.5, -427.5],
      [-120, 5.5, -429.5],
      { mode: 'walk', eyeHeightFt: 5.5 }
    );
    expect(extNorthBlocked.collided).toBe(true);
    expect(isSegmentClearOfColliders(collisionGrid, 'L00', [-120, -420], [-120, -434]).clear).toBe(
      false
    );
    const extNorthGate = isSegmentClearOfColliders(collisionGrid, 'L00', [0, -445], [0, -415]);
    expect(extNorthGate.clear).toBe(true);

    // 3. Retained Z05 2-hr Fire-Rated MEP enclosure collides along solid wall, while Z05 office west doorway is open
    const mepEnc = masterFacility.retainedEnclosures.find((e) => e.id === 'TRD-ENC-MEP-FIRE')!;
    const mepBlocked = resolveWalkMovement(
      collisionGrid,
      'L00',
      [mepEnc.worldBounds.minX - 2.5, 5.5, mepEnc.worldBounds.minZ + 12],
      [mepEnc.worldBounds.minX, 5.5, mepEnc.worldBounds.minZ + 12],
      { mode: 'walk', eyeHeightFt: 5.5 }
    );
    expect(mepBlocked.collided).toBe(true);

    const officeEnc = masterFacility.retainedEnclosures.find((e) => e.id === 'TRD-ENC-OPS-OFFICE')!;
    const officeDoorClear = isSegmentClearOfColliders(
      collisionGrid,
      'L00',
      [officeEnc.worldBounds.minX - 6, officeEnc.doorOpening.centerAlongFt],
      [officeEnc.worldBounds.minX + 6, officeEnc.doorOpening.centerAlongFt]
    );
    expect(officeDoorClear.clear).toBe(true);

    // 4. Direct open-plan routes connect adjacent operational wings without airlocks
    const z04ToZ01 = findShortestWalkRoute(graph, 'TRD-WLK-Z04-NORTH', 'TRD-WLK-Z01-DEPAL', {
      pedestrianOnly: true,
    });
    const z04ToZ03 = findShortestWalkRoute(graph, 'TRD-WLK-Z04-BULK', 'TRD-WLK-Z03-STR-A', {
      pedestrianOnly: true,
    });
    const z05ToZ03 = findShortestWalkRoute(graph, 'TRD-WLK-Z05-BREAK', 'TRD-WLK-Z03-STR-C', {
      pedestrianOnly: true,
    });
    expect(z04ToZ01.reachable).toBe(true);
    expect(z04ToZ03.reachable).toBe(true);
    expect(z05ToZ03.reachable).toBe(true);

    // 5. Internal Partitions toggle stays OFF by default in both modes, turns ON only when requested
    const baseVis = {
      columns: true, concreteSlabs: true, steelDecking: true, primaryGirders: true,
      secondaryBeams: true, trusses: true, structuralConnections: true, automationGrid: true,
      loadPaths: false, shaftReservations: true, grid: true, dimensions: true,
      moduleBoundaries: true, primaryHighways: true, secondaryHighways: true, intersections: true,
      storageBarcodes: true, travelBarcodes: true, restrictedLocations: true,
      deployedRacks: true, deployedRobots: true, deployedStations: true, deployedCharging: true,
      facilityZones: true, zoneLabels: true, exteriorWalls: true, internalPartitions: false,
      roofs: false, orientationIndicator: true, inboundOperations: true, inboundPathways: true,
      inboundMaintenanceEnvelopes: false, reserveStorage: true, reserveReplenishmentFlows: true,
      reserveTrafficLanes: true, outboundOperations: true, outboundStreams: true,
      outboundExceptions: true, verticalTransport: true, verticalMaintenanceEnvelopes: false,
    };
    expect(
      resolveWalkRenderState('walk', 'L00', 'full_facility', ['L00'], baseVis, { L00: 0, L01: 0, L02: 0 }, DEFAULT_ZONE_VISIBILITY)
        .showInternalPartitions
    ).toBe(false);
    expect(
      resolveWalkRenderState(
        'walk',
        'L00',
        'full_facility',
        ['L00'],
        { ...baseVis, internalPartitions: true },
        { L00: 0, L01: 0, L02: 0 },
        DEFAULT_ZONE_VISIBILITY
      ).showInternalPartitions
    ).toBe(true);

    // 6. Minimap accurately depicts dashed open-plan zones & enclosed Z05 rooms
    const minimapHtml = renderToStaticMarkup(
      createElement(FacilityMinimap, {
        masterFacility,
        floorFields,
        graph,
        pose: {
          x: 0, y: 5.5, z: 0, yawRad: 0, pitchRad: 0, fovDeg: 68,
          floorId: 'L00', activeNodeId: 'TRD-WLK-Z02-L00-R1-C2',
          zoneId: 'Z02', sectionId: 'C', moduleId: null, locationLabel: 'Z02',
        },
        route: null,
        destinationPos: null,
        collapsed: false,
        expanded: false,
        onToggleCollapsed: () => undefined,
        onToggleExpanded: () => undefined,
        onClickMapNavigate: () => undefined,
      })
    );
    expect(minimapHtml).toContain('stroke-dasharray');
    expect(minimapHtml).toContain('Open-Plan Zones');
  });
});
