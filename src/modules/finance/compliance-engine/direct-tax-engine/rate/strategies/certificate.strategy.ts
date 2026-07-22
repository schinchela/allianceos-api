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

export class CertificateRateStrategy
  implements RateStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    _context: RateEvaluationContext,
  ): RateEvaluationResult {
    return {
      status: "RATE_REQUIRES_MANUAL_REVIEW",

      applicable: false,

      ratePercent: null,

      reason:
        "Lower/Nil deduction certificate evaluation is not implemented yet.",

      metadata: {
        strategy:
          legislation.rate.strategy,
        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}