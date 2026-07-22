/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * noCalculation.strategy.ts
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

export class NoCalculationStrategy
  implements CalculationStrategy
{
  calculate(
    context: CalculationContext,
  ): CalculationResult {
    return {
      status: "NOT_CALCULATED",

      calculationApplicable: false,

      taxableAmount:
        context.taxableAmount,

      effectiveRatePercent:
        context.effectiveRatePercent,

      taxAmount: 0,

      currencyCode:
        context.currencyCode ?? null,

      reason:
        "No effective rate available for calculation.",

      metadata: {
        packageCode: "DTX-042",
      },
    };
  }
}