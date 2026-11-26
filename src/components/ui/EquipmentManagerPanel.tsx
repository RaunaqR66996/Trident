import { useState } from 'react';
import { FACILITY_DEPLOYMENT_LIMITS } from '../../equipment/facilityDeploymentEngine';
import type {
  DeploymentScope,
  FacilityDeploymentData,
  FloorDeploymentParams,
} from '../../equipment/facilityDeploymentTypes';
import type { FloorLevelId } from '../../types/viewport';
import { CollapsibleSection, MetricCard, MetricGrid } from './SidebarPrimitives';

interface EquipmentManagerPanelProps {
  deployment: FacilityDeploymentData;
  onChangeScope: (scope: DeploymentScope) => void;
  onToggleLoadedRacks: () => void;
  onUpdateFloorParams: (floorId: FloorLevelId, patch: Partial<FloorDeploymentParams>) => void;
  onResetDeployment: () => void;
  onFocusPilotBay: (floorId: FloorLevelId, moduleId: string) => void;
  onClose?: () => void;
  embedded?: boolean;
}

const FLOOR_LABELS: Record<FloorLevelId, string> = {
  L00: 'L00 · Pallet Fulfillment (MPU + HPR-4000)',
  L01: 'L01 · Case Fulfillment (MCU + RTR-2000)',
  L02: 'L02 · Each Fulfillment (MSU + RTR-2000)',
};

export function EquipmentManagerPanel({
  deployment,
  onChangeScope,
  onToggleLoadedRacks,
  onUpdateFloorParams,
  onResetDeployment,
  onFocusPilotBay,
  onClose,
  embedded = false,
}: EquipmentManagerPanelProps) {
  const [activeTabFloor, setActiveTabFloor] = useState<FloorLevelId>('L00');
  const { config, floors, summary } = deployment;
  const activeFloor = floors[activeTabFloor];
  const floorParams = config.floors[activeTabFloor];

  const totalDeductions =
    summary.totalExcludedByStationsNodes +
    summary.totalExcludedByTurningZonesNodes +
    summary.totalExcludedByShaftHandoverNodes;

  const content = (
    <div className="rs-tab-pane">
      <CollapsibleSection
        title="Deployment Controls"
        badge={config.scope === 'pilot_only' ? `Pilot ${config.pilotModuleId}` : 'Full 3-Level'}
        defaultOpen={true}
      >
        <div className="rs-btn-grid">
          <button
            type="button"
            className={`rs-btn ${config.scope === 'full_facility' ? 'is-active' : ''}`}
            onClick={() => onChangeScope('full_facility')}
          >
            Full Facility (L00–L02)
          </button>
          <button
            type="button"
            className={`rs-btn ${config.scope === 'pilot_only' ? 'is-active' : ''}`}
            onClick={() => onChangeScope('pilot_only')}
          >
            Pilot Module ({config.pilotModuleId})
          </button>
          <button
            type="button"
            className={`rs-btn ${config.showLoadedRacks ? 'is-active' : ''}`}
            onClick={onToggleLoadedRacks}
          >
            {config.showLoadedRacks ? 'Loaded Racks: ON' : 'Empty Racks Only'}
          </button>
          <button
            type="button"
            className="rs-btn"
            onClick={() => onFocusPilotBay(activeTabFloor, config.pilotModuleId)}
          >
            Inspect Pilot ({activeTabFloor})
          </button>
        </div>

        <div className="rs-inline-actions">
          <button type="button" className="rs-btn rs-btn-subtle" onClick={onResetDeployment}>
            Reset All Deployment Parameters
          </button>
        </div>

        <div className="rs-floor-strip" role="group" aria-label="Configure Operational Floor">
          {(['L00', 'L01', 'L02'] as const).map((fid) => (
            <button
              key={fid}
              type="button"
              className={`rs-btn ${activeTabFloor === fid ? 'is-active' : ''}`}
              onClick={() => setActiveTabFloor(fid)}
            >
              {fid} ({floors[fid].rackFamily.toUpperCase()})
            </button>
          ))}
        </div>

        <p className="rs-floor-subtitle">{FLOOR_LABELS[activeTabFloor]}</p>

        <div className="rs-input-grid">
          <label className="param-field">
            <span>Rack Fill (%)</span>
            <input
              type="number"
              min={FACILITY_DEPLOYMENT_LIMITS.rackUtilizationPct.min}
              max={FACILITY_DEPLOYMENT_LIMITS.rackUtilizationPct.max}
              step={FACILITY_DEPLOYMENT_LIMITS.rackUtilizationPct.step}
              value={floorParams.rackUtilizationPct}
              onChange={(e) =>
                onUpdateFloorParams(activeTabFloor, {
                  rackUtilizationPct: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="param-field">
            <span>AMRs ({activeFloor.amrKey === 'heavy_pallet_amr' ? 'HPR' : 'RTR'})</span>
            <input
              type="number"
              min={FACILITY_DEPLOYMENT_LIMITS.robotCount.min}
              max={FACILITY_DEPLOYMENT_LIMITS.robotCount.max}
              step={FACILITY_DEPLOYMENT_LIMITS.robotCount.step}
              value={floorParams.robotCount}
              onChange={(e) =>
                onUpdateFloorParams(activeTabFloor, { robotCount: Number(e.target.value) })
              }
            />
          </label>
          <label className="param-field">
            <span>Induction</span>
            <input
              type="number"
              min={FACILITY_DEPLOYMENT_LIMITS.inductionStationCount.min}
              max={FACILITY_DEPLOYMENT_LIMITS.inductionStationCount.max}
              step={FACILITY_DEPLOYMENT_LIMITS.inductionStationCount.step}
              value={floorParams.inductionStationCount}
              onChange={(e) =>
                onUpdateFloorParams(activeTabFloor, {
                  inductionStationCount: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="param-field">
            <span>Outbound</span>
            <input
              type="number"
              min={FACILITY_DEPLOYMENT_LIMITS.outboundStationCount.min}
              max={FACILITY_DEPLOYMENT_LIMITS.outboundStationCount.max}
              step={FACILITY_DEPLOYMENT_LIMITS.outboundStationCount.step}
              value={floorParams.outboundStationCount}
              onChange={(e) =>
                onUpdateFloorParams(activeTabFloor, {
                  outboundStationCount: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="param-field">
            <span>Chargers</span>
            <input
              type="number"
              min={FACILITY_DEPLOYMENT_LIMITS.chargerCount.min}
              max={FACILITY_DEPLOYMENT_LIMITS.chargerCount.max}
              step={FACILITY_DEPLOYMENT_LIMITS.chargerCount.step}
              value={floorParams.chargerCount}
              onChange={(e) =>
                onUpdateFloorParams(activeTabFloor, { chargerCount: Number(e.target.value) })
              }
            />
          </label>
          <label className="param-field">
            <span>Maint. Bays</span>
            <input
              type="number"
              min={FACILITY_DEPLOYMENT_LIMITS.maintenanceBayCount.min}
              max={FACILITY_DEPLOYMENT_LIMITS.maintenanceBayCount.max}
              step={FACILITY_DEPLOYMENT_LIMITS.maintenanceBayCount.step}
              value={floorParams.maintenanceBayCount}
              onChange={(e) =>
                onUpdateFloorParams(activeTabFloor, {
                  maintenanceBayCount: Number(e.target.value),
                })
              }
            />
          </label>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Equipment Inventory"
        badge={`Build ${summary.computeMs.toFixed(1)} ms`}
        defaultOpen={true}
      >
        <MetricGrid>
          <MetricCard
            label="Total Racks Deployed"
            value={`${summary.racksByType.total.toLocaleString()} racks`}
            description={`MPU ${summary.racksByType.mpu.toLocaleString()} · MCU ${summary.racksByType.mcu.toLocaleString()} · MSU ${summary.racksByType.msu.toLocaleString()}`}
          />
          <MetricCard
            label="Total Robots Deployed"
            value={`${summary.robotsByType.total.toLocaleString()} AMRs`}
            description={`HPR ${summary.robotsByType.heavy_pallet_amr.toLocaleString()} · RTR ${summary.robotsByType.mobile_rack_amr.toLocaleString()}`}
          />
          <MetricCard
            label="Induction & Outbound"
            value={`${summary.totalInductionStations.toLocaleString()} / ${summary.totalOutboundStations.toLocaleString()} stns`}
            description={`L00 (${summary.inductionByFloor.L00}/${summary.outboundByFloor.L00}) · L01 (${summary.inductionByFloor.L01}/${summary.outboundByFloor.L01}) · L02 (${summary.inductionByFloor.L02}/${summary.outboundByFloor.L02})`}
          />
          <MetricCard
            label="Chargers & Maint. Bays"
            value={`${summary.totalChargers.toLocaleString()} / ${summary.totalMaintenanceBays.toLocaleString()} units`}
            description="Off-highway perimeter support zones"
          />
        </MetricGrid>
      </CollapsibleSection>

      <CollapsibleSection
        title="Rack Distribution"
        badge={`${summary.totalAvailableRackPositions.toLocaleString()} avail`}
        defaultOpen={true}
      >
        <MetricGrid>
          <MetricCard
            label="L00 Pallet Racks (MPU)"
            value={`${floors.L00.placedRackCount.toLocaleString()} racks`}
            description={`${floors.L00.availableRackPositions.toLocaleString()} modeled / ${floors.L00.baselineStorageNodes.toLocaleString()} baseline slots`}
          />
          <MetricCard
            label="L01 Case Racks (MCU)"
            value={`${floors.L01.placedRackCount.toLocaleString()} racks`}
            description={`${floors.L01.availableRackPositions.toLocaleString()} modeled / ${floors.L01.baselineStorageNodes.toLocaleString()} baseline slots`}
          />
          <MetricCard
            label="L02 Each Racks (MSU)"
            value={`${floors.L02.placedRackCount.toLocaleString()} racks`}
            description={`${floors.L02.availableRackPositions.toLocaleString()} modeled / ${floors.L02.baselineStorageNodes.toLocaleString()} baseline slots`}
          />
          <MetricCard
            label="Clearance Deductions"
            value={`${totalDeductions.toLocaleString()} slots`}
            description={`Stations ${summary.totalExcludedByStationsNodes.toLocaleString()} · Turning ${summary.totalExcludedByTurningZonesNodes.toLocaleString()} · VRC ${summary.totalExcludedByShaftHandoverNodes.toLocaleString()}`}
          />
        </MetricGrid>
      </CollapsibleSection>

      <CollapsibleSection
        title="Floor Space Utilization"
        badge={`${summary.totalGrossAreaSqFt.toLocaleString()} sq ft`}
        defaultOpen={true}
      >
        <MetricGrid>
          <MetricCard
            label="Gross Facility Area"
            value={`${summary.totalGrossAreaSqFt.toLocaleString()} sq ft`}
            description="3 operational levels × 500,000 sq ft/flr"
          />
          <MetricCard
            label="Net Usable Storage"
            value={`${summary.totalRemainingUsableStorageSqFt.toLocaleString()} sq ft`}
            description={`${summary.totalAvailableRackPositions.toLocaleString()} post-clearance slots (${summary.totalTurningZones.toLocaleString()} turning zones)`}
          />
          <MetricCard
            label="Support Station Area"
            value={`${summary.totalSupportStationsFootprintSqFt.toLocaleString()} sq ft`}
            description="Induction, outbound, charging & maintenance zones"
          />
          <MetricCard
            label="Rack Steel Footprint"
            value={`${summary.totalRackSteelFootprintSqFt.toLocaleString()} sq ft`}
            description={`Subset inside ${activeTabFloor} / 3-level storage cells`}
          />
        </MetricGrid>

        <div className="rs-summary-strip">
          <span>
            {activeTabFloor} Occupied Cells:{' '}
            <strong>{activeFloor.areaBreakdown.occupiedStorageCellSqFt.toLocaleString()} sq ft</strong>
          </span>
          <span>
            {activeTabFloor} Reserve Cells:{' '}
            <strong>{activeFloor.areaBreakdown.reserveStorageCellSqFt.toLocaleString()} sq ft</strong>
          </span>
        </div>
      </CollapsibleSection>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <aside className="bim-panel config-drawer eq-mgr-drawer" aria-label="Equipment Manager">
      <div className="panel-header">
        <div>
          <span className="eyebrow">PHASE 02 · STAGE 04.8.1 EQUIPMENT MANAGER</span>
          <h2 className="drawer-title">Facility Equipment Manager</h2>
        </div>
        {onClose && (
          <button type="button" className="mini-btn" onClick={onClose}>
            Close
          </button>
        )}
      </div>
      {content}
    </aside>
  );
}
