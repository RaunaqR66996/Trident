import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../config/buildingConfig';
import { generateAutomationField } from '../model/automationField';
import { generateStructuralModel } from '../model/structuralModel';
import { BARCODE_ATLAS_RECTS } from './spatialAtlasHelper';
import { allocateInstancedEquipmentPool, packBoxMatrices, writeHorizontalPlaneMatrix } from './instancedPool';
import { buildFloorSpatialChunks, computeLodTier, pickNavigationNodeAtWorldXZ } from './spatialIndex';
import { evaluateWebGPUSupport } from './webgpuEval';
import { GRAPHICS_PRESETS } from '../types/rendering';

const ALL_VISIBLE = {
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

describe('Project Trident Stage 02.5 — GPU-First Rendering Optimization', () => {
  it('performs O(1) exact navigation node picking from world coordinates', () => {
    const model = generateStructuralModel(cloneDefaultConfig());
    const field = generateAutomationField(model);
    const activeIds = new Set(field.modules.map((m) => m.moduleId));

    const m01CenterNode = field.nodeById.get('L00-M01-HW-0001')!;
    const hit = pickNavigationNodeAtWorldXZ(
      field,
      model,
      activeIds,
      m01CenterNode.worldX,
      m01CenterNode.worldZ,
    );
    expect(hit).toBeDefined();
    expect(hit!.id).toBe(m01CenterNode.id);

    // Out-of-bounds or culled section returns null without scanning nodes
    expect(pickNavigationNodeAtWorldXZ(field, model, activeIds, -2000, 0)).toBeNull();
    const culledIds = new Set(['M50']);
    expect(
      pickNavigationNodeAtWorldXZ(field, model, culledIds, m01CenterNode.worldX, m01CenterNode.worldZ),
    ).toBeNull();
  });

  it('classifies camera distances/zoom into Far, Medium, and Close LOD tiers across biases', () => {
    const ortho = new THREE.OrthographicCamera(-500, 500, 300, -300, 1, 2000);
    ortho.zoom = 0.5;
    expect(computeLodTier(ortho, 0, 'standard', true)).toBe('far');

    ortho.zoom = 1.2;
    expect(computeLodTier(ortho, 0, 'standard', true)).toBe('medium');

    ortho.zoom = 3.0;
    expect(computeLodTier(ortho, 0, 'standard', true)).toBe('close');

    const persp = new THREE.PerspectiveCamera(45, 1.6, 1, 5000);
    persp.position.set(800, 600, 800);
    expect(computeLodTier(persp, 0, 'standard', true)).toBe('far');
    persp.position.set(120, 100, 120);
    expect(computeLodTier(persp, 0, 'detail', false)).toBe('close');
  });

  it('builds 5 frustum-culled section chunks per floor and cuts FAR-LOD instances by >95%', () => {
    const cfg = cloneDefaultConfig();
    const model = generateStructuralModel(cfg);
    const field = generateAutomationField(model);
    const activeIds = new Set(field.modules.map((m) => m.moduleId));

    const chunked = buildFloorSpatialChunks(
      field,
      model,
      activeIds,
      0,
      ALL_VISIBLE,
      cfg.navigation.corridorLaneWidthFt,
      cfg.navigation.layoutMode,
      cfg.navigation.rackLengthXFt,
      cfg.navigation.rackDepthZFt,
    );

    expect(chunked.chunks).toHaveLength(5);
    expect(chunked.chunks.map((c) => c.sectionId)).toEqual(['A', 'B', 'C', 'D', 'E']);

    // 50 zones + 100 highway cross-strips = 150 instances (vs 31,070 unchunked = 99.5% reduction)
    expect(chunked.totalFarInstances).toBe(150);
    expect(chunked.totalCloseInstances).toBeGreaterThan(20_000);

    for (const c of chunked.chunks) {
      expect(Number.isFinite(c.boundingSphere.radius)).toBe(true);
      expect(c.boundingSphere.radius).toBeGreaterThan(100);
      expect(c.closeAtlas.matrices.some((v) => Number.isNaN(v))).toBe(false);
    }

    // All 8 atlas tile rects stay cleanly normalized within [0, 1]
    for (const rect of Object.values(BARCODE_ATLAS_RECTS)) {
      expect(rect[0]).toBeGreaterThanOrEqual(0);
      expect(rect[1]).toBeGreaterThanOrEqual(0);
      expect(rect[0] + rect[2]).toBeLessThanOrEqual(1);
      expect(rect[1] + rect[3]).toBeLessThanOrEqual(1);
    }
  });

  it('packs typed-array instance transforms and future equipment pools cleanly', () => {
    const planes = new Float32Array(32);
    writeHorizontalPlaneMatrix(planes, 1, 25, 0.5, -15, 4, 6);
    expect(planes[16]).toBe(4);
    expect(planes[16 + 6]).toBe(-6);
    expect(planes[16 + 9]).toBe(1);
    expect(planes[16 + 12]).toBe(25);
    expect(planes[16 + 13]).toBe(0.5);
    expect(planes[16 + 14]).toBe(-15);

    const boxes = packBoxMatrices([{ x: 10, y: 20, z: 30, sx: 2, sy: 4, sz: 6 }]);
    expect(boxes[0]).toBe(2);
    expect(boxes[5]).toBe(4);
    expect(boxes[10]).toBe(6);
    expect(boxes[12]).toBe(10);

    const rackPool = allocateInstancedEquipmentPool('rack_pod', 1000);
    expect(rackPool.matrices).toHaveLength(16_000);
    expect(rackPool.colors).toHaveLength(3_000);
    expect(rackPool.tileRects).toHaveLength(4_000);
  });

  it('provides 4 validated graphics presets and safe WebGPU compatibility probe', async () => {
    expect(GRAPHICS_PRESETS.performance.shadowsEnabled).toBe(false);
    expect(GRAPHICS_PRESETS.balanced.renderMode).toBe('demand');
    expect(GRAPHICS_PRESETS.high.shadowMapSize).toBe(2048);
    expect(GRAPHICS_PRESETS.ultra.shadowMapSize).toBe(4096);

    const probe = await evaluateWebGPUSupport();
    expect(probe.migrationNotes.length).toBeGreaterThanOrEqual(3);
    expect(typeof probe.supported).toBe('boolean');
  });
});
