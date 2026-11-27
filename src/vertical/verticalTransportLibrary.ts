import type {
  VerticalConfigPresetId,
  VerticalDowntimeScenarioId,
  VerticalEquipmentCatalogEntry,
  VerticalEquipmentType,
  VerticalTransportConfig,
} from './verticalTransportTypes';

export const VERTICAL_PARAM_LIMITS = {
  availabilityOverridePct: { min: 85.0, max: 99.5, step: 0.5 },
  speedScalePct: { min: 75, max: 125, step: 5 },
  bufferScalePct: { min: 50, max: 200, step: 10 },
  maintenanceClearanceFt: { min: 3.0, max: 8.0, step: 0.5 },
} as const;

export const DEFAULT_VERTICAL_TRANSPORT_CONFIG: VerticalTransportConfig = {
  activePreset: 'baseline_balanced',
  downtimeScenario: 'none',
  availabilityOverridePct: 97.0,
  speedScalePct: 100,
  bufferScalePct: 100,
  maintenanceClearanceFt: 4.5,
};

export const VERTICAL_NON_FINALIZED_DISCLAIMER =
  'PRELIMINARY VERTICAL CAPACITY ONLY — Lift counts and queue curves remain unfinalized until the end-to-end fulfillment throughput model establishes peak wave vertical transfer demand.';

export const VERTICAL_PRESET_META: Record<
  VerticalConfigPresetId,
  { label: string; shortLabel: string; description: string }
> = {
  baseline_balanced: {
    label: 'Baseline Balanced (8 Vertical Lifts)',
    shortLabel: 'Baseline Balanced',
    description:
      'Independent North Inbound & South Outbound banks covering VRC, Pallet, Carton, Tote, CVC & Service lifts.',
  },
  high_throughput_cvc: {
    label: 'High-Throughput CVC (10 Vertical Lifts)',
    shortLabel: 'High-Throughput CVC',
    description:
      'Dual continuous vertical conveyors on L01/L02 case and tote lanes to compress cycle queues.',
  },
  redundant_n_plus_1: {
    label: 'N+1 Redundant Failover (12 Vertical Lifts)',
    shortLabel: 'N+1 Redundant',
    description:
      'Adds hot-standby inbound & outbound vertical redundancy to absorb single-unit maintenance downtime.',
  },
};

export const VERTICAL_DOWNTIME_META: Record<
  VerticalDowntimeScenarioId,
  { label: string; description: string }
> = {
  none: {
    label: 'Nominal (All Lifts Online)',
    description: '100% of installed vertical lifts active at configured availability.',
  },
  single_inbound_lift_out: {
    label: '1 Inbound Lift Offline',
    description: 'Simulates unplanned fault on primary Inbound L01 carton lift.',
  },
  single_outbound_lift_out: {
    label: '1 Outbound Lift Offline',
    description: 'Simulates fault on primary Outbound L02/L01 tote/case decline lift.',
  },
  pallet_vrc_maintenance: {
    label: 'Pallet VRC Maintenance',
    description: 'Scheduled PM outage on heavy Z04/L01 pallet VRC transfer unit.',
  },
  dual_peak_degraded: {
    label: 'Dual Peak Fault (In + Out)',
    description: 'Simultaneous outage of 1 inbound lift and 1 outbound lift during wave peak.',
  },
};

export const VERTICAL_EQUIPMENT_CATALOG: Readonly<
  Record<VerticalEquipmentType, VerticalEquipmentCatalogEntry>
> = {
  vrc: {
    type: 'vrc',
    label: 'Vertical Reciprocating Conveyor (VRC)',
    shortCode: 'VRC',
    supportedHandlingUnit: 'Full GMA Pallet (48"×40")',
    defaultPayloadLb: 3500,
    defaultSpeedFpm: 90,
    defaultLoadUnloadSec: 12,
    isContinuous: false,
    continuousPitchSec: null,
    unitsPerCycle: 1,
    defaultBufferCapacity: 8,
    bufferUnit: 'pallets',
    defaultAvailabilityPct: 97.5,
    shaftFootprintFt: [8.0, 9.0],
    defaultMaintenanceClearanceFt: 5.0,
    loadingInterface: 'Twin-Strand Chain Accumulating Infeed Conveyor',
    unloadingInterface: 'Powered Roller Gravity-Free Discharge Deck',
    rateUnit: 'plt/hr',
    colorHex: '#2563eb',
  },
  pallet_lift: {
    type: 'pallet_lift',
    label: 'High-Speed Hydraulic/Traction Pallet Lift',
    shortCode: 'PLT-LIFT',
    supportedHandlingUnit: 'Unitized Pallet / Slave Pallet',
    defaultPayloadLb: 4000,
    defaultSpeedFpm: 110,
    defaultLoadUnloadSec: 10,
    isContinuous: false,
    continuousPitchSec: null,
    unitsPerCycle: 1,
    defaultBufferCapacity: 10,
    bufferUnit: 'pallets',
    defaultAvailabilityPct: 98.0,
    shaftFootprintFt: [8.5, 9.5],
    defaultMaintenanceClearanceFt: 5.0,
    loadingInterface: 'AMR P&D Floor Shuttle Transfer Table',
    unloadingInterface: 'AMR P&D Cantilever Transfer Gate',
    rateUnit: 'plt/hr',
    colorHex: '#4f46e5',
  },
  carton_lift: {
    type: 'carton_lift',
    label: 'Reciprocating Case & Carton Lift',
    shortCode: 'CTN-LIFT',
    supportedHandlingUnit: 'Corrugated Shipper Case (24"×18")',
    defaultPayloadLb: 180,
    defaultSpeedFpm: 240,
    defaultLoadUnloadSec: 2.2,
    isContinuous: false,
    continuousPitchSec: null,
    unitsPerCycle: 4,
    defaultBufferCapacity: 45,
    bufferUnit: 'cases',
    defaultAvailabilityPct: 97.0,
    shaftFootprintFt: [5.5, 6.5],
    defaultMaintenanceClearanceFt: 4.0,
    loadingInterface: 'Zero-Pressure Zone-Control Belt Infeed',
    unloadingInterface: 'High-Friction Metering Discharge Belt',
    rateUnit: 'cs/hr',
    colorHex: '#0284c7',
  },
  tote_lift: {
    type: 'tote_lift',
    label: 'Dual-Carrier Goods-to-Person Tote Lift',
    shortCode: 'TOTE-LIFT',
    supportedHandlingUnit: 'Standard KLT / Euro Tote (24"×16")',
    defaultPayloadLb: 85,
    defaultSpeedFpm: 240,
    defaultLoadUnloadSec: 1.6,
    isContinuous: false,
    continuousPitchSec: null,
    unitsPerCycle: 4,
    defaultBufferCapacity: 80,
    bufferUnit: 'totes',
    defaultAvailabilityPct: 97.5,
    shaftFootprintFt: [5.0, 6.0],
    defaultMaintenanceClearanceFt: 4.0,
    loadingInterface: 'Live Roller Pop-Up Indexing Conveyor',
    unloadingInterface: 'Diverting Sorter Induction Spur',
    rateUnit: 'totes/hr',
    colorHex: '#7c3aed',
  },
  continuous_vertical_conveyor: {
    type: 'continuous_vertical_conveyor',
    label: 'Continuous Vertical Conveyor (CVC / Spiral-Flight)',
    shortCode: 'CVC',
    supportedHandlingUnit: 'Cases & Sealed Totes (Continuous Flow)',
    defaultPayloadLb: 100,
    defaultSpeedFpm: 160,
    defaultLoadUnloadSec: 0.8,
    isContinuous: true,
    continuousPitchSec: 2.0, // ~1,800 units/hr nominal
    unitsPerCycle: 1,
    defaultBufferCapacity: 90,
    bufferUnit: 'cases/totes',
    defaultAvailabilityPct: 98.5,
    shaftFootprintFt: [6.0, 6.0],
    defaultMaintenanceClearanceFt: 4.5,
    loadingInterface: 'Timed Gapping Merge Belt conveyor',
    unloadingInterface: 'Synchronized Finger-Carrier Takeaway Belt',
    rateUnit: 'units/hr',
    colorHex: '#0d9488',
  },
  transfer_conveyor: {
    type: 'transfer_conveyor',
    label: 'Floor Interface Horizontal Transfer Conveyor',
    shortCode: 'XFR-CNV',
    supportedHandlingUnit: 'Pallets, Cases & Totes (Lift Interface)',
    defaultPayloadLb: 3500,
    defaultSpeedFpm: 80,
    defaultLoadUnloadSec: 1.2,
    isContinuous: true,
    continuousPitchSec: 1.5,
    unitsPerCycle: 1,
    defaultBufferCapacity: 18,
    bufferUnit: 'positions',
    defaultAvailabilityPct: 99.2,
    shaftFootprintFt: [14.0, 5.0],
    defaultMaintenanceClearanceFt: 3.5,
    loadingInterface: 'Shaft-Mouth Roller Transfer Link',
    unloadingInterface: 'AMR P&D / Sorter Main Trunk Connection',
    rateUnit: 'units/hr',
    colorHex: '#d97706',
  },
  service_lift: {
    type: 'service_lift',
    label: 'Maintenance & Freight Service Lift',
    shortCode: 'SRV-LIFT',
    supportedHandlingUnit: 'Disabled AMRs, MHE Carts & Maintenance Crew',
    defaultPayloadLb: 6000,
    defaultSpeedFpm: 75,
    defaultLoadUnloadSec: 25,
    isContinuous: false,
    continuousPitchSec: null,
    unitsPerCycle: 1,
    defaultBufferCapacity: 4,
    bufferUnit: 'carts/AMRs',
    defaultAvailabilityPct: 98.5,
    shaftFootprintFt: [10.0, 12.0],
    defaultMaintenanceClearanceFt: 6.0,
    loadingInterface: 'Bi-Parting Fire-Rated Roll-Up Service Landing',
    unloadingInterface: 'Flush Threshold Roll-In Service Vestibule',
    rateUnit: 'trips/hr',
    colorHex: '#475569',
  },
};
