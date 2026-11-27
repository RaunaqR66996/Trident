import { useState } from 'react';
import type { FacilityDeploymentData } from '../../equipment/facilityDeploymentTypes';
import { MASTER_FACILITY_PARAM_LIMITS } from '../../facility/masterFacilityModel';
import type {
  MasterFacilityAssumptionsConfig,
  MasterFacilityData,
} from '../../facility/masterFacilityTypes';
import { INBOUND_PARAM_LIMITS } from '../../inbound/inboundOperationsModel';
import type {
  InboundOperationsConfig,
  InboundOperationsData,
} from '../../inbound/inboundOperationsTypes';
import {
  RESERVE_AISLE_LABELS,
  RESERVE_STORAGE_DISCLAIMER,
} from '../../reserve/reserveStorageModel';
import type {
  ReserveAisleType,
  ReserveRackDepthMode,
  ReserveStorageConfig,
  ReserveStorageModel,
} from '../../reserve/reserveStorageTypes';
import {
  OUTBOUND_DISCLAIMER,
  OUTBOUND_PARAM_LIMITS,
} from '../../outbound/outboundOperationsModel';
import type {
  OutboundOperationsConfig,
  OutboundOperationsData,
} from '../../outbound/outboundOperationsTypes';
import {
  VERTICAL_DOWNTIME_META,
  VERTICAL_NON_FINALIZED_DISCLAIMER,
  VERTICAL_PARAM_LIMITS,
  VERTICAL_PRESET_META,
} from '../../vertical/verticalTransportLibrary';
import type {
  VerticalConfigPresetId,
  VerticalDowntimeScenarioId,
  VerticalTransportConfig,
  VerticalTransportModel,
} from '../../vertical/verticalTransportTypes';
import type { StructuralValidationRegister } from '../../model/structuralValidationRegister';
import type { FloorLevelId } from '../../types/viewport';
import type { MasterZoningAnalysis } from '../../zoning/facilityZoningTypes';
import { CollapsibleSection, MetricCard, MetricGrid } from './SidebarPrimitives';
import { ParameterInput } from './WorkspacePrimitives';

interface EngineeringInspectorTabProps {
  deployment: FacilityDeploymentData;
  structuralRegister: StructuralValidationRegister;
  zoningAnalysis?: MasterZoningAnalysis;
  masterFacility?: MasterFacilityData;
  onUpdateMasterAssumptions?: (patch: Partial<MasterFacilityAssumptionsConfig>) => void;
  onResetMasterAssumptions?: () => void;
  inboundOperations?: InboundOperationsData;
  onUpdateInboundConfig?: (patch: Partial<InboundOperationsConfig>) => void;
  onResetInboundConfig?: () => void;
  reserveStorage?: ReserveStorageModel;
  onUpdateReserveConfig?: (patch: Partial<ReserveStorageConfig>) => void;
  onResetReserveConfig?: () => void;
  outboundOperations?: OutboundOperationsData;
  onUpdateOutboundConfig?: (patch: Partial<OutboundOperationsConfig>) => void;
  onResetOutboundConfig?: () => void;
  verticalTransport?: VerticalTransportModel;
  onUpdateVerticalConfig?: (patch: Partial<VerticalTransportConfig>) => void;
  onResetVerticalConfig?: () => void;
  onOpenLayoutEditor?: () => void;
}

const FLOOR_OPTIONS: ReadonlyArray<{ id: FloorLevelId; label: string }> = [
  { id: 'L00', label: 'L00 · MPU' },
  { id: 'L01', label: 'L01 · MCU' },
  { id: 'L02', label: 'L02 · MSU' },
];

export function EngineeringInspectorTab({
  deployment,
  structuralRegister,
  zoningAnalysis,
  masterFacility,
  onUpdateMasterAssumptions,
  onResetMasterAssumptions,
  inboundOperations,
  onUpdateInboundConfig,
  onResetInboundConfig,
  reserveStorage,
  onUpdateReserveConfig,
  onResetReserveConfig,
  outboundOperations,
  onUpdateOutboundConfig,
  onResetOutboundConfig,
  verticalTransport,
  onUpdateVerticalConfig,
  onResetVerticalConfig,
  onOpenLayoutEditor,
}: EngineeringInspectorTabProps) {
  const [activeFloorId, setActiveFloorId] = useState<FloorLevelId>('L00');
  const activeFloor = deployment.floors[activeFloorId];
  const { summary } = deployment;
  const { navEnv } = { navEnv: activeFloor.navigationEnvelope };
  const floorZoning = zoningAnalysis?.floors[activeFloorId];

  return (
    <div className="rs-tab-pane">
      <div className="rs-floor-strip" role="group" aria-label="Engineering Inspection Floor">
        {FLOOR_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={`rs-btn ${activeFloorId === opt.id ? 'is-active' : ''}`}
            onClick={() => setActiveFloorId(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <CollapsibleSection
        title="Master Zoning (Stage 05.0)"
        badge={
          zoningAnalysis
            ? zoningAnalysis.allFloorsValid
              ? '500K Exact'
              : 'Alert'
            : undefined
        }
        defaultOpen={true}
      >
        {floorZoning && zoningAnalysis && (
          <>
            <MetricGrid>
              <MetricCard
                label={`${activeFloorId} Schedule Sum`}
                value={`${floorZoning.totalScheduleAreaSqFt.toLocaleString()} sq ft`}
                description={`Allocated ${floorZoning.allocatedZoneAreaSqFt.toLocaleString()} · Cols ${floorZoning.structuralReservedSqFt.toLocaleString()} · Free ${floorZoning.unallocatedAreaSqFt.toLocaleString()} sq ft`}
                tone={floorZoning.validation.areaExact500k ? 'ok' : 'warn'}
              />
              <MetricCard
                label={`${activeFloorId} Zoned Racks`}
                value={`${floorZoning.recalculatedAvailableRackPositions.toLocaleString()} slots`}
                description={`From ${floorZoning.storageZoneGrossSqFt.toLocaleString()} sq ft ARS (${zoningAnalysis.totalAvailableRackPositions.toLocaleString()} facility)`}
              />
              <MetricCard
                label="Robot Highways"
                value={floorZoning.validation.robotHighwayContinuous ? 'Continuous' : 'Disconnected'}
                description="All automated zones linked"
                tone={floorZoning.validation.robotHighwayContinuous ? 'ok' : 'warn'}
              />
              <MetricCard
                label="Pedestrian / AMR"
                value={floorZoning.validation.pedestrianRobotSeparated ? 'Separated' : 'Overlap'}
                description="Protected walkways & docks"
                tone={floorZoning.validation.pedestrianRobotSeparated ? 'ok' : 'warn'}
              />
            </MetricGrid>
            {onOpenLayoutEditor && (
              <button type="button" className="rs-btn is-active" onClick={onOpenLayoutEditor}>
                Open Facility Layout Editor
              </button>
            )}
          </>
        )}
      </CollapsibleSection>

      {masterFacility && (
        <CollapsibleSection
          title="Master Footprint (Stage 05.2.1)"
          badge={masterFacility.validation.allValid ? '5 Zones · Valid' : 'Check'}
          defaultOpen={false}
        >
          <MetricGrid>
            <MetricCard
              label="Total Footprint"
              value={`${masterFacility.totals.footprintSqFt.toLocaleString()} sq ft`}
              description={`${masterFacility.coordinateSystem.totalLengthFt.toLocaleString()} × ${masterFacility.coordinateSystem.totalWidthFt.toLocaleString()} ft exterior`}
              tone={masterFacility.validation.footprintExact ? 'ok' : 'warn'}
            />
            <MetricCard
              label="Gross Building Area"
              value={`${masterFacility.totals.grossAreaSqFt.toLocaleString()} sq ft`}
              description="Multi-level total (Z01–Z05)"
            />
            <MetricCard
              label="Usable Area"
              value={`${masterFacility.totals.usableAreaSqFt.toLocaleString()} sq ft`}
              description="Net of structural & core allowances"
            />
            <MetricCard
              label="Allocated Area"
              value={`${masterFacility.totals.allocatedAreaSqFt.toLocaleString()} sq ft`}
              description={`Unallocated usable: ${masterFacility.totals.unallocatedUsableSqFt.toLocaleString()} sq ft`}
              tone={masterFacility.validation.areaHierarchyValid ? 'ok' : 'warn'}
            />
          </MetricGrid>

          <div
            className={`val-pill rs-status-banner ${masterFacility.validation.allValid ? 'ok' : 'warn'}`}
          >
            {masterFacility.validation.zeroOverlaps ? '0 Overlaps' : 'Overlap Detected'} ·{' '}
            {masterFacility.validation.allIdsUnique
              ? `${masterFacility.inventory.totalUniqueIdentifiers} Unique IDs`
              : 'Duplicate IDs'}{' '}
            · Z02 Origin Locked
          </div>

          <div className="rs-check-list" role="list" aria-label="Primary Zones Summary">
            {masterFacility.zones.map((z) => (
              <div key={z.uniqueId} className="rs-check-card" role="listitem">
                <div className="rs-check-head">
                  <span className="rs-check-code mono">
                    {z.uniqueId} · {z.name}
                  </span>
                  <span className="rs-check-status ok">CLR {z.clearHeightFt} ft</span>
                </div>
                <div className="rs-check-meta">
                  <span>
                    Span: {z.lengthXFt.toLocaleString()} × {z.widthZFt.toLocaleString()} ft · Roof EL.{' '}
                    +{z.roofTopElevationFt} ft
                  </span>
                  <span>
                    Gross {z.areaMetrics.grossAreaSqFt.toLocaleString()} · Usable{' '}
                    {z.areaMetrics.usableAreaSqFt.toLocaleString()} · Alloc{' '}
                    {z.areaMetrics.allocatedAreaSqFt.toLocaleString()} sq ft
                  </span>
                </div>
              </div>
            ))}
          </div>

          {onUpdateMasterAssumptions && (
            <>
              <div className="rs-input-grid">
                <ParameterInput
                  label="Z01 North Depth"
                  unit="ft"
                  min={MASTER_FACILITY_PARAM_LIMITS.northInboundDepthFt.min}
                  max={MASTER_FACILITY_PARAM_LIMITS.northInboundDepthFt.max}
                  step={MASTER_FACILITY_PARAM_LIMITS.northInboundDepthFt.step}
                  value={masterFacility.assumptions.northInboundDepthFt}
                  onChange={(v) => onUpdateMasterAssumptions({ northInboundDepthFt: v })}
                />
                <ParameterInput
                  label="Z03 South Depth"
                  unit="ft"
                  min={MASTER_FACILITY_PARAM_LIMITS.southOutboundDepthFt.min}
                  max={MASTER_FACILITY_PARAM_LIMITS.southOutboundDepthFt.max}
                  step={MASTER_FACILITY_PARAM_LIMITS.southOutboundDepthFt.step}
                  value={masterFacility.assumptions.southOutboundDepthFt}
                  onChange={(v) => onUpdateMasterAssumptions({ southOutboundDepthFt: v })}
                />
                <ParameterInput
                  label="Z04 West Width"
                  unit="ft"
                  min={MASTER_FACILITY_PARAM_LIMITS.westReserveWidthFt.min}
                  max={MASTER_FACILITY_PARAM_LIMITS.westReserveWidthFt.max}
                  step={MASTER_FACILITY_PARAM_LIMITS.westReserveWidthFt.step}
                  value={masterFacility.assumptions.westReserveWidthFt}
                  onChange={(v) => onUpdateMasterAssumptions({ westReserveWidthFt: v })}
                />
                <ParameterInput
                  label="Z05 East Width"
                  unit="ft"
                  min={MASTER_FACILITY_PARAM_LIMITS.eastAdminWidthFt.min}
                  max={MASTER_FACILITY_PARAM_LIMITS.eastAdminWidthFt.max}
                  step={MASTER_FACILITY_PARAM_LIMITS.eastAdminWidthFt.step}
                  value={masterFacility.assumptions.eastAdminWidthFt}
                  onChange={(v) => onUpdateMasterAssumptions({ eastAdminWidthFt: v })}
                />
                <ParameterInput
                  label="Z01/Z03 Clear H"
                  unit="ft"
                  min={MASTER_FACILITY_PARAM_LIMITS.inboundClearHeightFt.min}
                  max={MASTER_FACILITY_PARAM_LIMITS.inboundClearHeightFt.max}
                  step={MASTER_FACILITY_PARAM_LIMITS.inboundClearHeightFt.step}
                  value={masterFacility.assumptions.inboundClearHeightFt}
                  onChange={(v) =>
                    onUpdateMasterAssumptions({
                      inboundClearHeightFt: v,
                      outboundClearHeightFt: v,
                    })
                  }
                />
                <ParameterInput
                  label="Z04 Reserve Clr"
                  unit="ft"
                  min={MASTER_FACILITY_PARAM_LIMITS.reserveClearHeightFt.min}
                  max={MASTER_FACILITY_PARAM_LIMITS.reserveClearHeightFt.max}
                  step={MASTER_FACILITY_PARAM_LIMITS.reserveClearHeightFt.step}
                  value={masterFacility.assumptions.reserveClearHeightFt}
                  onChange={(v) => onUpdateMasterAssumptions({ reserveClearHeightFt: v })}
                />
              </div>
              {onResetMasterAssumptions && (
                <button
                  type="button"
                  className="rs-btn rs-btn-subtle"
                  onClick={onResetMasterAssumptions}
                >
                  Reset Preliminary Wing Assumptions
                </button>
              )}
              <p className="disclaimer-note" style={{ margin: 0 }}>
                Wing sizes are configurable preliminary architectural assumptions pending civil,
                structural, and fire-code design.
              </p>
            </>
          )}
        </CollapsibleSection>
      )}

      {inboundOperations && (
        <CollapsibleSection
          title="Inbound Operations (Z01 · 05.2.2)"
          badge={`${inboundOperations.summary.dockCount} Docks · ${inboundOperations.validation.allValid ? 'Valid' : 'Check'}`}
          defaultOpen={false}
        >
          <MetricGrid>
            <MetricCard
              label="Receiving Docks"
              value={`${inboundOperations.summary.dockCount} Bays`}
              description={`${inboundOperations.summary.stagingLaneCount} pallet lanes · ${inboundOperations.summary.depalletizerCount} depalletizers`}
            />
            <MetricCard
              label="Pathway A (L00)"
              value={`${inboundOperations.pathways[0].processingRatePerHr} plt/hr`}
              description={`Buffer: ${inboundOperations.pathways[0].bufferCapacity} plt (${inboundOperations.pathways[0].bufferResidencyMinutes}m)`}
              tone="ok"
            />
            <MetricCard
              label="Pathway B (L01)"
              value={`${inboundOperations.pathways[1].processingRatePerHr} cs/hr`}
              description={`Buffer: ${inboundOperations.pathways[1].bufferCapacity} cs (${inboundOperations.pathways[1].bufferResidencyMinutes}m)`}
            />
            <MetricCard
              label="Pathway C (L02)"
              value={`${inboundOperations.pathways[2].processingRatePerHr.toLocaleString()} u/hr`}
              description={`Buffer: ${inboundOperations.pathways[2].bufferCapacity} totes (${inboundOperations.pathways[2].bufferResidencyMinutes}m)`}
            />
          </MetricGrid>

          <div
            className={`val-pill rs-status-banner ${inboundOperations.validation.allValid ? 'ok' : 'warn'}`}
          >
            {inboundOperations.validation.zeroEquipmentOverlaps ? '0 Overlaps' : 'Overlap'} ·{' '}
            {inboundOperations.validation.allPathwaysConnectedToCore
              ? '3/3 Pathways Connected'
              : 'Pathway Gap'}{' '}
            · Lot/Serial/COO/Exp Active
          </div>

          {onUpdateInboundConfig && (
            <>
              <div className="rs-input-grid">
                <ParameterInput
                  label="Dock Doors"
                  min={INBOUND_PARAM_LIMITS.dockDoorCount.min}
                  max={INBOUND_PARAM_LIMITS.dockDoorCount.max}
                  step={INBOUND_PARAM_LIMITS.dockDoorCount.step}
                  value={inboundOperations.config.dockDoorCount}
                  onChange={(v) => onUpdateInboundConfig({ dockDoorCount: v })}
                />
                <ParameterInput
                  label="Pallet Lanes"
                  min={INBOUND_PARAM_LIMITS.palletStagingLaneCount.min}
                  max={INBOUND_PARAM_LIMITS.palletStagingLaneCount.max}
                  step={INBOUND_PARAM_LIMITS.palletStagingLaneCount.step}
                  value={inboundOperations.config.palletStagingLaneCount}
                  onChange={(v) => onUpdateInboundConfig({ palletStagingLaneCount: v })}
                />
                <ParameterInput
                  label="Depalletizers"
                  min={INBOUND_PARAM_LIMITS.depalletizerCount.min}
                  max={INBOUND_PARAM_LIMITS.depalletizerCount.max}
                  step={INBOUND_PARAM_LIMITS.depalletizerCount.step}
                  value={inboundOperations.config.depalletizerCount}
                  onChange={(v) => onUpdateInboundConfig({ depalletizerCount: v })}
                />
                <ParameterInput
                  label="L00 Rate"
                  unit="plt/h"
                  min={INBOUND_PARAM_LIMITS.pathwayAPalletsPerHr.min}
                  max={INBOUND_PARAM_LIMITS.pathwayAPalletsPerHr.max}
                  step={INBOUND_PARAM_LIMITS.pathwayAPalletsPerHr.step}
                  value={inboundOperations.config.pathwayAPalletsPerHr}
                  onChange={(v) => onUpdateInboundConfig({ pathwayAPalletsPerHr: v })}
                />
                <ParameterInput
                  label="L01 Rate"
                  unit="cs/h"
                  min={INBOUND_PARAM_LIMITS.pathwayBCasesPerHr.min}
                  max={INBOUND_PARAM_LIMITS.pathwayBCasesPerHr.max}
                  step={INBOUND_PARAM_LIMITS.pathwayBCasesPerHr.step}
                  value={inboundOperations.config.pathwayBCasesPerHr}
                  onChange={(v) => onUpdateInboundConfig({ pathwayBCasesPerHr: v })}
                />
                <ParameterInput
                  label="L02 Rate"
                  unit="u/h"
                  min={INBOUND_PARAM_LIMITS.pathwayCUnitsPerHr.min}
                  max={INBOUND_PARAM_LIMITS.pathwayCUnitsPerHr.max}
                  step={INBOUND_PARAM_LIMITS.pathwayCUnitsPerHr.step}
                  value={inboundOperations.config.pathwayCUnitsPerHr}
                  onChange={(v) => onUpdateInboundConfig({ pathwayCUnitsPerHr: v })}
                />
                <ParameterInput
                  label="L00 Buffer"
                  unit="plt"
                  min={INBOUND_PARAM_LIMITS.bufferL00CapacityPallets.min}
                  max={INBOUND_PARAM_LIMITS.bufferL00CapacityPallets.max}
                  step={INBOUND_PARAM_LIMITS.bufferL00CapacityPallets.step}
                  value={inboundOperations.config.bufferL00CapacityPallets}
                  onChange={(v) => onUpdateInboundConfig({ bufferL00CapacityPallets: v })}
                />
                <ParameterInput
                  label="L01 Buffer"
                  unit="cs"
                  min={INBOUND_PARAM_LIMITS.bufferL01CapacityCases.min}
                  max={INBOUND_PARAM_LIMITS.bufferL01CapacityCases.max}
                  step={INBOUND_PARAM_LIMITS.bufferL01CapacityCases.step}
                  value={inboundOperations.config.bufferL01CapacityCases}
                  onChange={(v) => onUpdateInboundConfig({ bufferL01CapacityCases: v })}
                />
                <ParameterInput
                  label="L02 Buffer"
                  unit="totes"
                  min={INBOUND_PARAM_LIMITS.bufferL02CapacityTotes.min}
                  max={INBOUND_PARAM_LIMITS.bufferL02CapacityTotes.max}
                  step={INBOUND_PARAM_LIMITS.bufferL02CapacityTotes.step}
                  value={inboundOperations.config.bufferL02CapacityTotes}
                  onChange={(v) => onUpdateInboundConfig({ bufferL02CapacityTotes: v })}
                />
              </div>
              {onResetInboundConfig && (
                <button
                  type="button"
                  className="rs-btn rs-btn-subtle"
                  onClick={onResetInboundConfig}
                >
                  Reset Inbound Parameters
                </button>
              )}
            </>
          )}
        </CollapsibleSection>
      )}

      {reserveStorage && (
        <CollapsibleSection
          title="Reserve Storage (Z04 · 05.2.3)"
          badge={`${reserveStorage.summary.usablePositions.toLocaleString()} usable`}
          defaultOpen={false}
        >
          <p className="disclaimer-note rs-disclaimer-box">
            {RESERVE_STORAGE_DISCLAIMER}
          </p>

          <MetricGrid>
            <MetricCard
              label="Theoretical Positions"
              value={`${reserveStorage.summary.theoreticalPositions.toLocaleString()} pos`}
              description={`${reserveStorage.blocks.length} reserve blocks · ${reserveStorage.summary.theoreticalDensityPer1000SqFt.toFixed(1)}/1k sq ft`}
            />
            <MetricCard
              label="Usable Positions"
              value={`${reserveStorage.summary.usablePositions.toLocaleString()} pos`}
              description={`${reserveStorage.summary.usableDensityPer1000SqFt.toFixed(1)}/1k sq ft · ${reserveStorage.summary.sqFtPerUsablePosition.toFixed(1)} sq ft/pos`}
            />
            <MetricCard
              label="Occupied Inventory"
              value={`${reserveStorage.summary.occupiedPositions.toLocaleString()} pos`}
              description={`${reserveStorage.summary.overallFillPct.toFixed(1)}% usable fill (${reserveStorage.summary.emptyAvailablePositions.toLocaleString()} free)`}
            />
            <MetricCard
              label="Est. Inventory Volume"
              value={`${reserveStorage.summary.estimatedPalletCapacity.toLocaleString()} plt`}
              description={`${reserveStorage.summary.estimatedCaseCapacity.toLocaleString()} cases · ${reserveStorage.summary.estimatedUnitCapacity.toLocaleString()} units`}
            />
          </MetricGrid>

          <div
            className={`val-pill rs-status-banner ${
              reserveStorage.validation.trafficModesSeparated &&
              reserveStorage.validation.uniqueLocationIds
                ? 'ok'
                : 'warn'
            }`}
          >
            {reserveStorage.validation.uniqueLocationIds
              ? '100% Unique Location IDs'
              : 'ID Collision'}{' '}
            ·{' '}
            {reserveStorage.validation.trafficModesSeparated
              ? 'Forklift / AMR / Ped Separated'
              : 'Traffic Overlap'}{' '}
            · {reserveStorage.validation.replenishmentInterfacesCount} Core Links
          </div>

          {onUpdateReserveConfig && (
            <>
              <div className="rs-input-grid">
                <ParameterInput
                  label="Rack Rows"
                  min={1}
                  max={10}
                  step={1}
                  value={reserveStorage.config.rackRows}
                  onChange={(v) => onUpdateReserveConfig({ rackRows: v })}
                />
                <ParameterInput
                  label="Bays / Row"
                  min={2}
                  max={18}
                  step={1}
                  value={reserveStorage.config.baysPerRow}
                  onChange={(v) => onUpdateReserveConfig({ baysPerRow: v })}
                />
                <ParameterInput
                  label="Beam Levels"
                  min={1}
                  max={8}
                  step={1}
                  value={reserveStorage.config.storageLevels}
                  onChange={(v) => onUpdateReserveConfig({ storageLevels: v })}
                />
                <ParameterInput
                  label="Pos / Level"
                  min={1}
                  max={4}
                  step={1}
                  value={reserveStorage.config.positionsPerLevel}
                  onChange={(v) => onUpdateReserveConfig({ positionsPerLevel: v })}
                />
                <ParameterInput
                  label="Beam Step"
                  unit="ft"
                  min={4.5}
                  max={9.0}
                  step={0.5}
                  value={reserveStorage.config.beamElevationStepFt}
                  onChange={(v) => onUpdateReserveConfig({ beamElevationStepFt: v })}
                />
                <ParameterInput
                  label="Rack Fill"
                  unit="%"
                  min={0}
                  max={100}
                  step={5}
                  value={reserveStorage.config.rackFillPct}
                  onChange={(v) => onUpdateReserveConfig({ rackFillPct: v })}
                />
                <ParameterInput
                  label="SKU A Fast"
                  unit="%"
                  min={0}
                  max={100}
                  step={5}
                  value={reserveStorage.config.skuAllocation.A_FAST_PALLET}
                  onChange={(v) =>
                    onUpdateReserveConfig({
                      skuAllocation: {
                        ...reserveStorage.config.skuAllocation,
                        A_FAST_PALLET: v,
                      },
                    })
                  }
                />
                <ParameterInput
                  label="SKU B Case"
                  unit="%"
                  min={0}
                  max={100}
                  step={5}
                  value={reserveStorage.config.skuAllocation.B_MEDIUM_CASE}
                  onChange={(v) =>
                    onUpdateReserveConfig({
                      skuAllocation: {
                        ...reserveStorage.config.skuAllocation,
                        B_MEDIUM_CASE: v,
                      },
                    })
                  }
                />
                <ParameterInput
                  label="SKU C Slow"
                  unit="%"
                  min={0}
                  max={100}
                  step={5}
                  value={reserveStorage.config.skuAllocation.C_SLOW_ARCHIVE}
                  onChange={(v) =>
                    onUpdateReserveConfig({
                      skuAllocation: {
                        ...reserveStorage.config.skuAllocation,
                        C_SLOW_ARCHIVE: v,
                      },
                    })
                  }
                />
                <ParameterInput
                  label="Seasonal %"
                  unit="%"
                  min={0}
                  max={100}
                  step={5}
                  value={reserveStorage.config.skuAllocation.SEASONAL_SURGE}
                  onChange={(v) =>
                    onUpdateReserveConfig({
                      skuAllocation: {
                        ...reserveStorage.config.skuAllocation,
                        SEASONAL_SURGE: v,
                      },
                    })
                  }
                />
                <ParameterInput
                  label="Oversized %"
                  unit="%"
                  min={0}
                  max={100}
                  step={5}
                  value={reserveStorage.config.skuAllocation.OVERSIZED_BULK}
                  onChange={(v) =>
                    onUpdateReserveConfig({
                      skuAllocation: {
                        ...reserveStorage.config.skuAllocation,
                        OVERSIZED_BULK: v,
                      },
                    })
                  }
                />
              </div>

              <div className="rs-inline-controls" style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <label style={{ fontSize: 11, flex: '1 1 130px' }}>
                  <span>Aisle Class</span>
                  <select
                    aria-label="Reserve Aisle Type"
                    value={reserveStorage.config.aisleType}
                    onChange={(e) =>
                      onUpdateReserveConfig({
                        aisleType: e.target.value as ReserveAisleType,
                      })
                    }
                    style={{ width: '100%', marginTop: 2 }}
                  >
                    {(Object.keys(RESERVE_AISLE_LABELS) as ReserveAisleType[]).map((key) => (
                      <option key={key} value={key}>
                        {RESERVE_AISLE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ fontSize: 11, flex: '1 1 100px' }}>
                  <span>Rack Depth</span>
                  <select
                    aria-label="Reserve Rack Depth"
                    value={reserveStorage.config.rackDepth}
                    onChange={(e) =>
                      onUpdateReserveConfig({
                        rackDepth: e.target.value as ReserveRackDepthMode,
                      })
                    }
                    style={{ width: '100%', marginTop: 2 }}
                  >
                    <option value="single">Single-Deep</option>
                    <option value="double">Double-Deep</option>
                  </select>
                </label>
              </div>

              {onResetReserveConfig && (
                <button
                  type="button"
                  className="rs-btn rs-btn-subtle"
                  onClick={onResetReserveConfig}
                  style={{ marginTop: 8 }}
                >
                  Reset Reserve Parameters
                </button>
              )}
            </>
          )}

          <div className="rs-check-list" role="list" aria-label="Z04 Replenishment Links">
            {reserveStorage.replenishmentInterfaces.map((link) => (
              <div key={link.interfaceId} className="rs-check-card" role="listitem">
                <div className="rs-check-head">
                  <span className="rs-check-code mono">{link.interfaceId}</span>
                  <span className="rs-check-status ok">{`-> ${link.targetFloorId}`}</span>
                </div>
                <div className="rs-check-label">{link.name}</div>
                <div className="rs-check-meta">
                  <span>{link.transferMechanism}</span>
                  <span>
                    {link.bufferPositions} buf pos · {link.designPalletsPerHr} plt/hr (est)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {outboundOperations && (
        <CollapsibleSection
          title="Outbound Fulfillment (Z03 · 05.2.4)"
          badge={`${outboundOperations.summary.totalDockDoors} docks`}
          defaultOpen={false}
        >
          <p className="disclaimer-note rs-disclaimer-box">
            {OUTBOUND_DISCLAIMER}
          </p>

          <MetricGrid>
            <MetricCard
              label="Total Outbound Docks"
              value={`${outboundOperations.summary.totalDockDoors} doors`}
              description={`FTL ${outboundOperations.summary.ftlDockCount} · LTL ${outboundOperations.summary.ltlDockCount} · Parcel ${outboundOperations.summary.parcelDockCount}`}
            />
            <MetricCard
              label="Stream A (L00 -> FTL)"
              value={`${outboundOperations.summary.streamABottleneckPalletsPerHr.toLocaleString()} plt/hr`}
              description={`Bottleneck: ${outboundOperations.streams[0]?.bottleneckOperationId ?? 'N/A'} · ~${outboundOperations.streams[0]?.endToEndNominalLeadTimeMin.toFixed(1) ?? '0'} min`}
            />
            <MetricCard
              label="Stream B (L01 -> LTL)"
              value={`${outboundOperations.summary.streamBBottleneckCasesPerHr.toLocaleString()} cs/hr`}
              description={`Bottleneck: ${outboundOperations.streams[1]?.bottleneckOperationId ?? 'N/A'} · ~${outboundOperations.streams[1]?.endToEndNominalLeadTimeMin.toFixed(1) ?? '0'} min`}
            />
            <MetricCard
              label="Stream C (L02 -> Parcel)"
              value={`${outboundOperations.summary.streamCBottleneckParcelsPerHr.toLocaleString()} pcl/hr`}
              description={`Bottleneck: ${outboundOperations.streams[2]?.bottleneckOperationId ?? 'N/A'} · ~${outboundOperations.streams[2]?.endToEndNominalLeadTimeMin.toFixed(1) ?? '0'} min`}
            />
          </MetricGrid>

          <div
            className={`val-pill rs-status-banner ${outboundOperations.validation.allValid ? 'ok' : 'warn'}`}
          >
            {outboundOperations.validation.zeroAssetOverlaps ? '0 Overlaps' : 'Overlap'}{' '}
            · {outboundOperations.exceptionPaths.length}/5 Exception Spurs ·{' '}
            {outboundOperations.validation.allTraceabilityChainsContinuous
              ? 'Traceability Continuous'
              : 'Traceability Break'}
          </div>

          {onUpdateOutboundConfig && (
            <>
              <div className="rs-input-grid">
                <ParameterInput
                  label="FTL Docks"
                  min={OUTBOUND_PARAM_LIMITS.ftlDockCount.min}
                  max={OUTBOUND_PARAM_LIMITS.ftlDockCount.max}
                  step={OUTBOUND_PARAM_LIMITS.ftlDockCount.step}
                  value={outboundOperations.config.ftlDockCount}
                  onChange={(v) => onUpdateOutboundConfig({ ftlDockCount: v })}
                />
                <ParameterInput
                  label="LTL Docks"
                  min={OUTBOUND_PARAM_LIMITS.ltlDockCount.min}
                  max={OUTBOUND_PARAM_LIMITS.ltlDockCount.max}
                  step={OUTBOUND_PARAM_LIMITS.ltlDockCount.step}
                  value={outboundOperations.config.ltlDockCount}
                  onChange={(v) => onUpdateOutboundConfig({ ltlDockCount: v })}
                />
                <ParameterInput
                  label="Parcel Docks"
                  min={OUTBOUND_PARAM_LIMITS.parcelDockCount.min}
                  max={OUTBOUND_PARAM_LIMITS.parcelDockCount.max}
                  step={OUTBOUND_PARAM_LIMITS.parcelDockCount.step}
                  value={outboundOperations.config.parcelDockCount}
                  onChange={(v) => onUpdateOutboundConfig({ parcelDockCount: v })}
                />
                <ParameterInput
                  label="Stream A Rate"
                  unit="plt/h"
                  min={OUTBOUND_PARAM_LIMITS.streamAPalletsPerHr.min}
                  max={OUTBOUND_PARAM_LIMITS.streamAPalletsPerHr.max}
                  step={OUTBOUND_PARAM_LIMITS.streamAPalletsPerHr.step}
                  value={outboundOperations.config.streamAPalletsPerHr}
                  onChange={(v) => onUpdateOutboundConfig({ streamAPalletsPerHr: v })}
                />
                <ParameterInput
                  label="Stream B Rate"
                  unit="cs/h"
                  min={OUTBOUND_PARAM_LIMITS.streamBCasesPerHr.min}
                  max={OUTBOUND_PARAM_LIMITS.streamBCasesPerHr.max}
                  step={OUTBOUND_PARAM_LIMITS.streamBCasesPerHr.step}
                  value={outboundOperations.config.streamBCasesPerHr}
                  onChange={(v) => onUpdateOutboundConfig({ streamBCasesPerHr: v })}
                />
                <ParameterInput
                  label="Stream C Rate"
                  unit="pcl/h"
                  min={OUTBOUND_PARAM_LIMITS.streamCParcelsPerHr.min}
                  max={OUTBOUND_PARAM_LIMITS.streamCParcelsPerHr.max}
                  step={OUTBOUND_PARAM_LIMITS.streamCParcelsPerHr.step}
                  value={outboundOperations.config.streamCParcelsPerHr}
                  onChange={(v) => onUpdateOutboundConfig({ streamCParcelsPerHr: v })}
                />
                <ParameterInput
                  label="FTL Buffer"
                  unit="plt"
                  min={OUTBOUND_PARAM_LIMITS.ftlBufferCapacityPallets.min}
                  max={OUTBOUND_PARAM_LIMITS.ftlBufferCapacityPallets.max}
                  step={OUTBOUND_PARAM_LIMITS.ftlBufferCapacityPallets.step}
                  value={outboundOperations.config.ftlBufferCapacityPallets}
                  onChange={(v) => onUpdateOutboundConfig({ ftlBufferCapacityPallets: v })}
                />
                <ParameterInput
                  label="LTL Buffer"
                  unit="plt"
                  min={OUTBOUND_PARAM_LIMITS.ltlBufferCapacityPallets.min}
                  max={OUTBOUND_PARAM_LIMITS.ltlBufferCapacityPallets.max}
                  step={OUTBOUND_PARAM_LIMITS.ltlBufferCapacityPallets.step}
                  value={outboundOperations.config.ltlBufferCapacityPallets}
                  onChange={(v) => onUpdateOutboundConfig({ ltlBufferCapacityPallets: v })}
                />
                <ParameterInput
                  label="Parcel Buffer"
                  unit="ctn"
                  min={OUTBOUND_PARAM_LIMITS.parcelBufferCapacityCartons.min}
                  max={OUTBOUND_PARAM_LIMITS.parcelBufferCapacityCartons.max}
                  step={OUTBOUND_PARAM_LIMITS.parcelBufferCapacityCartons.step}
                  value={outboundOperations.config.parcelBufferCapacityCartons}
                  onChange={(v) => onUpdateOutboundConfig({ parcelBufferCapacityCartons: v })}
                />
                <ParameterInput
                  label="Exception %"
                  unit="%"
                  min={OUTBOUND_PARAM_LIMITS.exceptionDiversionPct.min}
                  max={OUTBOUND_PARAM_LIMITS.exceptionDiversionPct.max}
                  step={OUTBOUND_PARAM_LIMITS.exceptionDiversionPct.step}
                  value={outboundOperations.config.exceptionDiversionPct}
                  onChange={(v) => onUpdateOutboundConfig({ exceptionDiversionPct: v })}
                />
              </div>
              {onResetOutboundConfig && (
                <button
                  type="button"
                  className="rs-btn rs-btn-subtle"
                  onClick={onResetOutboundConfig}
                  style={{ marginTop: 8 }}
                >
                  Reset Outbound Parameters
                </button>
              )}
            </>
          )}

          <div className="rs-check-list" role="list" aria-label="Z03 Exception Diversions">
            {outboundOperations.exceptionPaths.map((exc) => (
              <div key={exc.type} className="rs-check-card" role="listitem">
                <div className="rs-check-head">
                  <span className="rs-check-code mono">{exc.code} · {exc.label}</span>
                  <span className="rs-check-status warn">
                    {exc.nominalDiversionRatePerHr.toFixed(1)}/hr
                  </span>
                </div>
                <div className="rs-check-label">{exc.triggerRule}</div>
                <div className="rs-check-meta">
                  <span>Target: {exc.targetHospitalAssetId}</span>
                  <span>Rework ~{exc.nominalReworkMinutes} min</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rs-check-list" role="list" aria-label="Z03 Custody Traceability">
            {outboundOperations.traceabilityChains.map((chain) => (
              <div key={chain.streamId} className="rs-check-card" role="listitem">
                <div className="rs-check-head">
                  <span className="rs-check-code mono">{chain.shippingMode} CUSTODY</span>
                  <span className={`rs-check-status ${chain.custodyContinuityVerified ? 'ok' : 'fail'}`}>
                    {chain.checkpoints.length} STAGES VERIFIED
                  </span>
                </div>
                <div className="rs-check-label">{chain.sampleOriginLocationId}</div>
                <div className="rs-check-meta">
                  <span>{chain.finalHandlingUnitType}: {chain.sampleFinalHandlingUnitId}</span>
                  <span>Dock: {chain.dockDoorId}</span>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {verticalTransport && (
        <CollapsibleSection
          title="Vertical Transport (L00–L02 · 05.2.5)"
          badge={`${verticalTransport.summary.activeLiftCount}/${verticalTransport.summary.verticalLiftCount} lifts`}
          defaultOpen={false}
        >
          <p className="disclaimer-note rs-disclaimer-box">
            {VERTICAL_NON_FINALIZED_DISCLAIMER}
          </p>

          <MetricGrid>
            <MetricCard
              label="Vertical Lifts / XFR"
              value={`${verticalTransport.summary.activeLiftCount}/${verticalTransport.summary.verticalLiftCount} active`}
              description={`${verticalTransport.summary.inboundLiftCount} Inbound · ${verticalTransport.summary.outboundLiftCount} Outbound · ${verticalTransport.summary.transferConveyorCount} XFR`}
            />
            <MetricCard
              label="Cross-Floor Alignment"
              value={`${verticalTransport.validation.maxAlignmentDeviationFt.toFixed(2)} ft dev`}
              description={`${verticalTransport.summary.totalFloorOpenings} openings · ${verticalTransport.validation.zeroColumnClashes ? '0 Col Clashes' : 'Clash'}`}
              tone={verticalTransport.validation.crossFloorShaftAlignmentValid ? 'ok' : 'warn'}
            />
            <MetricCard
              label="Worst Queue Rho"
              value={`${(verticalTransport.summary.worstChannelUtilizationRho * 100).toFixed(0)}%`}
              description={`Peak avg queue: ~${verticalTransport.summary.peakQueueUnits.toFixed(1)} units`}
              tone={verticalTransport.summary.worstChannelUtilizationRho >= 0.9 ? 'warn' : 'ok'}
            />
            <MetricCard
              label="7-Type Equipment Mix"
              value={verticalTransport.validation.allSevenEquipmentTypesPresent ? 'Complete' : 'Partial'}
              description="VRC · Pallet · Carton · Tote · CVC · XFR · Service"
            />
          </MetricGrid>

          {onUpdateVerticalConfig && (
            <>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                <label style={{ fontSize: 11, flex: '1 1 135px' }}>
                  <span>Lift Configuration</span>
                  <select
                    aria-label="Vertical Transport Preset"
                    value={verticalTransport.config.activePreset}
                    onChange={(e) =>
                      onUpdateVerticalConfig({
                        activePreset: e.target.value as VerticalConfigPresetId,
                      })
                    }
                    style={{ width: '100%', marginTop: 2 }}
                  >
                    {(Object.keys(VERTICAL_PRESET_META) as VerticalConfigPresetId[]).map((pid) => (
                      <option key={pid} value={pid}>
                        {VERTICAL_PRESET_META[pid].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ fontSize: 11, flex: '1 1 135px' }}>
                  <span>Downtime Scenario</span>
                  <select
                    aria-label="Vertical Downtime Scenario"
                    value={verticalTransport.config.downtimeScenario}
                    onChange={(e) =>
                      onUpdateVerticalConfig({
                        downtimeScenario: e.target.value as VerticalDowntimeScenarioId,
                      })
                    }
                    style={{ width: '100%', marginTop: 2 }}
                  >
                    {(Object.keys(VERTICAL_DOWNTIME_META) as VerticalDowntimeScenarioId[]).map((did) => (
                      <option key={did} value={did}>
                        {VERTICAL_DOWNTIME_META[did].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rs-input-grid">
                <ParameterInput
                  label="Availability"
                  unit="%"
                  min={VERTICAL_PARAM_LIMITS.availabilityOverridePct.min}
                  max={VERTICAL_PARAM_LIMITS.availabilityOverridePct.max}
                  step={VERTICAL_PARAM_LIMITS.availabilityOverridePct.step}
                  value={verticalTransport.config.availabilityOverridePct}
                  onChange={(v) => onUpdateVerticalConfig({ availabilityOverridePct: v })}
                />
                <ParameterInput
                  label="Speed Scale"
                  unit="%"
                  min={VERTICAL_PARAM_LIMITS.speedScalePct.min}
                  max={VERTICAL_PARAM_LIMITS.speedScalePct.max}
                  step={VERTICAL_PARAM_LIMITS.speedScalePct.step}
                  value={verticalTransport.config.speedScalePct}
                  onChange={(v) => onUpdateVerticalConfig({ speedScalePct: v })}
                />
                <ParameterInput
                  label="Buffer Scale"
                  unit="%"
                  min={VERTICAL_PARAM_LIMITS.bufferScalePct.min}
                  max={VERTICAL_PARAM_LIMITS.bufferScalePct.max}
                  step={VERTICAL_PARAM_LIMITS.bufferScalePct.step}
                  value={verticalTransport.config.bufferScalePct}
                  onChange={(v) => onUpdateVerticalConfig({ bufferScalePct: v })}
                />
                <ParameterInput
                  label="Service Clear"
                  unit="ft"
                  min={VERTICAL_PARAM_LIMITS.maintenanceClearanceFt.min}
                  max={VERTICAL_PARAM_LIMITS.maintenanceClearanceFt.max}
                  step={VERTICAL_PARAM_LIMITS.maintenanceClearanceFt.step}
                  value={verticalTransport.config.maintenanceClearanceFt}
                  onChange={(v) => onUpdateVerticalConfig({ maintenanceClearanceFt: v })}
                />
              </div>
              {onResetVerticalConfig && (
                <button
                  type="button"
                  className="rs-btn rs-btn-subtle"
                  onClick={onResetVerticalConfig}
                  style={{ marginTop: 8 }}
                >
                  Reset Vertical Parameters
                </button>
              )}
            </>
          )}

          <div className="rs-check-list" role="list" aria-label="Vertical Queue Channels">
            {verticalTransport.queueChannels.map((ch) => (
              <div key={ch.channelId} className="rs-check-card" role="listitem">
                <div className="rs-check-head">
                  <span className="rs-check-code mono">{ch.label}</span>
                  <span className={`rs-check-status ${ch.status === 'OK' ? 'ok' : ch.status === 'TIGHT' ? 'warn' : 'fail'}`}>
                    {ch.status} ({(ch.utilizationRho * 100).toFixed(0)}%)
                  </span>
                </div>
                <div className="rs-check-meta">
                  <span>Demand: {ch.demandPerHr}/{ch.effectiveCapacityPerHr.toFixed(0)} {ch.unitLabel}</span>
                  <span>Q ~{ch.avgQueueLengthUnits.toFixed(1)} · Wait ~{ch.avgWaitTimeSec.toFixed(0)}s</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rs-check-list" role="list" aria-label="Lift Configuration Comparison">
            {verticalTransport.presetComparisons.map((cmp) => (
              <div key={cmp.presetId} className="rs-check-card" role="listitem">
                <div className="rs-check-head">
                  <span className="rs-check-code mono">{cmp.label}</span>
                  <span className={`rs-check-status ${cmp.downtimeResilienceRating === 'PASS' ? 'ok' : cmp.downtimeResilienceRating === 'DEGRADED' ? 'warn' : 'fail'}`}>
                    {cmp.downtimeResilienceRating}
                  </span>
                </div>
                <div className="rs-check-meta">
                  <span>{cmp.activeLiftsUnderDowntime}/{cmp.totalVerticalLifts} active lifts</span>
                  <span>Max rho {(cmp.worstChannelUtilizationRho * 100).toFixed(0)}% · Headroom {cmp.estimatedHeadroomPct.toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}

      <CollapsibleSection
        title="Compatibility Results"
        badge={`${activeFloor.pilotChecks.filter((c) => c.passed).length}/${activeFloor.pilotChecks.length} PASS`}
        defaultOpen={true}
      >
        <div
          className={`val-pill rs-status-banner ${summary.allPilotChecksPassed ? 'ok' : 'warn'}`}
        >
          {summary.pilotValidationSummary}
        </div>

        <MetricGrid>
          <MetricCard
            label="Straight Travel Margin"
            value={`+${navEnv.straightLine.marginFt.toFixed(2)} ft`}
            description={`${navEnv.straightLine.loadedWidthFt.toFixed(1)} ft load in ${navEnv.straightLine.corridorLaneWidthFt.toFixed(1)} ft lane (${navEnv.straightLine.compatible ? 'PASS' : 'FAIL'})`}
            tone={navEnv.straightLine.compatible ? 'ok' : 'warn'}
          />
          <MetricCard
            label="Loaded Turn Envelope"
            value={`${navEnv.rotational.loadedTurningDiameterFt.toFixed(2)} ft Ø`}
            description={
              navEnv.rotational.bareCorridorRotationAllowed
                ? 'Corridor turn allowed'
                : 'Bare 5.0 ft lane spin prohibited'
            }
          />
          <MetricCard
            label={`${activeFloorId} Turning Zones`}
            value={`${activeFloor.turningZones.length.toLocaleString()} zones`}
            description={`${navEnv.rotational.requiredTurningZoneDiameterFt.toFixed(2)} ft intersect / ${(navEnv.rotational.workstationTurnClearRadiusFt * 2).toFixed(2)} ft ws Ø`}
          />
          <MetricCard
            label="Capacity Tier Status"
            value={`${summary.racksByType.total.toLocaleString()} modeled`}
            description={`${summary.capacityTiers.planningTargetFillRacks.toLocaleString()} planning · Sim/Val: Pending`}
          />
        </MetricGrid>

        <div className="rs-check-list" role="list" aria-label={`${activeFloorId} Compatibility Checks`}>
          {activeFloor.pilotChecks.map((c) => (
            <div key={c.code} className="rs-check-card" role="listitem">
              <div className="rs-check-head">
                <span className="rs-check-code mono">{c.code}</span>
                <span className={`rs-check-status ${c.passed ? 'ok' : 'fail'}`}>
                  {c.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
              <div className="rs-check-label">{c.label}</div>
              <div className="rs-check-meta">
                <span>Actual: {c.actual}</span>
                <span>Required: {c.required}</span>
              </div>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Structural Validation Register"
        badge={`${structuralRegister.items.length} Topics`}
        defaultOpen={false}
      >
        <p className="disclaimer-note rs-disclaimer-box">
          {structuralRegister.certificationDisclaimer}
        </p>

        <div className="rs-check-list" role="list" aria-label="Structural Assumptions Register">
          {structuralRegister.items.map((item) => (
            <div key={item.id} className="rs-check-card" role="listitem">
              <div className="rs-check-head">
                <span className="rs-check-code mono">
                  {item.id} · {item.topic}
                </span>
                <span className="rs-check-status warn">UNVALIDATED</span>
              </div>
              <div className="rs-check-label">{item.affectedScope}</div>
              <div className="rs-check-meta">
                <span>Assumption: {item.modeledAssumption}</span>
                <span>Demand: {item.calculatedDemandSummary}</span>
                <span>Action: {item.requiredEngineeringAction}</span>
              </div>
            </div>
          ))}
        </div>
      </CollapsibleSection>
    </div>
  );
}
