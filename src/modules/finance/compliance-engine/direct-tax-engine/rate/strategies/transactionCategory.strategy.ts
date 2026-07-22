import type {
  IndiaDirectTaxWithholdingCode,
} from "../../providers/india/data";

import type {
  RateEvaluationResult,
} from "../rate.result";

import type {
  RateStrategy,
} from "../rate.strategy";

import type {
  RateEvaluationContext,
} from "../rate.types";

export class TransactionCategoryRateStrategy
  implements RateStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    _context: RateEvaluationContext,
  ): RateEvaluationResult {
    return {
      status: "RATE_APPLICABLE",

      applicable: true,

      ratePercent:
        legislation.rate.ratePercent ?? null,

      reason:
        "Rate determined by legislative transaction category.",

      metadata: {
        strategy:
          legislation.rate.strategy,

        withholdingCode:
          legislation.withholdingCode,

        paymentNatureCode:
          legislation.paymentNatureCode,
      },
    };
  }
}   