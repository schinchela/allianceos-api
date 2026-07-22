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

export class RecipientCategoryRateStrategy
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
        "Rate determined using recipient category.",

      metadata: {
        strategy:
          legislation.rate.strategy,

        payeeType:
          context.payeeType,

        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}