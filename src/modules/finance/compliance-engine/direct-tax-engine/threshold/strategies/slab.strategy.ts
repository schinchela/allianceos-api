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

export class SlabThresholdStrategy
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

      thresholdAmount: null,

      taxableAmount: context.amount,

      evaluatedAmount: context.amount,

      reason:
        "Threshold is governed by slab-based computation.",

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