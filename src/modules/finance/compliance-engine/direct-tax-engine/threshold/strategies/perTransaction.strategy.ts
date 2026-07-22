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

export class PerTransactionThresholdStrategy
  implements ThresholdStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult {
    const threshold =
      legislation.threshold.perTransactionAmount ??
      legislation.threshold.thresholdAmount ??
      0;

    const satisfied =
      context.amount >= threshold;

    return {
      status: satisfied
        ? "THRESHOLD_SATISFIED"
        : "THRESHOLD_NOT_SATISFIED",

      applicable: true,

      thresholdSatisfied: satisfied,

      thresholdAmount: threshold,

      taxableAmount: satisfied
        ? context.amount
        : 0,

      evaluatedAmount: context.amount,

      reason: satisfied
        ? "Transaction amount satisfies the legislative threshold."
        : "Transaction amount is below the legislative threshold.",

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