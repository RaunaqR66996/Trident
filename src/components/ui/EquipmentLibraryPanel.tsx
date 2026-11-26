import type {
  AmrAnimationDemo,
  AmrRackCompatibilityReport,
  AmrRobotModel,
  AmrRobotModelKey,
  AmrRobotParams,
  AmrStatusMode,
} from '../../equipment/amrRobotTypes';
import type {
  InductionSequencePhase,
  InductionStationKey,
  InductionStationModel,
  InductionStationParams,
} from '../../equipment/inductionStationTypes';
import type {
  OutboundSequencePhase,
  OutboundStationKey,
  OutboundStationModel,
  OutboundStationParams,
} from '../../equipment/outboundStationTypes';
import type {
  ChargingDemoPhase,
  ChargingDistributionMode,
  ChargingMaintenanceKey,
  ChargingMaintenanceModel,
  ChargingMaintenanceParams,
  ChargingRobotCompat,
} from '../../equipment/chargingMaintenanceTypes';
import type {
  EquipmentDimensions,
  EquipmentLodPreviewMode,
  EquipmentPrototypeDefinition,
  EquipmentTypeId,
  RobotRackCompatibilityReport,
} from '../../equipment/equipmentTypes';
import { STORAGE_RACK_FAMILIES } from '../../equipment/storageRackLibrary';
import type {
  RackGridCompatibilityReport,
  StorageRackFamily,
  StorageRackModel,
  StorageRackParams,
} from '../../equipment/storageRackTypes';

interface EquipmentLibraryPanelProps {
  subMode: 'racks' | 'robots' | 'induction' | 'outbound' | 'charging_maint' | 'other';
  chargingMaintKey: ChargingMaintenanceKey;
  chargingMaintModel: ChargingMaintenanceModel;
  chargingDemoPhase: ChargingDemoPhase;
  chargingDemoPlaying: boolean;
  chargingShowSpareRobots: boolean;
  chargingShowHighwayZone: boolean;
  outboundKey: OutboundStationKey;
  outboundStation: OutboundStationModel;
  outboundSequencePhase: OutboundSequencePhase;
  outboundSequencePlaying: boolean;
  outboundShowSeparationZone: boolean;
  inductionKey: InductionStationKey;
  inductionStation: InductionStationModel;
  inductionSequencePhase: InductionSequencePhase;
  inductionSequencePlaying: boolean;
  inductionShowBufferRacks: boolean;
  inductionShowSeparationZone: boolean;
  amrModelKey: AmrRobotModelKey;
  amrRobot: AmrRobotModel;
  amrPairedRackFamily: StorageRackFamily;
  amrPairedRack: StorageRackModel;
  amrCompatibilityReport: AmrRackCompatibilityReport;
  amrShowPairedRack: boolean;
  amrAnimationDemo: AmrAnimationDemo;
  amrAnimationPlaying: boolean;
  amrManualLiftFraction: number;
  amrStatusMode: AmrStatusMode;
  rackFamily: StorageRackFamily;
  rackModel: StorageRackModel;
  isRackInspectionMode: boolean;
  showLoadedInventory: boolean;
  showDimensions: boolean;
  showBarcodeCellPad: boolean;
  gridValidation: RackGridCompatibilityReport;
  selectedId: EquipmentTypeId;
  equipment: EquipmentPrototypeDefinition;
  lodPreview: EquipmentLodPreviewMode;
  rotationDeg: number;
  showFootprint: boolean;
  showTurningEnvelope: boolean;
  showDockingInterfaces: boolean;
  showCellGrid: boolean;
  pairTestActive: boolean;
  pairRobotId: EquipmentTypeId;
  pairRackId: EquipmentTypeId;
  pairDocked: boolean;
  compatibilityReport: RobotRackCompatibilityReport;
  onSelectChargingMaintKey: (key: ChargingMaintenanceKey) => void;
  onUpdateChargingMaintParams: (
    key: ChargingMaintenanceKey,
    params: Partial<ChargingMaintenanceParams>,
  ) => void;
  onResetChargingMaintParams: (key: ChargingMaintenanceKey) => void;
  onChangeChargingDemoPhase: (phase: ChargingDemoPhase) => void;
  onToggleChargingDemoPlaying: () => void;
  onToggleChargingSpareRobots: () => void;
  onToggleChargingHighwayZone: () => void;
  onSelectOutboundKey: (key: OutboundStationKey) => void;
  onUpdateOutboundParams: (
    key: OutboundStationKey,
    params: Partial<OutboundStationParams>,
  ) => void;
  onResetOutboundParams: (key: OutboundStationKey) => void;
  onChangeOutboundSequencePhase: (phase: OutboundSequencePhase) => void;
  onToggleOutboundSequencePlaying: () => void;
  onToggleOutboundSeparationZone: () => void;
  onSelectInductionKey: (key: InductionStationKey) => void;
  onUpdateInductionParams: (
    key: InductionStationKey,
    params: Partial<InductionStationParams>,
  ) => void;
  onResetInductionParams: (key: InductionStationKey) => void;
  onChangeInductionSequencePhase: (phase: InductionSequencePhase) => void;
  onToggleInductionSequencePlaying: () => void;
  onToggleInductionBufferRacks: () => void;
  onToggleInductionSeparationZone: () => void;
  onSelectAmrModel: (key: AmrRobotModelKey) => void;
  onUpdateAmrParams: (key: AmrRobotModelKey, params: Partial<AmrRobotParams>) => void;
  onResetAmrParams: (key: AmrRobotModelKey) => void;
  onChangeAmrPairedRackFamily: (family: StorageRackFamily) => void;
  onToggleAmrPairedRack: () => void;
  onChangeAmrAnimationDemo: (demo: AmrAnimationDemo) => void;
  onToggleAmrAnimationPlaying: () => void;
  onChangeAmrManualLift: (fraction: number) => void;
  onChangeAmrStatusMode: (mode: AmrStatusMode) => void;
  onSelectRackFamily: (family: StorageRackFamily) => void;
  onUpdateRackParams: (family: StorageRackFamily, params: Partial<StorageRackParams>) => void;
  onResetRackParams: (family: StorageRackFamily) => void;
  onToggleLoadedInventory: (loaded: boolean) => void;
  onToggleDimensions: () => void;
  onToggleBarcodeCellPad: () => void;
  onSelectEquipment: (id: EquipmentTypeId) => void;
  onUpdateDimensions: (id: EquipmentTypeId, dims: Partial<EquipmentDimensions>) => void;
  onResetDimensions: (id: EquipmentTypeId) => void;
  onChangeLodPreview: (mode: EquipmentLodPreviewMode) => void;
  onChangeRotationDeg: (deg: number) => void;
  onToggleFootprint: () => void;
  onToggleTurningEnvelope: () => void;
  onToggleDockingInterfaces: () => void;
  onToggleCellGrid: () => void;
  onTogglePairTest: () => void;
  onChangePairRobot: (id: EquipmentTypeId) => void;
  onChangePairRack: (id: EquipmentTypeId) => void;
  onTogglePairDocked: () => void;
  onCloseToFacility: () => void;
  embedded?: boolean;
}

const OTHER_EQUIPMENT_IDS: readonly { id: EquipmentTypeId; label: string }[] = [
  { id: 'heavy_pallet_robot', label: 'HPR · Heavy Robot' },
  { id: 'rack_transport_robot', label: 'RTR · Rack Robot' },
  { id: 'induction_workstation', label: 'IND · Induction' },
  { id: 'outbound_picking_workstation', label: 'PCK · Picking' },
  { id: 'automatic_charging_station', label: 'CHG · Charger' },
];

const CHARGING_MAINT_OPTIONS: readonly { key: ChargingMaintenanceKey; label: string }[] = [
  { key: 'auto_charging_dock', label: 'Auto Dock' },
  { key: 'multi_charging_zone', label: 'Multi-Zone' },
  { key: 'robot_maintenance_bay', label: 'Maint. Bay' },
  { key: 'robot_recovery_staging', label: 'Recovery' },
  { key: 'offline_robot_parking', label: 'Parking' },
  { key: 'engineering_diagnostic_ws', label: 'Diagnostics' },
];

const CHARGING_DEMO_OPTIONS: readonly { id: ChargingDemoPhase; label: string }[] = [
  { id: 'auto_loop', label: 'Auto Docking Loop' },
  { id: 'static', label: 'Static Docked' },
  { id: 'approach_queue', label: '1. Approach Queue' },
  { id: 'dock_engage', label: '2. Dock & Engage' },
  { id: 'charging_active', label: '3. Active Charge' },
  { id: 'undock_depart', label: '4. Undock Depart' },
];

const OUTBOUND_STATION_OPTIONS: readonly { key: OutboundStationKey; label: string }[] = [
  { key: 'pallet_outbound', label: 'L00 · Pallet Out' },
  { key: 'case_picking', label: 'L01 · Case Pick' },
  { key: 'each_picking', label: 'L02 · Each Pick' },
];

const OUTBOUND_SEQUENCE_OPTIONS: readonly {
  id: OutboundSequencePhase;
  label: string;
}[] = [
  { id: 'auto_loop', label: 'Auto Sequence Loop' },
  { id: 'static', label: 'Static Docked' },
  { id: 'rack_arrival', label: '1. Rack Arrival' },
  { id: 'product_picking', label: '2. Product Picking' },
  { id: 'rack_departure', label: '3. Rack Departure' },
];

const INDUCTION_STATION_OPTIONS: readonly { key: InductionStationKey; label: string }[] = [
  { key: 'pallet_induction', label: 'L00 · Pallet' },
  { key: 'case_induction', label: 'L01 · Case' },
  { key: 'each_induction', label: 'L02 · Each' },
];

const INDUCTION_SEQUENCE_OPTIONS: readonly {
  id: InductionSequencePhase;
  label: string;
}[] = [
  { id: 'auto_loop', label: 'Auto Sequence Loop' },
  { id: 'static', label: 'Static Docked' },
  { id: 'product_arrives', label: '1. Product Arrives' },
  { id: 'rack_presented', label: '2. Rack Presented' },
  { id: 'product_loaded', label: '3. Product Loaded' },
  { id: 'rack_departs', label: '4. Rack Departs' },
];

const AMR_ANIMATION_OPTIONS: readonly { id: AmrAnimationDemo; label: string }[] = [
  { id: 'static', label: 'Static Pose' },
  { id: 'wheel_spin', label: 'Wheel Spin' },
  { id: 'lift_cycle', label: 'Lift Elevation' },
  { id: 'rack_pickup', label: 'Rack Pickup' },
  { id: 'rack_lower', label: 'Rack Lowering' },
  { id: 'robot_rotate', label: 'Robot Rotate' },
];

const AMR_STATUS_OPTIONS: readonly { id: AmrStatusMode; label: string }[] = [
  { id: 'idle', label: 'Idle · Cyan' },
  { id: 'traveling', label: 'Travel · Green' },
  { id: 'lifting', label: 'Lift · Amber' },
  { id: 'charging', label: 'Charge · Blue' },
  { id: 'estop', label: 'E-Stop · Red' },
];

export function EquipmentLibraryPanel({
  subMode,
  embedded = false,
  chargingMaintKey,
  chargingMaintModel,
  chargingDemoPhase,
  chargingDemoPlaying,
  chargingShowSpareRobots,
  chargingShowHighwayZone,
  outboundKey,
  outboundStation,
  outboundSequencePhase,
  outboundSequencePlaying,
  outboundShowSeparationZone,
  inductionKey,
  inductionStation,
  inductionSequencePhase,
  inductionSequencePlaying,
  inductionShowBufferRacks,
  inductionShowSeparationZone,
  amrModelKey,
  amrRobot,
  amrPairedRackFamily,
  amrCompatibilityReport,
  amrShowPairedRack,
  amrAnimationDemo,
  amrAnimationPlaying,
  amrManualLiftFraction,
  amrStatusMode,
  rackFamily,
  rackModel,
  isRackInspectionMode,
  showLoadedInventory,
  showDimensions,
  showBarcodeCellPad,
  gridValidation,
  selectedId,
  equipment,
  lodPreview,
  rotationDeg,
  showFootprint,
  showTurningEnvelope,
  showDockingInterfaces,
  showCellGrid,
  pairTestActive,
  onSelectChargingMaintKey,
  onUpdateChargingMaintParams,
  onResetChargingMaintParams,
  onChangeChargingDemoPhase,
  onToggleChargingDemoPlaying,
  onToggleChargingSpareRobots,
  onToggleChargingHighwayZone,
  onSelectOutboundKey,
  onUpdateOutboundParams,
  onResetOutboundParams,
  onChangeOutboundSequencePhase,
  onToggleOutboundSequencePlaying,
  onToggleOutboundSeparationZone,
  onSelectInductionKey,
  onUpdateInductionParams,
  onResetInductionParams,
  onChangeInductionSequencePhase,
  onToggleInductionSequencePlaying,
  onToggleInductionBufferRacks,
  onToggleInductionSeparationZone,
  onSelectAmrModel,
  onUpdateAmrParams,
  onResetAmrParams,
  onChangeAmrPairedRackFamily,
  onToggleAmrPairedRack,
  onChangeAmrAnimationDemo,
  onToggleAmrAnimationPlaying,
  onChangeAmrManualLift,
  onChangeAmrStatusMode,
  onSelectRackFamily,
  onUpdateRackParams,
  onResetRackParams,
  onToggleLoadedInventory,
  onToggleDimensions,
  onToggleBarcodeCellPad,
  onSelectEquipment,
  onUpdateDimensions,
  onResetDimensions,
  onChangeLodPreview,
  onChangeRotationDeg,
  onToggleFootprint,
  onToggleTurningEnvelope,
  onToggleDockingInterfaces,
  onToggleCellGrid,
  onCloseToFacility,
}: EquipmentLibraryPanelProps) {
  const familyLabels: Record<StorageRackFamily, string> = {
    mpu: 'MPU · Pallet',
    mcu: 'MCU · Case',
    msu: 'MSU · Each',
  };

  const drawerEyebrow =
    subMode === 'charging_maint'
      ? 'PHASE 02 · STAGE 04.5 CHARGING & MAINTENANCE'
      : subMode === 'outbound'
        ? 'PHASE 02 · STAGE 04.4 OUTBOUND STATION ENGINEERING'
        : subMode === 'induction'
          ? 'PHASE 02 · STAGE 04.3 INDUCTION STATION ENGINEERING'
          : subMode === 'robots'
            ? 'PHASE 02 · STAGE 04.2 AUTONOMOUS MOBILE ROBOTS'
            : 'PHASE 02 · STAGE 04.1 STORAGE RACK ENGINEERING';
  const drawerTitle =
    subMode === 'charging_maint'
      ? 'Charging & Maintenance Viewer'
      : subMode === 'outbound'
        ? 'Outbound Station Viewer'
        : subMode === 'induction'
          ? 'Induction Station Viewer'
          : subMode === 'robots'
            ? 'Robot Inspection Viewer'
            : subMode === 'racks'
              ? 'Parametric Rack Library'
              : 'Equipment Prototype';

  const sharedBody = (
    <>
      <div className="val-pill warn" style={{ marginBottom: 8, textAlign: 'left', fontSize: 10 }}>
        {subMode === 'charging_maint'
          ? chargingMaintModel.validationStatus
          : subMode === 'outbound'
            ? outboundStation.validationStatus
            : subMode === 'induction'
              ? inductionStation.validationStatus
              : subMode === 'robots'
                ? amrRobot.validationStatus
                : rackModel.validationStatus}
      </div>

      {/* Stage 04.5 Charging & Maintenance Selector */}
      <div className="config-section">
        <h3 className="section-heading">Charging & Maintenance (Stage 04.5)</h3>
        <div
          className="mode-pill-grid"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        >
          {CHARGING_MAINT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`tool-btn ${
                subMode === 'charging_maint' && chargingMaintKey === opt.key ? 'is-active' : ''
              }`}
              onClick={() => onSelectChargingMaintKey(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <h3 className="section-heading" style={{ marginTop: 8 }}>
          Outbound Stations (Stage 04.4)
        </h3>
        <div
          className="mode-pill-grid"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        >
          {OUTBOUND_STATION_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`tool-btn ${
                subMode === 'outbound' && outboundKey === opt.key ? 'is-active' : ''
              }`}
              onClick={() => onSelectOutboundKey(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <h3 className="section-heading" style={{ marginTop: 8 }}>
          Induction Stations (Stage 04.3)
        </h3>
        <div
          className="mode-pill-grid"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        >
          {INDUCTION_STATION_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`tool-btn ${
                subMode === 'induction' && inductionKey === opt.key ? 'is-active' : ''
              }`}
              onClick={() => onSelectInductionKey(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <h3 className="section-heading" style={{ marginTop: 8 }}>
          Autonomous Mobile Robots (Stage 04.2)
        </h3>
        <div className="mode-pill-grid">
          <button
            type="button"
            className={`tool-btn ${
              subMode === 'robots' && amrModelKey === 'heavy_pallet_amr' ? 'is-active' : ''
            }`}
            onClick={() => onSelectAmrModel('heavy_pallet_amr')}
          >
            Model A · HPR Pallet
          </button>
          <button
            type="button"
            className={`tool-btn ${
              subMode === 'robots' && amrModelKey === 'mobile_rack_amr' ? 'is-active' : ''
            }`}
            onClick={() => onSelectAmrModel('mobile_rack_amr')}
          >
            Model B · RTR Rack
          </button>
        </div>

        <h3 className="section-heading" style={{ marginTop: 8 }}>
          Storage Rack Families (Stage 04.1)
        </h3>
        <div
          className="mode-pill-grid"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        >
          {STORAGE_RACK_FAMILIES.map((fam) => (
            <button
              key={fam}
              type="button"
              className={`tool-btn ${
                subMode === 'racks' && isRackInspectionMode && rackFamily === fam && !pairTestActive
                  ? 'is-active'
                  : ''
              }`}
              onClick={() => onSelectRackFamily(fam)}
            >
              {familyLabels[fam]}
            </button>
          ))}
        </div>

        <details style={{ marginTop: 6 }}>
          <summary className="disclaimer-note" style={{ cursor: 'pointer', fontWeight: 600 }}>
            View Stage 03.1 Equipment Prototypes ({OTHER_EQUIPMENT_IDS.length})
          </summary>
          <div className="mode-pill-grid" style={{ marginTop: 5 }}>
            {OTHER_EQUIPMENT_IDS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`tool-btn ${
                  subMode === 'other' && selectedId === item.id ? 'is-active' : ''
                }`}
                onClick={() => onSelectEquipment(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </details>
      </div>

      {subMode === 'charging_maint' ? (
        <>
          <div className="config-section">
            <div className="module-detail-head">
              <div>
                <h3 className="section-heading" style={{ marginBottom: 2 }}>
                  {chargingMaintModel.name}
                </h3>
                <span className="disclaimer-note mono">
                  {chargingMaintModel.modelCode} · Paired {chargingMaintModel.pairedAmr.modelCode}
                </span>
              </div>
              <button
                type="button"
                className="mini-btn"
                onClick={() => onResetChargingMaintParams(chargingMaintKey)}
              >
                Reset
              </button>
            </div>
            <p className="disclaimer-note" style={{ marginTop: 4 }}>
              {chargingMaintModel.subtitle}
            </p>
          </div>

          {/* Conceptual Docking Demonstration */}
          <div className="config-section">
            <div className="module-detail-head">
              <h3 className="section-heading" style={{ marginBottom: 0 }}>
                Conceptual Docking Demo
              </h3>
              {chargingDemoPhase !== 'static' && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={onToggleChargingDemoPlaying}
                >
                  {chargingDemoPlaying ? 'Pause' : 'Play'}
                </button>
              )}
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              {CHARGING_DEMO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`tool-btn ${
                    chargingDemoPhase === opt.id ? 'is-active' : ''
                  }`}
                  onClick={() => onChangeChargingDemoPhase(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Configurable Charging, Topology & Bay Parameters */}
          <div className="config-section">
            <h3 className="section-heading">Configurable Parameters</h3>
            <label className="param-field">
              <span>Station / Zone ID</span>
              <input
                type="text"
                className="text-input mono"
                value={chargingMaintModel.params.stationId}
                onChange={(e) =>
                  onUpdateChargingMaintParams(chargingMaintKey, {
                    stationId: e.target.value,
                  })
                }
              />
            </label>

            <div className="field-grid" style={{ marginTop: 6 }}>
              <label className="param-field">
                <span>Layout Topology</span>
                <select
                  className="text-input"
                  value={chargingMaintModel.params.distributionMode}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      distributionMode: e.target.value as ChargingDistributionMode,
                    })
                  }
                >
                  <option value="distributed_pods">Distributed Pods</option>
                  <option value="consolidated_bank">Consolidated Bank</option>
                </select>
              </label>
              <label className="param-field">
                <span>Robot Compatibility</span>
                <select
                  className="text-input"
                  value={chargingMaintModel.params.robotCompatibility}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      robotCompatibility: e.target.value as ChargingRobotCompat,
                    })
                  }
                >
                  <option value="dual_fleet">Dual Fleet (HPR + RTR)</option>
                  <option value="heavy_pallet_amr">Model A · HPR Pallet</option>
                  <option value="mobile_rack_amr">Model B · RTR Rack</option>
                </select>
              </label>
            </div>

            <div className="field-grid three-col" style={{ marginTop: 6 }}>
              <label className="param-field">
                <span>Chargers</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.chargerQuantity.min}
                  max={chargingMaintModel.limits.chargerQuantity.max}
                  step={chargingMaintModel.limits.chargerQuantity.step}
                  value={chargingMaintModel.params.chargerQuantity}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      chargerQuantity: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Duration (min)</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.chargingDurationMin.min}
                  max={chargingMaintModel.limits.chargingDurationMin.max}
                  step={chargingMaintModel.limits.chargingDurationMin.step}
                  value={chargingMaintModel.params.chargingDurationMin}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      chargingDurationMin: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Power (kW)</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.chargingPowerKw.min}
                  max={chargingMaintModel.limits.chargingPowerKw.max}
                  step={chargingMaintModel.limits.chargingPowerKw.step}
                  value={chargingMaintModel.params.chargingPowerKw}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      chargingPowerKw: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Queue Slots</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.queueCapacity.min}
                  max={chargingMaintModel.limits.queueCapacity.max}
                  step={chargingMaintModel.limits.queueCapacity.step}
                  value={chargingMaintModel.params.queueCapacity}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      queueCapacity: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Maint. Bays</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.maintenanceBayCapacity.min}
                  max={chargingMaintModel.limits.maintenanceBayCapacity.max}
                  step={chargingMaintModel.limits.maintenanceBayCapacity.step}
                  value={chargingMaintModel.params.maintenanceBayCapacity}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      maintenanceBayCapacity: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Hwy Offset (ft)</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.highwayOffsetFt.min}
                  max={chargingMaintModel.limits.highwayOffsetFt.max}
                  step={chargingMaintModel.limits.highwayOffsetFt.step}
                  value={chargingMaintModel.params.highwayOffsetFt}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      highwayOffsetFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Efficiency (%)</span>
                <input
                  type="number"
                  min={Math.round(chargingMaintModel.limits.chargingEfficiency.min * 100)}
                  max={Math.round(chargingMaintModel.limits.chargingEfficiency.max * 100)}
                  step={1}
                  value={Math.round(
                    (chargingMaintModel.params.chargingEfficiency ??
                      chargingMaintModel.pairedAmr.batteryProfile.params.chargingEfficiency) * 100,
                  )}
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      chargingEfficiency: Number(e.target.value) / 100,
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Min SoC (%)</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.minSocPct.min}
                  max={chargingMaintModel.limits.minSocPct.max}
                  step={chargingMaintModel.limits.minSocPct.step}
                  value={
                    chargingMaintModel.params.minSocPct ??
                    chargingMaintModel.pairedAmr.batteryProfile.params.minSocPct
                  }
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      minSocPct: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Max SoC (%)</span>
                <input
                  type="number"
                  min={chargingMaintModel.limits.maxSocPct.min}
                  max={chargingMaintModel.limits.maxSocPct.max}
                  step={chargingMaintModel.limits.maxSocPct.step}
                  value={
                    chargingMaintModel.params.maxSocPct ??
                    chargingMaintModel.pairedAmr.batteryProfile.params.maxSocPct
                  }
                  onChange={(e) =>
                    onUpdateChargingMaintParams(chargingMaintKey, {
                      maxSocPct: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          </div>

          {/* 3D Viewer & Overlay Controls */}
          <div className="config-section">
            <h3 className="section-heading">3D Inspector, Highway Separation & LOD</h3>
            <div className="field-grid">
              <label className="param-field">
                <span>Turntable ({rotationDeg}°)</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={rotationDeg}
                  onChange={(e) => onChangeRotationDeg(Number(e.target.value))}
                />
              </label>
              <label className="param-field">
                <span>LOD Tier</span>
                <select
                  className="text-input"
                  value={lodPreview}
                  onChange={(e) => onChangeLodPreview(e.target.value as EquipmentLodPreviewMode)}
                >
                  <option value="auto">Auto (Distance)</option>
                  <option value="close">Close ({chargingMaintModel.lodCounts.close} prims)</option>
                  <option value="medium">Medium ({chargingMaintModel.lodCounts.medium} prims)</option>
                  <option value="far">Far ({chargingMaintModel.lodCounts.far} prims)</option>
                </select>
              </label>
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`tool-btn ${chargingShowSpareRobots ? 'is-active' : ''}`}
                onClick={onToggleChargingSpareRobots}
              >
                Spare / Parked AMRs
              </button>
              <button
                type="button"
                className={`tool-btn ${chargingShowHighwayZone ? 'is-active' : ''}`}
                onClick={onToggleChargingHighwayZone}
              >
                Highway Gap Band
              </button>
              <button
                type="button"
                className={`tool-btn ${showTurningEnvelope ? 'is-active' : ''}`}
                onClick={onToggleTurningEnvelope}
              >
                AMR Turn Ø
              </button>
              <button
                type="button"
                className={`tool-btn ${showDimensions ? 'is-active' : ''}`}
                onClick={onToggleDimensions}
              >
                3D Dimensions
              </button>
              <button
                type="button"
                className={`tool-btn ${showCellGrid ? 'is-active' : ''}`}
                onClick={onToggleCellGrid}
              >
                Floor Grid
              </button>
            </div>
          </div>

          {/* Engineering Metrics & Validation Table */}
          <div className="config-section">
            <h3 className="section-heading">Power, Off-Highway Queue & Alignment</h3>
            <div
              className={`val-pill ${chargingMaintModel.validation.passed ? 'ok' : 'fail'}`}
              style={{ marginBottom: 6, textAlign: 'left', fontSize: 10 }}
            >
              {chargingMaintModel.validation.summary}
            </div>
            <p className="disclaimer-note" style={{ marginBottom: 6 }}>
              {chargingMaintModel.validation.ratioStatusDisclaimer}
            </p>

            <div className="metric-grid" style={{ marginBottom: 6 }}>
              <div className="metric-card">
                <span className="metric-label">Connected Power</span>
                <strong>{chargingMaintModel.validation.connectedPowerKw.toFixed(1)} kW</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Input → Accepted / Cycle</span>
                <strong>
                  {chargingMaintModel.validation.theoreticalEnergyInputKwh.toFixed(2)} →{' '}
                  {chargingMaintModel.validation.actualChargeAcceptedKwh.toFixed(2)} kWh (+
                  {chargingMaintModel.validation.estimatedSocGainPct.toFixed(1)}%)
                </strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Highway Buffer</span>
                <strong>+{chargingMaintModel.validation.highwayClearanceFt.toFixed(2)} ft</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Contact Height</span>
                <strong>{chargingMaintModel.validation.contactHeightFt.toFixed(2)} ft</strong>
              </div>
            </div>

            <table className="val-table" style={{ marginBottom: 6 }}>
              <thead>
                <tr>
                  <th>AMR Family</th>
                  <th>Usable Cap</th>
                  <th>Theor → Accepted</th>
                  <th>SoC Gain / Run</th>
                </tr>
              </thead>
              <tbody>
                {chargingMaintModel.validation.activeFamilyBatteryModels.map((bm) => (
                  <tr key={bm.amrKey}>
                    <td className="mono">{bm.amrKey === 'heavy_pallet_amr' ? 'HPR-4000' : 'RTR-2000'}</td>
                    <td>
                      {bm.profile.usableBatteryCapacityKwh.toFixed(2)} kWh ({bm.profile.params.minSocPct}–
                      {bm.profile.params.maxSocPct}%)
                    </td>
                    <td>
                      {bm.theoreticalEnergyInputKwh.toFixed(2)} → {bm.actualChargeAcceptedKwh.toFixed(2)} kWh
                    </td>
                    <td>
                      +{bm.actualSocGainPct.toFixed(1)}% ({bm.runtimeRecoveredHours.toFixed(2)}h)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table className="val-table">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Actual</th>
                  <th>Required</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {chargingMaintModel.validation.checks.map((c) => (
                  <tr key={c.code}>
                    <td title={c.label}>{c.code}</td>
                    <td>{c.actual}</td>
                    <td>{c.required}</td>
                    <td className={c.passed ? 'opt-delta-pos' : 'val-fail-cell'}>
                      {c.passed ? 'PASS' : 'FAIL'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <details style={{ marginTop: 8 }}>
              <summary className="disclaimer-note" style={{ cursor: 'pointer', fontWeight: 600 }}>
                Modeled Components & Off-Highway Barcodes
              </summary>
              <ul className="spec-list" style={{ marginTop: 4 }}>
                {chargingMaintModel.featuredComponents.map((comp) => (
                  <li key={comp}>{comp}</li>
                ))}
              </ul>
              <ul className="spec-list" style={{ marginTop: 6 }}>
                {chargingMaintModel.navPositions.map((nav) => (
                  <li key={nav.id} className="mono">
                    {nav.code} ({nav.role}) @ [{nav.pos[0]}, {nav.pos[2]}]
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </>
      ) : subMode === 'outbound' ? (
        <>
          <div className="config-section">
            <div className="module-detail-head">
              <div>
                <h3 className="section-heading" style={{ marginBottom: 2 }}>
                  {outboundStation.name}
                </h3>
                <span className="disclaimer-note mono">
                  {outboundStation.modelCode} · {outboundStation.pairedAmr.modelCode} +{' '}
                  {outboundStation.pairedRack.modelCode}
                </span>
              </div>
              <button
                type="button"
                className="mini-btn"
                onClick={() => onResetOutboundParams(outboundKey)}
              >
                Reset Station
              </button>
            </div>
            <p className="disclaimer-note" style={{ marginTop: 4 }}>
              {outboundStation.subtitle}
            </p>
          </div>

          {/* 3-Step Outbound Workflow Sequence */}
          <div className="config-section">
            <div className="module-detail-head">
              <h3 className="section-heading" style={{ marginBottom: 0 }}>
                Outbound Pick & Dispatch Sequence
              </h3>
              {outboundSequencePhase !== 'static' && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={onToggleOutboundSequencePlaying}
                >
                  {outboundSequencePlaying ? 'Pause' : 'Play'}
                </button>
              )}
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              {OUTBOUND_SEQUENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`tool-btn ${
                    outboundSequencePhase === opt.id ? 'is-active' : ''
                  }`}
                  onClick={() => onChangeOutboundSequencePhase(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Configurable Outbound Parameters */}
          <div className="config-section">
            <h3 className="section-heading">Configurable Station Parameters</h3>
            <label className="param-field">
              <span>Station Identification Code</span>
              <input
                type="text"
                className="text-input mono"
                value={outboundStation.params.stationId}
                onChange={(e) =>
                  onUpdateOutboundParams(outboundKey, { stationId: e.target.value })
                }
              />
            </label>

            <div className="field-grid three-col" style={{ marginTop: 6 }}>
              <label className="param-field">
                <span>Width (ft)</span>
                <input
                  type="number"
                  min={outboundStation.limits.stationWidthFt.min}
                  max={outboundStation.limits.stationWidthFt.max}
                  step={outboundStation.limits.stationWidthFt.step}
                  value={outboundStation.params.stationWidthFt}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      stationWidthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Depth (ft)</span>
                <input
                  type="number"
                  min={outboundStation.limits.stationDepthFt.min}
                  max={outboundStation.limits.stationDepthFt.max}
                  step={outboundStation.limits.stationDepthFt.step}
                  value={outboundStation.params.stationDepthFt}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      stationDepthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Robot Aisle (ft)</span>
                <input
                  type="number"
                  min={outboundStation.limits.robotAisleWidthFt.min}
                  max={outboundStation.limits.robotAisleWidthFt.max}
                  step={outboundStation.limits.robotAisleWidthFt.step}
                  value={outboundStation.params.robotAisleWidthFt}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      robotAisleWidthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Operator Zone (ft)</span>
                <input
                  type="number"
                  min={outboundStation.limits.operatorZoneDepthFt.min}
                  max={outboundStation.limits.operatorZoneDepthFt.max}
                  step={outboundStation.limits.operatorZoneDepthFt.step}
                  value={outboundStation.params.operatorZoneDepthFt}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      operatorZoneDepthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Barrier Setback</span>
                <input
                  type="number"
                  min={outboundStation.limits.barrierSetbackFt.min}
                  max={outboundStation.limits.barrierSetbackFt.max}
                  step={outboundStation.limits.barrierSetbackFt.step}
                  value={outboundStation.params.barrierSetbackFt}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      barrierSetbackFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Queue Barcodes</span>
                <input
                  type="number"
                  min={outboundStation.limits.queueCapacity.min}
                  max={outboundStation.limits.queueCapacity.max}
                  step={outboundStation.limits.queueCapacity.step}
                  value={outboundStation.params.queueCapacity}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      queueCapacity: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Conveyor (ft)</span>
                <input
                  type="number"
                  min={outboundStation.limits.conveyorLengthFt.min}
                  max={outboundStation.limits.conveyorLengthFt.max}
                  step={outboundStation.limits.conveyorLengthFt.step}
                  value={outboundStation.params.conveyorLengthFt}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      conveyorLengthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Est. Picks / Hr</span>
                <input
                  type="number"
                  min={outboundStation.limits.throughputPerHr.min}
                  max={outboundStation.limits.throughputPerHr.max}
                  step={outboundStation.limits.throughputPerHr.step}
                  value={outboundStation.params.throughputPerHr}
                  onChange={(e) =>
                    onUpdateOutboundParams(outboundKey, {
                      throughputPerHr: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          </div>

          {/* 3D Viewer & Overlay Controls */}
          <div className="config-section">
            <h3 className="section-heading">3D Outbound Viewer & Envelopes</h3>
            <div className="field-grid">
              <label className="param-field">
                <span>Turntable ({rotationDeg}°)</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={rotationDeg}
                  onChange={(e) => onChangeRotationDeg(Number(e.target.value))}
                />
              </label>
              <label className="param-field">
                <span>LOD Tier</span>
                <select
                  className="text-input"
                  value={lodPreview}
                  onChange={(e) => onChangeLodPreview(e.target.value as EquipmentLodPreviewMode)}
                >
                  <option value="auto">Auto (Distance)</option>
                  <option value="close">Close ({outboundStation.lodCounts.close} prims)</option>
                  <option value="medium">Medium ({outboundStation.lodCounts.medium} prims)</option>
                  <option value="far">Far ({outboundStation.lodCounts.far} prims)</option>
                </select>
              </label>
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`tool-btn ${outboundShowSeparationZone ? 'is-active' : ''}`}
                onClick={onToggleOutboundSeparationZone}
              >
                Safety Gap Band
              </button>
              <button
                type="button"
                className={`tool-btn ${showTurningEnvelope ? 'is-active' : ''}`}
                onClick={onToggleTurningEnvelope}
              >
                Loaded Turn Ø
              </button>
              <button
                type="button"
                className={`tool-btn ${showDimensions ? 'is-active' : ''}`}
                onClick={onToggleDimensions}
              >
                3D Dimensions
              </button>
              <button
                type="button"
                className={`tool-btn ${showCellGrid ? 'is-active' : ''}`}
                onClick={onToggleCellGrid}
              >
                Floor Grid
              </button>
            </div>
          </div>

          {/* Engineering Validation Matrix */}
          <div className="config-section">
            <h3 className="section-heading">Single-Lane & Safety Validation</h3>
            <div
              className={`val-pill ${outboundStation.validation.passed ? 'ok' : 'fail'}`}
              style={{ marginBottom: 6, textAlign: 'left', fontSize: 10 }}
            >
              {outboundStation.validation.summary}
            </div>

            <div className="metric-grid" style={{ marginBottom: 6 }}>
              <div className="metric-card">
                <span className="metric-label">Loaded Turn Ø</span>
                <strong>{outboundStation.validation.loadedTurningEnvelopeFt.toFixed(2)} ft</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Aisle Margin</span>
                <strong>+{outboundStation.validation.aisleTurningMarginFt.toFixed(2)} ft</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Nav Barcodes</span>
                <strong>{outboundStation.navPositions.length} (Single-Lane)</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Pres. Window</span>
                <strong>{outboundStation.validation.presentationWindowWidthFt.toFixed(2)} ft</strong>
              </div>
            </div>

            <table className="val-table">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Actual</th>
                  <th>Required</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {outboundStation.validation.checks.map((c) => (
                  <tr key={c.code}>
                    <td title={c.label}>{c.code}</td>
                    <td>{c.actual}</td>
                    <td>{c.required}</td>
                    <td className={c.passed ? 'opt-delta-pos' : 'val-fail-cell'}>
                      {c.passed ? 'PASS' : 'FAIL'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <details style={{ marginTop: 8 }}>
              <summary className="disclaimer-note" style={{ cursor: 'pointer', fontWeight: 600 }}>
                Station Subsystems, Physical Components & Barcodes
              </summary>
              <ul className="spec-list" style={{ marginTop: 4 }}>
                {outboundStation.stationSubsystems.map((sub) => (
                  <li key={sub}>{sub}</li>
                ))}
              </ul>
              <ul className="spec-list" style={{ marginTop: 6 }}>
                {outboundStation.commonComponents.map((comp) => (
                  <li key={comp}>{comp}</li>
                ))}
              </ul>
              <ul className="spec-list" style={{ marginTop: 6 }}>
                {outboundStation.navPositions.map((nav) => (
                  <li key={nav.id} className="mono">
                    {nav.code} ({nav.role}) @ [{nav.pos[0]}, {nav.pos[2]}]
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </>
      ) : subMode === 'induction' ? (
        <>
          <div className="config-section">
            <div className="module-detail-head">
              <div>
                <h3 className="section-heading" style={{ marginBottom: 2 }}>
                  {inductionStation.name}
                </h3>
                <span className="disclaimer-note mono">
                  {inductionStation.modelCode} · {inductionStation.pairedAmr.modelCode} +{' '}
                  {inductionStation.pairedRack.modelCode}
                </span>
              </div>
              <button
                type="button"
                className="mini-btn"
                onClick={() => onResetInductionParams(inductionKey)}
              >
                Reset Station
              </button>
            </div>
            <p className="disclaimer-note" style={{ marginTop: 4 }}>
              {inductionStation.subtitle}
            </p>
          </div>

          {/* 4-Step Conceptual Material Sequence */}
          <div className="config-section">
            <div className="module-detail-head">
              <h3 className="section-heading" style={{ marginBottom: 0 }}>
                Material Flow Sequence
              </h3>
              {inductionSequencePhase !== 'static' && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={onToggleInductionSequencePlaying}
                >
                  {inductionSequencePlaying ? 'Pause' : 'Play'}
                </button>
              )}
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              {INDUCTION_SEQUENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`tool-btn ${
                    inductionSequencePhase === opt.id ? 'is-active' : ''
                  }`}
                  onClick={() => onChangeInductionSequencePhase(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Configurable Station Dimensions, Queue & Equipment Assumptions */}
          <div className="config-section">
            <h3 className="section-heading">Configurable Station Parameters</h3>
            <label className="param-field">
              <span>Station Identification Code</span>
              <input
                type="text"
                className="text-input mono"
                value={inductionStation.params.stationId}
                onChange={(e) =>
                  onUpdateInductionParams(inductionKey, { stationId: e.target.value })
                }
              />
            </label>

            <div className="field-grid three-col" style={{ marginTop: 6 }}>
              <label className="param-field">
                <span>Width (ft)</span>
                <input
                  type="number"
                  min={inductionStation.limits.stationWidthFt.min}
                  max={inductionStation.limits.stationWidthFt.max}
                  step={inductionStation.limits.stationWidthFt.step}
                  value={inductionStation.params.stationWidthFt}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      stationWidthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Depth (ft)</span>
                <input
                  type="number"
                  min={inductionStation.limits.stationDepthFt.min}
                  max={inductionStation.limits.stationDepthFt.max}
                  step={inductionStation.limits.stationDepthFt.step}
                  value={inductionStation.params.stationDepthFt}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      stationDepthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Robot Aisle (ft)</span>
                <input
                  type="number"
                  min={inductionStation.limits.robotAisleWidthFt.min}
                  max={inductionStation.limits.robotAisleWidthFt.max}
                  step={inductionStation.limits.robotAisleWidthFt.step}
                  value={inductionStation.params.robotAisleWidthFt}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      robotAisleWidthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Operator Zone (ft)</span>
                <input
                  type="number"
                  min={inductionStation.limits.operatorZoneDepthFt.min}
                  max={inductionStation.limits.operatorZoneDepthFt.max}
                  step={inductionStation.limits.operatorZoneDepthFt.step}
                  value={inductionStation.params.operatorZoneDepthFt}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      operatorZoneDepthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Barrier Setback</span>
                <input
                  type="number"
                  min={inductionStation.limits.barrierSetbackFt.min}
                  max={inductionStation.limits.barrierSetbackFt.max}
                  step={inductionStation.limits.barrierSetbackFt.step}
                  value={inductionStation.params.barrierSetbackFt}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      barrierSetbackFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Conveyor (ft)</span>
                <input
                  type="number"
                  min={inductionStation.limits.conveyorLengthFt.min}
                  max={inductionStation.limits.conveyorLengthFt.max}
                  step={inductionStation.limits.conveyorLengthFt.step}
                  value={inductionStation.params.conveyorLengthFt}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      conveyorLengthFt: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Queue Barcodes</span>
                <input
                  type="number"
                  min={inductionStation.limits.queueCapacity.min}
                  max={inductionStation.limits.queueCapacity.max}
                  step={inductionStation.limits.queueCapacity.step}
                  value={inductionStation.params.queueCapacity}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      queueCapacity: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Empty Buffers</span>
                <input
                  type="number"
                  min={inductionStation.limits.emptyBufferSlots.min}
                  max={inductionStation.limits.emptyBufferSlots.max}
                  step={inductionStation.limits.emptyBufferSlots.step}
                  value={inductionStation.params.emptyBufferSlots}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      emptyBufferSlots: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Loaded Buffers</span>
                <input
                  type="number"
                  min={inductionStation.limits.loadedBufferSlots.min}
                  max={inductionStation.limits.loadedBufferSlots.max}
                  step={inductionStation.limits.loadedBufferSlots.step}
                  value={inductionStation.params.loadedBufferSlots}
                  onChange={(e) =>
                    onUpdateInductionParams(inductionKey, {
                      loadedBufferSlots: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          </div>

          {/* 3D Viewer & Overlay Controls */}
          <div className="config-section">
            <h3 className="section-heading">3D Station Viewer & Envelopes</h3>
            <div className="field-grid">
              <label className="param-field">
                <span>Turntable ({rotationDeg}°)</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={rotationDeg}
                  onChange={(e) => onChangeRotationDeg(Number(e.target.value))}
                />
              </label>
              <label className="param-field">
                <span>LOD Tier</span>
                <select
                  className="text-input"
                  value={lodPreview}
                  onChange={(e) => onChangeLodPreview(e.target.value as EquipmentLodPreviewMode)}
                >
                  <option value="auto">Auto (Distance)</option>
                  <option value="close">Close ({inductionStation.lodCounts.close} prims)</option>
                  <option value="medium">Medium ({inductionStation.lodCounts.medium} prims)</option>
                  <option value="far">Far ({inductionStation.lodCounts.far} prims)</option>
                </select>
              </label>
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`tool-btn ${inductionShowBufferRacks ? 'is-active' : ''}`}
                onClick={onToggleInductionBufferRacks}
              >
                Buffer Racks
              </button>
              <button
                type="button"
                className={`tool-btn ${inductionShowSeparationZone ? 'is-active' : ''}`}
                onClick={onToggleInductionSeparationZone}
              >
                Safety Gap Band
              </button>
              <button
                type="button"
                className={`tool-btn ${showTurningEnvelope ? 'is-active' : ''}`}
                onClick={onToggleTurningEnvelope}
              >
                Loaded Turn Ø
              </button>
              <button
                type="button"
                className={`tool-btn ${showDimensions ? 'is-active' : ''}`}
                onClick={onToggleDimensions}
              >
                3D Dimensions
              </button>
              <button
                type="button"
                className={`tool-btn ${showCellGrid ? 'is-active' : ''}`}
                onClick={onToggleCellGrid}
              >
                Floor Grid
              </button>
            </div>
          </div>

          {/* Engineering Validation & Safety Separation Matrix */}
          <div className="config-section">
            <h3 className="section-heading">Turning Clearance & Safety Validation</h3>
            <div
              className={`val-pill ${inductionStation.validation.passed ? 'ok' : 'fail'}`}
              style={{ marginBottom: 6, textAlign: 'left', fontSize: 10 }}
            >
              {inductionStation.validation.summary}
            </div>

            <div className="metric-grid" style={{ marginBottom: 6 }}>
              <div className="metric-card">
                <span className="metric-label">Loaded Turn Ø</span>
                <strong>{inductionStation.validation.loadedTurningEnvelopeFt.toFixed(2)} ft</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Aisle Margin</span>
                <strong>+{inductionStation.validation.aisleTurningMarginFt.toFixed(2)} ft</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Nav Positions</span>
                <strong>{inductionStation.navPositions.length} barcodes</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Est. Infeed Rate</span>
                <strong>{inductionStation.params.infeedThroughputPerHr} / hr</strong>
              </div>
            </div>

            <table className="val-table">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Actual</th>
                  <th>Required</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {inductionStation.validation.checks.map((c) => (
                  <tr key={c.code}>
                    <td title={c.label}>{c.code}</td>
                    <td>{c.actual}</td>
                    <td>{c.required}</td>
                    <td className={c.passed ? 'opt-delta-pos' : 'val-fail-cell'}>
                      {c.passed ? 'PASS' : 'FAIL'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <details style={{ marginTop: 8 }}>
              <summary className="disclaimer-note" style={{ cursor: 'pointer', fontWeight: 600 }}>
                13 Physical Components & 6 Navigation Barcodes
              </summary>
              <ul className="spec-list" style={{ marginTop: 4 }}>
                {inductionStation.physicalComponents.map((comp) => (
                  <li key={comp}>{comp}</li>
                ))}
              </ul>
              <ul className="spec-list" style={{ marginTop: 6 }}>
                {inductionStation.navPositions.map((nav) => (
                  <li key={nav.id} className="mono">
                    {nav.code} ({nav.role}) @ [{nav.pos[0]}, {nav.pos[2]}]
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </>
      ) : subMode === 'robots' ? (
        <>
          <div className="config-section">
            <div className="module-detail-head">
              <div>
                <h3 className="section-heading" style={{ marginBottom: 2 }}>
                  {amrRobot.name}
                </h3>
                <span className="disclaimer-note mono">
                  {amrRobot.modelCode} · Levels: {amrRobot.compatibleLevels.join('/')}
                </span>
              </div>
              <button
                type="button"
                className="mini-btn"
                onClick={() => onResetAmrParams(amrModelKey)}
              >
                Reset AMR
              </button>
            </div>
            <p className="disclaimer-note" style={{ marginTop: 4 }}>
              {amrRobot.subtitle}
            </p>
          </div>

          {/* Demonstration Animations & Status Indicator Controls */}
          <div className="config-section">
            <div className="module-detail-head">
              <h3 className="section-heading" style={{ marginBottom: 0 }}>
                Demonstration Animations
              </h3>
              {amrAnimationDemo !== 'static' && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={onToggleAmrAnimationPlaying}
                >
                  {amrAnimationPlaying ? 'Pause' : 'Play'}
                </button>
              )}
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              {AMR_ANIMATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`tool-btn ${amrAnimationDemo === opt.id ? 'is-active' : ''}`}
                  onClick={() => onChangeAmrAnimationDemo(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="field-grid" style={{ marginTop: 8 }}>
              <label className="param-field">
                <span>
                  Manual Lift ({(amrManualLiftFraction * amrRobot.params.liftHeightFt).toFixed(2)} ft)
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={amrManualLiftFraction}
                  onChange={(e) => onChangeAmrManualLift(Number(e.target.value))}
                />
              </label>
              <label className="param-field">
                <span>Status LED Mode</span>
                <select
                  className="text-input"
                  value={amrStatusMode}
                  onChange={(e) => onChangeAmrStatusMode(e.target.value as AmrStatusMode)}
                >
                  {AMR_STATUS_OPTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Configurable Engineering Parameters */}
          <div className="config-section">
            <h3 className="section-heading">Configurable AMR Parameters</h3>
            <label className="param-field">
              <span>Robot Identification ID</span>
              <input
                type="text"
                className="text-input mono"
                value={amrRobot.params.robotId}
                onChange={(e) =>
                  onUpdateAmrParams(amrModelKey, { robotId: e.target.value })
                }
              />
            </label>

            <div className="field-grid three-col" style={{ marginTop: 6 }}>
              <label className="param-field">
                <span>Width (ft)</span>
                <input
                  type="number"
                  min={amrRobot.limits.widthFt.min}
                  max={amrRobot.limits.widthFt.max}
                  step={amrRobot.limits.widthFt.step}
                  value={amrRobot.params.widthFt}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { widthFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Depth (ft)</span>
                <input
                  type="number"
                  min={amrRobot.limits.depthFt.min}
                  max={amrRobot.limits.depthFt.max}
                  step={amrRobot.limits.depthFt.step}
                  value={amrRobot.params.depthFt}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { depthFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Height (ft)</span>
                <input
                  type="number"
                  min={amrRobot.limits.heightFt.min}
                  max={amrRobot.limits.heightFt.max}
                  step={amrRobot.limits.heightFt.step}
                  value={amrRobot.params.heightFt}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { heightFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Empty (lbs)</span>
                <input
                  type="number"
                  min={amrRobot.limits.emptyWeightLbs.min}
                  max={amrRobot.limits.emptyWeightLbs.max}
                  step={amrRobot.limits.emptyWeightLbs.step}
                  value={amrRobot.params.emptyWeightLbs}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { emptyWeightLbs: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Payload (lbs)</span>
                <input
                  type="number"
                  min={amrRobot.limits.assumedPayloadLbs.min}
                  max={amrRobot.limits.assumedPayloadLbs.max}
                  step={amrRobot.limits.assumedPayloadLbs.step}
                  value={amrRobot.params.assumedPayloadLbs}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { assumedPayloadLbs: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Lift Stroke (ft)</span>
                <input
                  type="number"
                  min={amrRobot.limits.liftHeightFt.min}
                  max={amrRobot.limits.liftHeightFt.max}
                  step={amrRobot.limits.liftHeightFt.step}
                  value={amrRobot.params.liftHeightFt}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { liftHeightFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Ground Clr (ft)</span>
                <input
                  type="number"
                  min={amrRobot.limits.groundClearanceFt.min}
                  max={amrRobot.limits.groundClearanceFt.max}
                  step={amrRobot.limits.groundClearanceFt.step}
                  value={amrRobot.params.groundClearanceFt}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { groundClearanceFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Speed (fps)</span>
                <input
                  type="number"
                  min={amrRobot.limits.travelSpeedFps.min}
                  max={amrRobot.limits.travelSpeedFps.max}
                  step={amrRobot.limits.travelSpeedFps.step}
                  value={amrRobot.params.travelSpeedFps}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { travelSpeedFps: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Battery (kWh)</span>
                <input
                  type="number"
                  min={amrRobot.limits.batteryCapacityKwh.min}
                  max={amrRobot.limits.batteryCapacityKwh.max}
                  step={amrRobot.limits.batteryCapacityKwh.step}
                  value={amrRobot.params.batteryCapacityKwh}
                  onChange={(e) =>
                    onUpdateAmrParams(amrModelKey, { batteryCapacityKwh: Number(e.target.value) })
                  }
                />
              </label>
            </div>
          </div>

          {/* Inspection View & LOD Controls */}
          <div className="config-section">
            <h3 className="section-heading">3D Viewer, Envelopes & LOD</h3>
            <div className="field-grid">
              <label className="param-field">
                <span>Turntable ({rotationDeg}°)</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={rotationDeg}
                  onChange={(e) => onChangeRotationDeg(Number(e.target.value))}
                />
              </label>
              <label className="param-field">
                <span>LOD Tier</span>
                <select
                  className="text-input"
                  value={lodPreview}
                  onChange={(e) => onChangeLodPreview(e.target.value as EquipmentLodPreviewMode)}
                >
                  <option value="auto">Auto (Distance)</option>
                  <option value="close">Close ({amrRobot.lodCounts.close} prims)</option>
                  <option value="medium">Medium ({amrRobot.lodCounts.medium} prims)</option>
                  <option value="far">Far ({amrRobot.lodCounts.far} prims)</option>
                </select>
              </label>
            </div>
            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`tool-btn ${amrShowPairedRack ? 'is-active' : ''}`}
                onClick={onToggleAmrPairedRack}
              >
                Paired Rack Overlay
              </button>
              <button
                type="button"
                className={`tool-btn ${showLoadedInventory ? 'is-active' : ''}`}
                onClick={() => onToggleLoadedInventory(!showLoadedInventory)}
              >
                {showLoadedInventory ? 'Rack: Loaded' : 'Rack: Empty'}
              </button>
              <button
                type="button"
                className={`tool-btn ${showFootprint ? 'is-active' : ''}`}
                onClick={onToggleFootprint}
              >
                Footprints
              </button>
              <button
                type="button"
                className={`tool-btn ${showTurningEnvelope ? 'is-active' : ''}`}
                onClick={onToggleTurningEnvelope}
              >
                Turning Circles
              </button>
              <button
                type="button"
                className={`tool-btn ${showDimensions ? 'is-active' : ''}`}
                onClick={onToggleDimensions}
              >
                3D Dimensions
              </button>
              <button
                type="button"
                className={`tool-btn ${showBarcodeCellPad ? 'is-active' : ''}`}
                onClick={onToggleBarcodeCellPad}
              >
                Barcode Reader Pad
              </button>
              <button
                type="button"
                className={`tool-btn ${showCellGrid ? 'is-active' : ''}`}
                onClick={onToggleCellGrid}
              >
                Floor Cell Grid
              </button>
            </div>
          </div>

          {/* Robot-to-Rack Compatibility & Clearance Matrix */}
          <div className="config-section">
            <h3 className="section-heading">Rack Compatibility & Envelopes (MPU / MCU / MSU)</h3>
            <div
              className="mode-pill-grid"
              style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
            >
              {STORAGE_RACK_FAMILIES.map((fam) => (
                <button
                  key={fam}
                  type="button"
                  className={`tool-btn ${amrPairedRackFamily === fam ? 'is-active' : ''}`}
                  onClick={() => onChangeAmrPairedRackFamily(fam)}
                >
                  Test {fam.toUpperCase()}
                </button>
              ))}
            </div>

            <div
              className={`val-pill ${amrCompatibilityReport.compatible ? 'ok' : 'fail'}`}
              style={{ marginTop: 6, marginBottom: 6, textAlign: 'left', fontSize: 10 }}
            >
              {amrCompatibilityReport.summary}
            </div>

            <div className="metric-grid" style={{ marginBottom: 6 }}>
              <div className="metric-card">
                <span className="metric-label">Unloaded Turn Ø</span>
                <strong>{amrCompatibilityReport.unloadedTurningEnvelopeFt.toFixed(2)} ft</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Loaded Turn Ø</span>
                <strong>{amrCompatibilityReport.loadedTurningEnvelopeFt.toFixed(2)} ft</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Gross Weight</span>
                <strong>{amrRobot.grossMaxWeightLbs.toLocaleString()} lbs</strong>
              </div>
              <div className="metric-card">
                <span className="metric-label">Est. Battery Run</span>
                <strong>~{amrRobot.chargeRuntimeHoursEst.toFixed(1)} hrs</strong>
              </div>
            </div>

            <table className="val-table">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Actual</th>
                  <th>Required</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {amrCompatibilityReport.checks.map((c) => (
                  <tr key={c.code}>
                    <td title={c.label}>{c.code}</td>
                    <td>{c.actual}</td>
                    <td>{c.required}</td>
                    <td className={c.passed ? 'opt-delta-pos' : 'val-fail-cell'}>
                      {c.passed ? 'PASS' : 'FAIL'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <details style={{ marginTop: 8 }}>
              <summary className="disclaimer-note" style={{ cursor: 'pointer', fontWeight: 600 }}>
                12 Mechanical AMR Sub-Components
              </summary>
              <ul className="spec-list" style={{ marginTop: 4 }}>
                {amrRobot.mechanicalComponents.map((comp) => (
                  <li key={comp}>{comp}</li>
                ))}
              </ul>
            </details>
          </div>
        </>
      ) : isRackInspectionMode ? (
        <>
          {/* Loaded vs Empty State + Unique Rack ID */}
          <div className="config-section">
            <div className="module-detail-head">
              <div>
                <h3 className="section-heading" style={{ marginBottom: 2 }}>
                  {rackModel.name}
                </h3>
                <span className="disclaimer-note mono">
                  {rackModel.modelCode} · {rackModel.designatedLevel}
                </span>
              </div>
              <button
                type="button"
                className="mini-btn"
                onClick={() => onResetRackParams(rackFamily)}
              >
                Reset Rack
              </button>
            </div>

            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`tool-btn ${showLoadedInventory ? 'is-active' : ''}`}
                onClick={() => onToggleLoadedInventory(true)}
              >
                Loaded ({rackModel.grossLoadedWeightLbs.toLocaleString()} lbs)
              </button>
              <button
                type="button"
                className={`tool-btn ${!showLoadedInventory ? 'is-active' : ''}`}
                onClick={() => onToggleLoadedInventory(false)}
              >
                Empty ({rackModel.params.emptyWeightLbs.toLocaleString()} lbs)
              </button>
            </div>

            <label className="field-label" htmlFor="rack-id-input" style={{ marginTop: 7 }}>
              Unique Rack ID
            </label>
            <input
              id="rack-id-input"
              type="text"
              className="text-input mono"
              value={rackModel.params.rackId}
              onChange={(e) =>
                onUpdateRackParams(rackFamily, { rackId: e.target.value })
              }
            />
          </div>

          {/* Parametric Mechanical Dimensions & Load Controls */}
          <div className="config-section">
            <h3 className="section-heading">Parametric Rack Configuration</h3>
            <div className="field-grid three-col">
              <label className="param-field">
                <span>Width (ft)</span>
                <input
                  type="number"
                  min={rackModel.limits.widthFt.min}
                  max={rackModel.limits.widthFt.max}
                  step={rackModel.limits.widthFt.step}
                  value={rackModel.params.widthFt}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, { widthFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Depth (ft)</span>
                <input
                  type="number"
                  min={rackModel.limits.depthFt.min}
                  max={rackModel.limits.depthFt.max}
                  step={rackModel.limits.depthFt.step}
                  value={rackModel.params.depthFt}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, { depthFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Height (ft)</span>
                <input
                  type="number"
                  min={rackModel.limits.heightFt.min}
                  max={rackModel.limits.heightFt.max}
                  step={rackModel.limits.heightFt.step}
                  value={rackModel.params.heightFt}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, { heightFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Shelves</span>
                <input
                  type="number"
                  min={rackModel.limits.shelfCount.min}
                  max={rackModel.limits.shelfCount.max}
                  step={1}
                  value={rackModel.params.shelfCount}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, { shelfCount: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Comps / Shelf</span>
                <input
                  type="number"
                  min={rackModel.limits.compartmentsPerShelf.min}
                  max={rackModel.limits.compartmentsPerShelf.max}
                  step={1}
                  value={rackModel.params.compartmentsPerShelf}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, {
                      compartmentsPerShelf: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="param-field">
                <span>Ground Clr</span>
                <input
                  type="number"
                  min={rackModel.limits.groundClearanceFt.min}
                  max={rackModel.limits.groundClearanceFt.max}
                  step={rackModel.limits.groundClearanceFt.step}
                  value={rackModel.params.groundClearanceFt}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, { groundClearanceFt: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Empty (lbs)</span>
                <input
                  type="number"
                  min={rackModel.limits.emptyWeightLbs.min}
                  max={rackModel.limits.emptyWeightLbs.max}
                  step={rackModel.limits.emptyWeightLbs.step}
                  value={rackModel.params.emptyWeightLbs}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, { emptyWeightLbs: Number(e.target.value) })
                  }
                />
              </label>
              <label className="param-field">
                <span>Payload (lbs)</span>
                <input
                  type="number"
                  min={rackModel.limits.assumedPayloadLbs.min}
                  max={rackModel.limits.assumedPayloadLbs.max}
                  step={rackModel.limits.assumedPayloadLbs.step}
                  value={rackModel.params.assumedPayloadLbs}
                  onChange={(e) =>
                    onUpdateRackParams(rackFamily, { assumedPayloadLbs: Number(e.target.value) })
                  }
                />
              </label>
            </div>
          </div>

          {/* Inspection Controls, Rotation, LOD & Envelopes */}
          <div className="config-section">
            <h3 className="section-heading">3D Inspection, LOD &amp; Overlays</h3>
            <div className="field-grid">
              <label className="param-field">
                <span>Rotate ({rotationDeg}°)</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={rotationDeg}
                  onChange={(e) => onChangeRotationDeg(Number(e.target.value))}
                />
              </label>
              <label className="param-field">
                <span>LOD Tier</span>
                <select
                  className="text-input"
                  value={lodPreview}
                  onChange={(e) => onChangeLodPreview(e.target.value as EquipmentLodPreviewMode)}
                >
                  <option value="auto">Auto (Distance LOD)</option>
                  <option value="close">
                    Close (
                    {showLoadedInventory
                      ? rackModel.lodCounts.loaded.close
                      : rackModel.lodCounts.empty.close}{' '}
                    prims)
                  </option>
                  <option value="medium">
                    Medium (
                    {showLoadedInventory
                      ? rackModel.lodCounts.loaded.medium
                      : rackModel.lodCounts.empty.medium}{' '}
                    prims)
                  </option>
                  <option value="far">
                    Far (
                    {showLoadedInventory
                      ? rackModel.lodCounts.loaded.far
                      : rackModel.lodCounts.empty.far}{' '}
                    prims)
                  </option>
                </select>
              </label>
            </div>

            <div className="mode-pill-grid" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`tool-btn ${showDimensions ? 'is-active' : ''}`}
                onClick={onToggleDimensions}
              >
                3D Dimensions
              </button>
              <button
                type="button"
                className={`tool-btn ${showBarcodeCellPad ? 'is-active' : ''}`}
                onClick={onToggleBarcodeCellPad}
              >
                Barcode Grid Pad
              </button>
              <button
                type="button"
                className={`tool-btn ${showFootprint ? 'is-active' : ''}`}
                onClick={onToggleFootprint}
              >
                Operating Footprint
              </button>
              <button
                type="button"
                className={`tool-btn ${showTurningEnvelope ? 'is-active' : ''}`}
                onClick={onToggleTurningEnvelope}
              >
                Turning Envelope
              </button>
              <button
                type="button"
                className={`tool-btn ${showDockingInterfaces ? 'is-active' : ''}`}
                onClick={onToggleDockingInterfaces}
              >
                Robot Lift Tunnel
              </button>
            </div>
          </div>

          {/* Preliminary Spec Metrics */}
          <div className="config-section">
            <h3 className="section-heading">Rack Engineering Specs (Preliminary)</h3>
            <dl className="inspector-grid">
              <div className="inspector-row">
                <dt>Total Compartments</dt>
                <dd className="mono">
                  {rackModel.totalCompartments} ({rackModel.params.shelfCount}×
                  {rackModel.params.compartmentsPerShelf})
                </dd>
              </div>
              <div className="inspector-row">
                <dt>Empty / Payload / Gross</dt>
                <dd className="mono">
                  {rackModel.params.emptyWeightLbs} / {rackModel.params.assumedPayloadLbs} /{' '}
                  {rackModel.grossLoadedWeightLbs} lbs
                </dd>
              </div>
              <div className="inspector-row">
                <dt>Operating Footprint</dt>
                <dd className="mono">
                  {rackModel.operatingFootprintFt.widthFt}×{rackModel.operatingFootprintFt.depthFt} ft (
                  {rackModel.operatingFootprintFt.areaSqFt} ft²)
                </dd>
              </div>
              <div className="inspector-row">
                <dt>Turning (Empty / Loaded)</dt>
                <dd className="mono">
                  {rackModel.emptyTurningEnvelopeFt} / {rackModel.loadedTurningEnvelopeFt} ft
                </dd>
              </div>
              <div className="inspector-row">
                <dt>Under-Ride Tunnel</dt>
                <dd className="mono">
                  {rackModel.underRideTunnelFt.clearWidthFt}W ×{' '}
                  {rackModel.underRideTunnelFt.clearDepthFt}D ×{' '}
                  {rackModel.underRideTunnelFt.clearHeightFt}H ft
                </dd>
              </div>
              <div className="inspector-row">
                <dt>Compatible Floors / Nodes</dt>
                <dd className="mono">
                  {rackModel.compatibleLevels.join(', ')} · {rackModel.compatibleNodeTypes.join(', ')}
                </dd>
              </div>
            </dl>
          </div>

          {/* Storage Barcode Grid Validation */}
          <div className="config-section">
            <h3 className="section-heading">Storage Barcode Grid Validation</h3>
            <div
              className={`val-pill ${gridValidation.compatible ? 'ok' : 'warn'}`}
              style={{ textAlign: 'left', marginBottom: 6 }}
            >
              {gridValidation.compatible ? 'GRID COMPATIBLE' : 'GRID CLASH'} ·{' '}
              {gridValidation.summary}
            </div>
            <table className="opt-table mono">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Actual</th>
                  <th>Limit</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {gridValidation.checks.map((c) => (
                  <tr key={c.code}>
                    <td title={c.label}>{c.code}</td>
                    <td>{c.actual}</td>
                    <td>{c.limit}</td>
                    <td className={c.passed ? 'opt-delta-pos' : 'val-fail-cell'}>
                      {c.passed ? 'PASS' : 'FAIL'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* Secondary Stage 03.1 Prototype Inspector */
        <div className="config-section">
          <div className="module-detail-head">
            <div>
              <h3 className="section-heading" style={{ marginBottom: 2 }}>
                {equipment.name}
              </h3>
              <span className="disclaimer-note mono">{equipment.modelId}</span>
            </div>
            <button
              type="button"
              className="mini-btn"
              onClick={() => onResetDimensions(equipment.id)}
            >
              Reset
            </button>
          </div>
          <p className="disclaimer-note" style={{ marginTop: 4, marginBottom: 6 }}>
            {equipment.description}
          </p>
          <div className="field-grid three-col">
            <label className="param-field">
              <span>Width (ft)</span>
              <input
                type="number"
                min={equipment.dimensionLimits.widthFt.min}
                max={equipment.dimensionLimits.widthFt.max}
                step={equipment.dimensionLimits.widthFt.step}
                value={equipment.dimensions.widthFt}
                onChange={(e) =>
                  onUpdateDimensions(equipment.id, { widthFt: Number(e.target.value) })
                }
              />
            </label>
            <label className="param-field">
              <span>Depth (ft)</span>
              <input
                type="number"
                min={equipment.dimensionLimits.depthFt.min}
                max={equipment.dimensionLimits.depthFt.max}
                step={equipment.dimensionLimits.depthFt.step}
                value={equipment.dimensions.depthFt}
                onChange={(e) =>
                  onUpdateDimensions(equipment.id, { depthFt: Number(e.target.value) })
                }
              />
            </label>
            <label className="param-field">
              <span>Height (ft)</span>
              <input
                type="number"
                min={equipment.dimensionLimits.heightFt.min}
                max={equipment.dimensionLimits.heightFt.max}
                step={equipment.dimensionLimits.heightFt.step}
                value={equipment.dimensions.heightFt}
                onChange={(e) =>
                  onUpdateDimensions(equipment.id, { heightFt: Number(e.target.value) })
                }
              />
            </label>
          </div>
          <div className="field-grid" style={{ marginTop: 8 }}>
            <label className="param-field">
              <span>Rotate ({rotationDeg}°)</span>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={rotationDeg}
                onChange={(e) => onChangeRotationDeg(Number(e.target.value))}
              />
            </label>
            <label className="param-field">
              <span>LOD Tier</span>
              <select
                className="text-input"
                value={lodPreview}
                onChange={(e) => onChangeLodPreview(e.target.value as EquipmentLodPreviewMode)}
              >
                <option value="auto">Auto</option>
                <option value="close">Close</option>
                <option value="medium">Medium</option>
                <option value="far">Far</option>
              </select>
            </label>
          </div>
          <div className="mode-pill-grid" style={{ marginTop: 6 }}>
            <button
              type="button"
              className={`tool-btn ${showFootprint ? 'is-active' : ''}`}
              onClick={onToggleFootprint}
            >
              Footprint
            </button>
            <button
              type="button"
              className={`tool-btn ${showTurningEnvelope ? 'is-active' : ''}`}
              onClick={onToggleTurningEnvelope}
            >
              Turning
            </button>
            <button
              type="button"
              className={`tool-btn ${showDockingInterfaces ? 'is-active' : ''}`}
              onClick={onToggleDockingInterfaces}
            >
              Docking
            </button>
            <button
              type="button"
              className={`tool-btn ${showCellGrid ? 'is-active' : ''}`}
              onClick={onToggleCellGrid}
            >
              5 ft Cell Grid
            </button>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <div className="rs-tab-pane" aria-label="Equipment & Station Inspection Library">
        <button
          type="button"
          className="mini-btn"
          style={{ alignSelf: 'flex-start', marginBottom: 4 }}
          onClick={onCloseToFacility}
        >
          Return to Facility View
        </button>
        {sharedBody}
      </div>
    );
  }

  return (
    <aside className="bim-panel config-drawer eq-drawer" aria-label="Equipment & Station Inspection Library">
      <div className="panel-header">
        <div>
          <span className="eyebrow">{drawerEyebrow}</span>
          <h2 className="drawer-title">{drawerTitle}</h2>
        </div>
        <button type="button" className="mini-btn" onClick={onCloseToFacility}>
          Facility View
        </button>
      </div>
      {sharedBody}
    </aside>
  );
}
