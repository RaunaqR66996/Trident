import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { cloneDefaultConfig } from '../../config/buildingConfig';
import {
  DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  buildFacilityDeployment,
} from '../../equipment/facilityDeploymentEngine';
import { generateAutomationField } from '../../model/automationField';
import {
  buildInspectionSections,
  resolveExplorerSelection,
} from '../../model/explorerModel';
import { generateStructuralFramework } from '../../model/structuralFramework';
import { generateStructuralModel } from '../../model/structuralModel';
import { buildStructuralValidationRegister } from '../../model/structuralValidationRegister';
import { createInitialTelemetrySnapshot } from '../../types/rendering';
import type { VisibilityState } from '../../types/viewport';
import { createDefaultMasterZoningConfig } from '../../zoning/facilityZoningDefaults';
import { analyzeMasterFacilityZoning } from '../../zoning/facilityZoningEngine';
import { TridentScene } from '../scene/TridentScene';
import { FloorSectionExplorerPanel } from './FloorSectionExplorerPanel';
import { HeaderOverlay } from './HeaderOverlay';
import { ViewportToolbar } from './ViewportToolbar';
import {
  AccordionSection,
  DropdownItem,
  DropdownMenu,
  PanelFlyout,
  ParameterInput,
  ParameterSlider,
  ToggleGroup,
} from './WorkspacePrimitives';
import { WorkspaceStatusBar } from './WorkspaceStatusBar';

function createWorkspaceFixture() {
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
  const floorFields = [l00, l01, l02] as const;
  const sections = buildInspectionSections(l00);
  const explorerSelection = resolveExplorerSelection(
    'ALL',
    { mode: 'entire', selectedSections: [], selectedBayId: null },
    sections,
    model,
    floorFields,
    framework,
    0,
  );
  const deployment = buildFacilityDeployment(
    model,
    framework,
    floorFields,
    DEFAULT_FACILITY_DEPLOYMENT_CONFIG,
  );
  const structuralRegister = buildStructuralValidationRegister(model, framework, deployment);
  const zoningAnalysis = analyzeMasterFacilityZoning(
    createDefaultMasterZoningConfig(),
    floorFields,
  );
  const telemetry = {
    ...createInitialTelemetrySnapshot('demand'),
    isIdle: false,
    fps: 60,
    frameTimeMs: 4.1,
    activeLodTier: 'medium' as const,
  };
  const visibility: VisibilityState = {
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

  return {
    config,
    model,
    l00,
    framework,
    sections,
    explorerSelection,
    deployment,
    structuralRegister,
    zoningAnalysis,
    telemetry,
    visibility,
  };
}

describe('CAD-Style Viewport-First Workspace Refactor', () => {
  it('renders reusable DropdownMenu, AccordionSection, PanelFlyout, ToggleGroup, and Parameter controls', () => {
    const noop = () => {};
    const html = renderToStaticMarkup(
      <div>
        <DropdownMenu label="View" open={true} onToggle={noop} onClose={noop}>
          <DropdownItem label="Fit Section" keyHint="F" onClick={noop} />
        </DropdownMenu>
        <AccordionSection title="Section A" badge="OK" defaultOpen={true}>
          <ToggleGroup
            mode="single"
            options={[
              { id: 'a', label: 'Alpha', keyHint: '1' },
              { id: 'b', label: 'Beta', dotColor: '#0284c7' },
            ]}
            value="a"
            onChange={noop}
          />
          <ParameterInput label="Length" value={1000} unit="ft" onChange={noop} />
          <ParameterSlider
            label="Opacity"
            min={0.1}
            max={1}
            step={0.1}
            value={0.85}
            formattedValue="85%"
            onChange={noop}
          />
        </AccordionSection>
        <PanelFlyout
          open={true}
          side="left"
          title="Tool Flyout"
          ariaLabel="Tool Flyout"
          pinned={false}
          onTogglePin={noop}
          onClose={noop}
        >
          <span>Flyout Body</span>
        </PanelFlyout>
      </div>,
    );

    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('role="menu"');
    expect(html).toContain('rs-section-toggle');
    expect(html).toContain('cad-toggle-group');
    expect(html).toContain('cad-param-input');
    expect(html).toContain('cad-param-slider');
    expect(html).toContain('cad-flyout side-left');
    expect(html).toContain('Pin');
  });

  it('renders compact top CAD toolbar with grouped dropdowns and compact project bar', () => {
    const fx = createWorkspaceFixture();
    const noop = () => {};
    const html = renderToStaticMarkup(
      <ViewportToolbar
        projectBar={<HeaderOverlay model={fx.model} framework={fx.framework} />}
        viewPreset="isometric"
        selectedFloor="ALL"
        framingMode="deep_steel_girder"
        navigationLayoutMode="single_lane_optimized"
        deploymentScope="full_facility"
        showLoadedRacks={true}
        visibility={fx.visibility}
        slabOpacity={0.88}
        showZoneBoundaries={true}
        showZoneNames={true}
        legendOpen={false}
        fullscreenViewport={false}
        explorerOpen={false}
        explorerPinned={false}
        inspectorOpen={false}
        inspectorPinned={true}
        framingOpen={false}
        modulesOpen={false}
        configOpen={false}
        layoutEditorOpen={false}
        onSelectViewPreset={noop}
        onSelectFloor={noop}
        onFitSection={noop}
        onResetView={noop}
        onChangeFramingMode={noop}
        onChangeNavigationLayoutMode={noop}
        onChangeDeploymentScope={noop}
        onToggleLoadedRacks={noop}
        onToggleVisibility={noop}
        onChangeSlabOpacity={noop}
        onToggleZoneBoundaries={noop}
        onToggleZoneNames={noop}
        onToggleLegend={noop}
        onToggleFullscreen={noop}
        onToggleExplorer={noop}
        onToggleFraming={noop}
        onToggleModules={noop}
        onToggleConfig={noop}
        onTogglePerf={noop}
        onToggleEquipMgr={noop}
        onOpenEngineeringTab={noop}
        onToggleInspector={noop}
        onToggleLayoutEditor={noop}
      />,
    );

    expect(html).toContain('cad-topbar');
    expect(html).toContain('cad-project-bar');
    expect(html).toContain('Explorer');
    expect(html).toContain('View');
    expect(html).toContain('Structure');
    expect(html).toContain('Equipment');
    expect(html).toContain('Facility');
    expect(html).toContain('Display');
    expect(html).toContain('Inspector');
    expect(html).toContain('Full');
  });

  it('moves live engineering metrics into thin WorkspaceStatusBar', () => {
    const fx = createWorkspaceFixture();
    const noop = () => {};
    const html = renderToStaticMarkup(
      <WorkspaceStatusBar
        framework={fx.framework}
        explorerSelection={fx.explorerSelection}
        viewPreset="isometric"
        projectionMode="orthographic"
        deployment={fx.deployment}
        zoningAnalysis={fx.zoningAnalysis}
        telemetry={fx.telemetry}
        inspectorOpen={false}
        onOpenPerformanceTab={noop}
        onOpenEngineeringTab={noop}
      />,
    );

    expect(html).toContain('cad-statusbar');
    expect(html).toContain('1,500,000 sq ft');
    expect(html).toContain('50 Bays');
    expect(html).toContain('66 Cols');
    expect(html).toContain('60,000 Nodes');
    expect(html).toContain('11,022 zoned');
    expect(html).toContain('24,045 racks');
    expect(html).toContain('60 FPS');
  });

  it('hosts FloorSectionExplorerPanel inside a pinnable left PanelFlyout with accordions', () => {
    const fx = createWorkspaceFixture();
    const noop = () => {};
    const closedHtml = renderToStaticMarkup(
      <FloorSectionExplorerPanel
        open={false}
        pinned={false}
        onTogglePin={noop}
        structuralModel={fx.model}
        groundField={fx.l00}
        sections={fx.sections}
        selectedFloor="ALL"
        sectionSelection={{ mode: 'entire', selectedSections: [], selectedBayId: null }}
        explorerSelection={fx.explorerSelection}
        clipping={{
          x: { enabled: false, positionFt: 0, flip: false },
          y: { enabled: false, positionFt: 30, flip: false },
          z: { enabled: false, positionFt: 0, flip: false },
        }}
        slabControls={{
          showGroundSlab: true,
          showFirstFloorSlab: true,
          showSecondFloorSlab: true,
          showSteelDecking: true,
          slabOpacity: 0.88,
          activeBarcodeFloor: 'all',
          explodeFactor: 0.85,
          floorSeparationFt: 0,
        }}
        isExplodedDetail={false}
        onSelectFloor={noop}
        onUpdateSectionSelection={noop}
        onUpdateClipping={noop}
        onUpdateSlabControls={noop}
        onFitSection={noop}
        onOpenExplodedDetail={noop}
        onClose={noop}
      />,
    );
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(
      <FloorSectionExplorerPanel
        open={true}
        pinned={false}
        onTogglePin={noop}
        structuralModel={fx.model}
        groundField={fx.l00}
        sections={fx.sections}
        selectedFloor="ALL"
        sectionSelection={{ mode: 'entire', selectedSections: [], selectedBayId: null }}
        explorerSelection={fx.explorerSelection}
        clipping={{
          x: { enabled: false, positionFt: 0, flip: false },
          y: { enabled: false, positionFt: 30, flip: false },
          z: { enabled: false, positionFt: 0, flip: false },
        }}
        slabControls={{
          showGroundSlab: true,
          showFirstFloorSlab: true,
          showSecondFloorSlab: true,
          showSteelDecking: true,
          slabOpacity: 0.88,
          activeBarcodeFloor: 'all',
          explodeFactor: 0.85,
          floorSeparationFt: 0,
        }}
        isExplodedDetail={false}
        onSelectFloor={noop}
        onUpdateSectionSelection={noop}
        onUpdateClipping={noop}
        onUpdateSlabControls={noop}
        onFitSection={noop}
        onOpenExplodedDetail={noop}
        onClose={noop}
      />,
    );
    expect(openHtml).toContain('cad-flyout side-left');
    expect(openHtml).toContain('1. Floor Explorer');
    expect(openHtml).toContain('2. Section Explorer (A–E)');
    expect(openHtml).toContain('3. Exploded Floors');
    expect(openHtml).toContain('4. X / Y / Z Section Cutting');
    expect(openHtml).toContain('5. Inspection Metrics');
  });

  it('memoizes TridentScene and collapses Explorer and Inspector by default to dedicate >= 85% viewport', async () => {
    expect((TridentScene as { $$typeof?: symbol }).$$typeof).toBe(Symbol.for('react.memo'));

    const load = (spec: string): Promise<unknown> => import(/* @vite-ignore */ spec);
    const fsMod = (await load('node:fs')) as {
      readFileSync: (filePath: string, encoding: string) => string;
    };
    const pathMod = (await load('node:path')) as {
      resolve: (...segments: string[]) => string;
    };
    const urlMod = (await load('node:url')) as {
      fileURLToPath: (url: string) => string;
    };
    const here = pathMod.resolve(urlMod.fileURLToPath(import.meta.url), '..');
    const appSrc = fsMod.readFileSync(pathMod.resolve(here, '../../App.tsx'), 'utf8');
    const css = fsMod.readFileSync(pathMod.resolve(here, '../../index.css'), 'utf8');

    expect(appSrc).toContain('const [explorerOpen, setExplorerOpen] = useState(false);');
    expect(appSrc).toContain('const [rightSidebarOpen, setRightSidebarOpen] = useState(false);');
    expect(appSrc).toContain('fullscreenViewport');
    expect(css).toContain('height: 44px;');
    expect(css).toContain('height: 30px;');
  });
});
