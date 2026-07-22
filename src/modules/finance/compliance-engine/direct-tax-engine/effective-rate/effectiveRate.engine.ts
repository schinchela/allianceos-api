/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * effectiveRate.engine.ts
 *
 * Package:
 * DTX-041
 */

import type {
  EffectiveRateResult,
} from "./effectiveRate.result";

import type {
  EffectiveRateContext,
} from "./effectiveRate.types";

export class EffectiveRateEngine {
  determine(
    context: EffectiveRateContext,
  ): EffectiveRateResult {
    const baseRatePercent =
      context.rate.ratePercent ?? null;

    const reliefRatePercent =
      context.relief?.adjustedRatePercent ?? null;

    const higherRatePercent =
      context.higherRate?.effectiveRatePercent ?? null;

    const effectiveRatePercent =
      higherRatePercent ??
      reliefRatePercent ??
      baseRatePercent;

    if (
      !context.rate.rateApplicable ||
      effectiveRatePercent === null
    ) {
      return {
        status: "NO_RATE",
        effectiveRateApplicable: false,
        effectiveRatePercent: null,
        baseRatePercent,
        reliefRatePercent,
        higherRatePercent,
        reason:
          "No effective Direct Tax rate could be determined.",
        metadata: {
          packageCode: "DTX-041",
          rate: context.rate,
          relief: context.relief ?? null,
          higherRate: context.higherRate ?? null,
        },
      };
    }

    return {
      status: "EFFECTIVE_RATE_DETERMINED",
      effectiveRateApplicable: true,
      effectiveRatePercent,
      baseRatePercent,
      reliefRatePercent,
      higherRatePercent,
      reason:
        "Effective Direct Tax rate determined from base rate, relief and higher-rate rules.",
      metadata: {
        packageCode: "DTX-041",
        rate: context.rate,
        relief: context.relief ?? null,
        higherRate: context.higherRate ?? null,
      },
    };
  }
}