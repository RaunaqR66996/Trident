import { clampParam, type ParamRange } from '../config/buildingConfig';
import type { AmrRobotModelKey } from './amrRobotTypes';

export interface AmrBatteryParams {
  readonly batteryCapacityKwh: number;
  readonly chargingEfficiency: number;
  readonly energyConsumptionKw: number;
  readonly minSocPct: number;
  readonly maxSocPct: number;
  readonly maxChargeRateC: number;
}

export interface AmrBatteryParamLimits {
  readonly batteryCapacityKwh: ParamRange;
  readonly chargingEfficiency: ParamRange;
  readonly energyConsumptionKw: ParamRange;
  readonly minSocPct: ParamRange;
  readonly maxSocPct: ParamRange;
  readonly maxChargeRateC: ParamRange;
}

export type ChargeAcceptanceLimitingFactor =
  | 'soc_window_ceiling'
  | 'bms_acceptance_rate'
  | 'charger_power';

export interface AmrBatteryProfile {
  readonly amrKey: AmrRobotModelKey;
  readonly modelCode: string;
  readonly chemistryLabel: string;
  readonly params: AmrBatteryParams;
  readonly usableSocWindowPct: number;
  readonly usableBatteryCapacityKwh: number;
  readonly nominalFullDischargeRuntimeHours: number;
  readonly usableRuntimeHours: number;
  readonly maxAcceptancePowerKw: number;
}

export interface AmrBatteryChargeCycleResult {
  readonly amrKey: AmrRobotModelKey;
  readonly modelCode: string;
  readonly profile: AmrBatteryProfile;
  readonly chargerPowerKw: number;
  readonly chargingDurationMin: number;
  /** Raw nameplate P × t electrical energy input before charger conversion loss and BMS tapering. */
  readonly theoreticalEnergyInputKwh: number;
  /** Energy available after DC conversion efficiency (before BMS C-rate or SoC window caps). */
  readonly postEfficiencyInputKwh: number;
  /** Actual charging power accepted by the battery cells (min of η × P_charger and BMS C-rate cap). */
  readonly effectiveAcceptancePowerKw: number;
  /** Actual chemical energy stored into the battery over the cycle, capped by usable SoC window. */
  readonly actualChargeAcceptedKwh: number;
  /** Actual AC/DC feeder energy drawn over the cycle to deliver actualChargeAcceptedKwh at η. */
  readonly actualGridEnergyDrawnKwh: number;
  /** Conversion & thermal loss over the charging cycle (kWh). */
  readonly conversionLossKwh: number;
  /** State-of-Charge gained over the cycle relative to total nameplate capacity (%). */
  readonly actualSocGainPct: number;
  /** Operating hours recovered between minSocPct and maxSocPct from this cycle. */
  readonly runtimeRecoveredHours: number;
  /** Estimated minutes required to recharge the full usable [minSocPct..maxSocPct] window. */
  readonly fullUsableWindowChargeMin: number;
  readonly limitingFactor: ChargeAcceptanceLimitingFactor;
  readonly explanation: string;
}

export const DEFAULT_AMR_BATTERY_PARAMS: Readonly<Record<AmrRobotModelKey, AmrBatteryParams>> = {
  heavy_pallet_amr: {
    batteryCapacityKwh: 4.8,
    chargingEfficiency: 0.88,
    energyConsumptionKw: 0.55,
    minSocPct: 20,
    maxSocPct: 85,
    maxChargeRateC: 1.5,
  },
  mobile_rack_amr: {
    batteryCapacityKwh: 2.4,
    chargingEfficiency: 0.9,
    energyConsumptionKw: 0.3,
    minSocPct: 20,
    maxSocPct: 85,
    maxChargeRateC: 1.5,
  },
};

export const AMR_BATTERY_PARAM_LIMITS: Readonly<Record<AmrRobotModelKey, AmrBatteryParamLimits>> = {
  heavy_pallet_amr: {
    batteryCapacityKwh: { min: 2.0, max: 10.0, step: 0.2 },
    chargingEfficiency: { min: 0.75, max: 0.96, step: 0.01 },
    energyConsumptionKw: { min: 0.25, max: 1.5, step: 0.05 },
    minSocPct: { min: 5, max: 40, step: 5 },
    maxSocPct: { min: 65, max: 100, step: 5 },
    maxChargeRateC: { min: 0.5, max: 3.0, step: 0.25 },
  },
  mobile_rack_amr: {
    batteryCapacityKwh: { min: 1.2, max: 6.0, step: 0.2 },
    chargingEfficiency: { min: 0.75, max: 0.96, step: 0.01 },
    energyConsumptionKw: { min: 0.15, max: 1.0, step: 0.05 },
    minSocPct: { min: 5, max: 40, step: 5 },
    maxSocPct: { min: 65, max: 100, step: 5 },
    maxChargeRateC: { min: 0.5, max: 3.0, step: 0.25 },
  },
};

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

/**
 * Builds the clamped battery energy & usable State-of-Charge (SoC) window profile
 * independently for Heavy-Payload Pallet AMR (HPR-4000) and Mobile Rack AMR (RTR-2000).
 */
export function buildAmrBatteryProfile(
  amrKey: AmrRobotModelKey,
  overrides: Partial<AmrBatteryParams> = {},
): AmrBatteryProfile {
  const d = DEFAULT_AMR_BATTERY_PARAMS[amrKey];
  const lim = AMR_BATTERY_PARAM_LIMITS[amrKey];

  const minSocPct = Math.round(clampParam(overrides.minSocPct ?? d.minSocPct, lim.minSocPct));
  const rawMaxSocPct = Math.round(clampParam(overrides.maxSocPct ?? d.maxSocPct, lim.maxSocPct));
  const maxSocPct = Math.max(minSocPct + 10, rawMaxSocPct);

  const params: AmrBatteryParams = {
    batteryCapacityKwh: round2(
      clampParam(overrides.batteryCapacityKwh ?? d.batteryCapacityKwh, lim.batteryCapacityKwh),
    ),
    chargingEfficiency: round2(
      clampParam(overrides.chargingEfficiency ?? d.chargingEfficiency, lim.chargingEfficiency),
    ),
    energyConsumptionKw: round2(
      clampParam(overrides.energyConsumptionKw ?? d.energyConsumptionKw, lim.energyConsumptionKw),
    ),
    minSocPct,
    maxSocPct,
    maxChargeRateC: round2(
      clampParam(overrides.maxChargeRateC ?? d.maxChargeRateC, lim.maxChargeRateC),
    ),
  };

  const usableSocWindowPct = round2(params.maxSocPct - params.minSocPct);
  const usableBatteryCapacityKwh = round3(params.batteryCapacityKwh * (usableSocWindowPct / 100));
  const nominalFullDischargeRuntimeHours = round2(
    params.batteryCapacityKwh / params.energyConsumptionKw,
  );
  const usableRuntimeHours = round2(usableBatteryCapacityKwh / params.energyConsumptionKw);
  const maxAcceptancePowerKw = round2(params.batteryCapacityKwh * params.maxChargeRateC);

  return {
    amrKey,
    modelCode: amrKey === 'heavy_pallet_amr' ? 'TRD-AMR-HPR-4000' : 'TRD-AMR-RTR-2000',
    chemistryLabel: 'LiFePO4 48V Swappable/Opportunity Pack',
    params,
    usableSocWindowPct,
    usableBatteryCapacityKwh,
    nominalFullDischargeRuntimeHours,
    usableRuntimeHours,
    maxAcceptancePowerKw,
  };
}

/**
 * Evaluates a single opportunity/fast-charge cycle for a specific AMR family,
 * explicitly separating theoretical charger electrical input (kWh) from
 * actual charge acceptance stored inside the [minSocPct..maxSocPct] operating window.
 */
export function evaluateAmrBatteryChargeCycle(
  amrKey: AmrRobotModelKey,
  chargerPowerKw: number,
  chargingDurationMin: number,
  overrides: Partial<AmrBatteryParams> = {},
): AmrBatteryChargeCycleResult {
  const profile = buildAmrBatteryProfile(amrKey, overrides);
  const { chargingEfficiency, energyConsumptionKw } = profile.params;
  const safePowerKw = Math.max(0.1, chargerPowerKw);
  const safeDurationMin = Math.max(1, chargingDurationMin);
  const durationHours = safeDurationMin / 60;

  const theoreticalEnergyInputKwh = round3(safePowerKw * durationHours);
  const chargerDeliveredAfterEffKw = safePowerKw * chargingEfficiency;
  const postEfficiencyInputKwh = round3(chargerDeliveredAfterEffKw * durationHours);

  const isBmsCapped = chargerDeliveredAfterEffKw > profile.maxAcceptancePowerKw + 1e-6;
  const effectiveAcceptancePowerKw = round2(
    Math.min(chargerDeliveredAfterEffKw, profile.maxAcceptancePowerKw),
  );
  const rawAcceptedKwh = effectiveAcceptancePowerKw * durationHours;
  const isSocCapped = rawAcceptedKwh > profile.usableBatteryCapacityKwh + 1e-6;

  const actualChargeAcceptedKwh = round3(
    Math.min(rawAcceptedKwh, profile.usableBatteryCapacityKwh),
  );
  const actualGridEnergyDrawnKwh = round3(actualChargeAcceptedKwh / chargingEfficiency);
  const conversionLossKwh = round3(actualGridEnergyDrawnKwh - actualChargeAcceptedKwh);
  const actualSocGainPct = round2(
    (actualChargeAcceptedKwh / profile.params.batteryCapacityKwh) * 100,
  );
  const runtimeRecoveredHours = round2(actualChargeAcceptedKwh / energyConsumptionKw);
  const fullUsableWindowChargeMin = round2(
    (profile.usableBatteryCapacityKwh / effectiveAcceptancePowerKw) * 60,
  );

  const limitingFactor: ChargeAcceptanceLimitingFactor = isSocCapped
    ? 'soc_window_ceiling'
    : isBmsCapped
      ? 'bms_acceptance_rate'
      : 'charger_power';

  const explanation =
    limitingFactor === 'soc_window_ceiling'
      ? `Capped at ${profile.usableSocWindowPct}% usable SoC window (${profile.params.minSocPct}%–${profile.params.maxSocPct}%, max ${profile.usableBatteryCapacityKwh.toFixed(2)} kWh stored).`
      : limitingFactor === 'bms_acceptance_rate'
        ? `Capped by BMS ${profile.params.maxChargeRateC.toFixed(2)}C limit (${profile.maxAcceptancePowerKw.toFixed(2)} kW max into cells vs ${chargerDeliveredAfterEffKw.toFixed(2)} kW post-efficiency charger output).`
        : `Delivered at ${(chargingEfficiency * 100).toFixed(0)}% efficiency (${effectiveAcceptancePowerKw.toFixed(2)} kW accepted into battery).`;

  return {
    amrKey,
    modelCode: profile.modelCode,
    profile,
    chargerPowerKw: round2(safePowerKw),
    chargingDurationMin: round2(safeDurationMin),
    theoreticalEnergyInputKwh,
    postEfficiencyInputKwh,
    effectiveAcceptancePowerKw,
    actualChargeAcceptedKwh,
    actualGridEnergyDrawnKwh,
    conversionLossKwh,
    actualSocGainPct,
    runtimeRecoveredHours,
    fullUsableWindowChargeMin,
    limitingFactor,
    explanation,
  };
}
