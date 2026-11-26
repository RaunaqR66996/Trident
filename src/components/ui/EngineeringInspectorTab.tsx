import { useState } from 'react';
import type { FacilityDeploymentData } from '../../equipment/facilityDeploymentTypes';
import type { StructuralValidationRegister } from '../../model/structuralValidationRegister';
import type { FloorLevelId } from '../../types/viewport';
import type { MasterZoningAnalysis } from '../../zoning/facilityZoningTypes';
import { CollapsibleSection, MetricCard, MetricGrid } from './SidebarPrimitives';

interface EngineeringInspectorTabProps {
  deployment: FacilityDeploymentData;
  structuralRegister: StructuralValidationRegister;
  zoningAnalysis?: MasterZoningAnalysis;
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
