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

export class SlabRateStrategy
  implements RateStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    _context: RateEvaluationContext,
  ): RateEvaluationResult {
    return {
      status: "RATE_APPLICABLE",

      applicable: true,

      ratePercent: null,

      reason:
        "Rate is determined from statutory slab computation.",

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