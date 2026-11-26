import type { FacilityDeploymentData } from '../equipment/facilityDeploymentTypes';
import type { FramingSystemType } from '../config/buildingConfig';
import type { StructuralFrameworkData } from './structuralFramework';
import type { StructuralModelData } from './structuralModel';

export type StructuralRegisterStatus = 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY';

export interface StructuralValidationRegisterItem {
  readonly id:
    | 'STR-01'
    | 'STR-02'
    | 'STR-03'
    | 'STR-04'
    | 'STR-05'
    | 'STR-06'
    | 'STR-07'
    | 'STR-08'
    | 'STR-09';
  readonly topic: string;
  readonly affectedScope: string;
  readonly modeledAssumption: string;
  readonly calculatedDemandSummary: string;
  readonly governingStandardOrCriterion: string;
  readonly status: StructuralRegisterStatus;
  readonly certificationClaim: false;
  readonly requiredEngineeringAction: string;
}

export interface StructuralValidationRegister {
  readonly stage: string;
  readonly certificationClaimed: false;
  readonly certificationDisclaimer: string;
  readonly framingModeEvaluated: FramingSystemType;
  readonly items: readonly StructuralValidationRegisterItem[];
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * Generates the formal 9-topic Stage 04.7 Structural Assumptions Validation Register
 * using live deployed facility counts and framing geometry. Explicitly makes NO claim of
 * structural engineering design adequacy or PE certification.
 */
export function buildStructuralValidationRegister(
  model: StructuralModelData,
  framework: StructuralFrameworkData,
  deployment: FacilityDeploymentData,
): StructuralValidationRegister {
  const { config } = model;
  const f = deployment.floors;
  const grossAreaFlrSqFt = config.building.lengthFt * config.building.widthFt;
  const interiorBayAreaSqFt = config.grid.spacingXFt * config.grid.spacingYFt;

  // Rack gross point weights & leg bearing pressures (4 corner shoes per rack)
  const mpuGrossLbs = 2980;
  const mcuGrossLbs = 1695;
  const msuGrossLbs = 1115;
  const mpuLegAreaSqFt = 0.396 * 0.396;
  const mcuLegAreaSqFt = 0.252 * 0.252;
  const msuLegAreaSqFt = 0.189 * 0.189;

  const mpuLegPsi = round1(mpuGrossLbs / 4 / (mpuLegAreaSqFt * 144));
  const mcuLegPsi = round1(mcuGrossLbs / 4 / (mcuLegAreaSqFt * 144));
  const msuLegPsi = round1(msuGrossLbs / 4 / (msuLegAreaSqFt * 144));

  // Total deployed dead + inventory live load per floor from post-clearance rack placement
  const l00TotalRackLbs = f.L00.placedRackCount * mpuGrossLbs;
  const l01TotalRackLbs = f.L01.placedRackCount * mcuGrossLbs;
  const l02TotalRackLbs = f.L02.placedRackCount * msuGrossLbs;

  const l00AvgPsf = round1(l00TotalRackLbs / grossAreaFlrSqFt);
  const l01AvgPsf = round1(l01TotalRackLbs / grossAreaFlrSqFt);
  const l02AvgPsf = round1(l02TotalRackLbs / grossAreaFlrSqFt);

  // Structural self-weight approximations (preliminary unverified concrete + deck + framing)
  const concreteDensityPcf = 150;
  const l00SlabDeadPsf = round1(config.foundation.slabThicknessFt * concreteDensityPcf);
  const l01SlabDeadPsf = round1(
    config.framework.firstFloorSlabThicknessFt * concreteDensityPcf + 18,
  );
  const l02SlabDeadPsf = round1(
    config.framework.secondFloorSlabThicknessFt * concreteDensityPcf + 18,
  );

  // Dynamic wheel load assumptions for loaded AMRs (HPR: 680+2980 = 3,660 lbs; RTR: 340+1695 = 2,035 lbs)
  const hprLoadedLbs = 680 + mpuGrossLbs;
  const rtrLoadedLbs = 340 + mcuGrossLbs;

  // Deflection span limits for 100 ft column bay
  const spanIn = config.grid.spacingXFt * 12;
  const l360In = round1(spanIn / 360);
  const l240In = round1(spanIn / 240);

  // Roof framing vs L02 clear height audit check
  const columnTopFt = config.column.heightFt;
  const l02FfeFt = framework.secondFloorFflFt;
  const l02GrossWallHeightFt = round1(columnTopFt - l02FfeFt);

  const activeMode: FramingSystemType =
    framework.framingMode === 'compare' ? 'deep_steel_girder' : framework.framingMode;
  const l01SoffitClearFt = round1(framework.validation.l00ClearHeadroomFt);

  const items: StructuralValidationRegisterItem[] = [
    {
      id: 'STR-01',
      topic: 'Foundation Bearing Capacity',
      affectedScope: `${model.columns.length} columns · L00 FFE ${model.elevations.datumFt.toFixed(1)} ft`,
      modeledAssumption: `${config.foundation.slabThicknessFt.toFixed(2)} ft SOG + ${config.foundation.foundationDepthFt.toFixed(1)} ft perimeter footing (no soil boring / subgrade k modeled)`,
      calculatedDemandSummary: `Cumulative L01+L02 elevated rack inventory ${(
        (l01TotalRackLbs + l02TotalRackLbs) /
        2000
      ).toFixed(0)} tons + ${l01SlabDeadPsf + l02SlabDeadPsf} psf slab/framing dead load across ${interiorBayAreaSqFt.toLocaleString()} sq ft tributary bays (~${round1(((l01TotalRackLbs + l02TotalRackLbs) / 1000 + 2 * 168 * 50) / model.columns.length)} kips+ per interior column before roof/seismic).`,
      governingStandardOrCriterion: 'Geotechnical allowable soil bearing pressure (ksf) & ACI 332 / 360 differential settlement limits',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Commission geotechnical site borings, modulus of subgrade reaction (k), and spread-footing / mat / pile foundation design.',
    },
    {
      id: 'STR-02',
      topic: 'Concentrated Rack Loads',
      affectedScope: `MPU (${f.L00.placedRackCount.toLocaleString()} @ L00), MCU (${f.L01.placedRackCount.toLocaleString()} @ L01), MSU (${f.L02.placedRackCount.toLocaleString()} @ L02)`,
      modeledAssumption: '4 corner base plates per movable steel rack pod (static resting weight + eccentric loaded lift drop)',
      calculatedDemandSummary: `MPU 2,980 lbs gross (~745 lbs/leg, ~${mpuLegPsi} psi contact); MCU 1,695 lbs gross (~424 lbs/leg, ~${mcuLegPsi} psi); MSU 1,115 lbs gross (~279 lbs/leg, ~${msuLegPsi} psi).`,
      governingStandardOrCriterion: 'ACI 318 punching shear & local composite slab flexure under concentrated foot pads; RMI MH16.1 rack frame stability',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Verify composite topping punching shear at leg pads on L01/L02 (0.75 ft concrete on 0.25 ft steel deck) and slab-on-grade joint transfer on L00.',
    },
    {
      id: 'STR-03',
      topic: 'Distributed Inventory Loads',
      affectedScope: 'L00, L01, L02 Post-Clearance Storage Fields',
      modeledAssumption: '25 sq ft nominal storage grid cell pitch (5×5 ft) with post-Stage 04.7 turning/shaft exclusions',
      calculatedDemandSummary: `Local rack cell density: L00 ${round1(mpuGrossLbs / 25)} psf, L01 ${round1(mcuGrossLbs / 25)} psf, L02 ${round1(msuGrossLbs / 25)} psf. Gross floor averages: L00 ${l00AvgPsf} psf (${f.L00.placedRackCount.toLocaleString()} MPU), L01 ${l01AvgPsf} psf (${f.L01.placedRackCount.toLocaleString()} MCU), L02 ${l02AvgPsf} psf (${f.L02.placedRackCount.toLocaleString()} MSU).`,
      governingStandardOrCriterion: 'ASCE 7 Heavy Manufacturing / Storage Live Load (typ. 125–250 psf unreduced design envelope)',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Confirm code-minimum live load envelope vs clustered 119.2 psf local MPU pockets and mixed induction/staging loads.',
    },
    {
      id: 'STR-04',
      topic: 'Structural Self-Weight',
      affectedScope: `${config.grid.spacingXFt}×${config.grid.spacingYFt} ft Bays · Active Framing: ${activeMode}`,
      modeledAssumption: `L00 SOG ${config.foundation.slabThicknessFt} ft; L01/L02 ${config.framework.firstFloorSlabThicknessFt}/${config.framework.secondFloorSlabThicknessFt} ft concrete + ${config.framework.steelDeckThicknessFt} ft steel deck + ${config.framework.deepGirderDepthFt}/${config.framework.trussDepthFt}/${config.framework.hybridGirderDepthFt} ft primary members & 3×3 ft columns`,
      calculatedDemandSummary: `Preliminary dead load placeholders: L00 slab ~${l00SlabDeadPsf} psf (grade-supported), L01 slab+deck+steel allowance ~${l01SlabDeadPsf} psf, L02 slab+deck+steel allowance ~${l02SlabDeadPsf} psf (plus fireproofing, sprinkler, MEP).`,
      governingStandardOrCriterion: 'AISC 360 Steel Construction Manual & ASCE 7 Dead Load combinations',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Replace placeholder box girder/truss cross-sections with stamped wide-flange, plate-girder, or Warren-truss member schedules and exact tonnages.',
    },
    {
      id: 'STR-05',
      topic: 'Robot Dynamic Loads',
      affectedScope: `${deployment.summary.robotsByType.heavy_pallet_amr} HPR-4000 (L00) + ${deployment.summary.robotsByType.mobile_rack_amr} RTR-2000 (L01/L02)`,
      modeledAssumption: `Loaded moving masses: HPR ${hprLoadedLbs.toLocaleString()} lbs @ 5.5 fps; RTR ${rtrLoadedLbs.toLocaleString()} lbs @ 6.5 fps (no braking impact factor or floor FF/FL profile enforced)`,
      calculatedDemandSummary: `Moving dynamic wheel reactions plus longitudinal braking horizontal shear during emergency stops and lifting acceleration impulses across elevated composite slabs.`,
      governingStandardOrCriterion: 'AISC 360 moving-load impact allowances & ACI 302.1R superflat floor tolerances (AMR FF/FL compliance)',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Apply OEM wheel-load distribution, dynamic impact multiplier, horizontal braking load, and optical-barcode slab flatness/levelness tolerances (FF/FL).',
    },
    {
      id: 'STR-06',
      topic: 'Girder & Slab Deflection',
      affectedScope: `${framework.primaryMembers.length} Primary Spans (100 ft) & ${framework.secondaryBeams.length} Infill Beams (20 ft o.c.)`,
      modeledAssumption: `Placeholder girder depth 5.5–7.5 ft for 100 ft span (L/d = 13.3–18.2); L01/L02 clear soffit ${l01SoffitClearFt.toFixed(1)} ft vs ${config.framework.automationClearHeightFt.toFixed(1)} ft envelope`,
      calculatedDemandSummary: `100 ft clear span limits: L/360 live-load deflection = ${l360In.toFixed(2)} in (${(l360In / 12).toFixed(2)} ft); L/240 total deflection = ${l240In.toFixed(2)} in. Ponding/tilt affects rack plumbness and AMR LiDAR horizon.`,
      governingStandardOrCriterion: 'IBC Table 1604.3 (L/360 LL, L/240 DL+LL) and AMR optical navigation maximum floor slope (typ. <= 0.5–1.0%)',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Run FEA deflection and camber analysis on 100 ft primary spans under combined inventory + platoon AMR loading; verify camber tolerances.',
    },
    {
      id: 'STR-07',
      topic: 'Structural Vibration',
      affectedScope: 'L01 (+27 ft) & L02 (+54 ft) Long-Span Elevated Floors',
      modeledAssumption: 'Multi-AMR platoons traversing 20 ft secondary beam grid & 100 ft primary girders without tuned mass or damping model',
      calculatedDemandSummary: `Rhythmic caster/wheel excitation at 5.5–6.5 fps crossing expansion joints and infill beams on L01 (72 AMRs) and L02 (96 AMRs) risks resonant floor acceleration if fundamental frequency fn < 4–5 Hz.`,
      governingStandardOrCriterion: 'AISC Design Guide 11 (Vibrations of Steel-Framed Structural Systems Due to Human/Equipment Activity)',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Perform modal eigenvalue & harmonic response analysis (fn and %g peak acceleration) comparing steel girder vs truss vs hybrid damping.',
    },
    {
      id: 'STR-08',
      topic: 'Vertical Shaft Reinforcement',
      affectedScope: `${framework.shafts.length} Cutouts (M13, M18, M33, M38 × L01/L02, 20×20 ft each) + 4 L00 Landing Zones`,
      modeledAssumption: '20×20 ft (400 sq ft) slab openings with visual perimeter steel headers; diaphragm collectors & fire shaft walls not yet detailed',
      calculatedDemandSummary: `Each opening removes 16 composite slab cells (400 sq ft) adjacent to primary girders; header beams carry redistributed secondary beam end reactions plus VRC hoistway equipment weight.`,
      governingStandardOrCriterion: 'ASCE 7 diaphragm chord/collector continuity around openings, AISC connection shear, & IBC 2-hr fire-rated shaft enclosure',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Engineer trimmer/header girders, moment/shear splice plates, diaphragm drag struts, and fire-rated shaft enclosure curbs.',
    },
    {
      id: 'STR-09',
      topic: 'Roof Framing & Upper-Level Clear Height',
      affectedScope: `L02 (+54.0 ft FFE) to Column Top (${columnTopFt.toFixed(1)} ft)`,
      modeledAssumption: `Columns terminate at ${columnTopFt.toFixed(1)} ft with NO roof girder, bar joist, metal deck, fireproofing, or MEP plenum modeled above L02`,
      calculatedDemandSummary: `Current gross L02 FFE-to-column-top differential is ${l02GrossWallHeightFt.toFixed(1)} ft — leaving 0.0 ft allowance for roof framing! Adding a 5.5–7.5 ft roof structural zone (matching L01/L02) would cut L02 clear height to ~10.5–12.5 ft (violating the 18.0 ft automation envelope) unless column tops rise to ~78–80 ft.`,
      governingStandardOrCriterion: 'Required 18.0 ft clear height + sprinkler/HVAC clearance (FM Global / NFPA 13) + ASCE 7 snow/wind roof loads',
      status: 'UNVALIDATED — CONCEPTUAL ASSUMPTION ONLY',
      certificationClaim: false,
      requiredEngineeringAction:
        'Add explicit Stage 05+ roof framing depth, column extension (+6 to +8 ft above 72 ft), snow/uplift load path, and NFPA 13 deflector clearance.',
    },
  ];

  return {
    stage: config.metadata.stage,
    certificationClaimed: false,
    certificationDisclaimer:
      'ENGINEERING NOTICE: This register documents preliminary conceptual assumptions and demand estimates only. NO structural PE certification, code compliance stamp, or OEM structural sign-off is claimed.',
    framingModeEvaluated: activeMode,
    items,
  };
}
