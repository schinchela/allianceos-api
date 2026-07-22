/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * standardCalculation.strategy.ts
 *
 * Package:
 * DTX-042
 */

import type {
  CalculationContext,
} from "../calculation.types";

import type {
  CalculationResult,
} from "../calculation.result";

import type {
  CalculationStrategy,
} from "../calculation.strategy";

export class StandardCalculationStrategy
  implements CalculationStrategy
{
  calculate(
    context: CalculationContext,
  ): CalculationResult {

    const rate =
      context.effectiveRatePercent ?? 0;

    const taxAmount =
      Number(
        (
          context.taxableAmount *
          rate /
          100
        ).toFixed(2),
      );

    return {

      status: "CALCULATED",

      calculationApplicable: true,

      taxableAmount:
        context.taxableAmount,

      effectiveRatePercent:
        rate,

      taxAmount,

      currencyCode:
        context.currencyCode ?? null,

      reason:
        "Tax calculated using the effective Direct Tax rate.",

      metadata: {
        packageCode: "DTX-042",
      },
    };
  }
}