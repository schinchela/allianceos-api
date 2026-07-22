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

export class ExcessOverThresholdStrategy
  implements ThresholdStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult {
    const threshold =
      legislation.threshold.thresholdAmount ??
      legislation.threshold.aggregateAmount ??
      0;

    const aggregate =
      context.aggregateAmount ?? context.amount;

    const taxableAmount =
      Math.max(
        0,
        aggregate - threshold,
      );

    const satisfied =
      taxableAmount > 0;

    return {
      status: satisfied
        ? "THRESHOLD_SATISFIED"
        : "THRESHOLD_NOT_SATISFIED",
      applicable: true,
      thresholdSatisfied: satisfied,
      thresholdAmount: threshold,
      taxableAmount,
      evaluatedAmount: aggregate,
      reason: satisfied
        ? "Tax applies only on the amount exceeding the threshold."
        : "Aggregate amount does not exceed the threshold.",
      metadata: {
        strategy: legislation.threshold.strategy,
        withholdingCode: legislation.withholdingCode,
        paymentNatureCode:
          legislation.paymentNatureCode,
        aggregate,
        excessAmount: taxableAmount,
      },
    };
  }
}