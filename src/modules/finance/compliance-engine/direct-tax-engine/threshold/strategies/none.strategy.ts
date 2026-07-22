import type {
  IndiaDirectTaxWithholdingCode,
} from "../../providers/india/data";

import type {
  ThresholdEvaluationResult,
} from "../threshold.result";

import type {
  ThresholdStrategy,
} from "../threshold.strategy";

import type {
  ThresholdEvaluationContext,
} from "../threshold.types";

export class NoneThresholdStrategy
  implements ThresholdStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult {
    return {
      status: "THRESHOLD_SATISFIED",

      applicable: true,

      thresholdSatisfied: true,

      thresholdAmount: 0,

      taxableAmount: context.amount,

      evaluatedAmount: context.amount,

      reason:
        "No threshold applies for this legislative provision.",

      metadata: {
        strategy:
          legislation.threshold.strategy,

        withholdingCode:
          legislation.withholdingCode,

        paymentNatureCode:
          legislation.paymentNatureCode,
      },
    };
  }
}