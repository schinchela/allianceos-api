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

export class PayerCategoryRateStrategy
  implements RateStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: RateEvaluationContext,
  ): RateEvaluationResult {
    return {
      status: "RATE_APPLICABLE",

      applicable: true,

      ratePercent:
        legislation.rate.ratePercent ?? null,

      reason:
        "Rate determined using payer category.",

      metadata: {
        strategy:
          legislation.rate.strategy,

        payerType:
          context.payerType,

        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}