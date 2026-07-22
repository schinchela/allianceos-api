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

export class AggregateThresholdStrategy
  implements ThresholdStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult {
    const threshold =
      legislation.threshold.aggregateAmount ??
      legislation.threshold.thresholdAmount ??
      0;

    const aggregate =
      context.aggregateAmount ?? 0;

    const satisfied =
      aggregate >= threshold;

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

      evaluatedAmount: aggregate,

      reason: satisfied
        ? "Aggregate amount satisfies the legislative threshold."
        : "Aggregate amount is below the legislative threshold.",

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