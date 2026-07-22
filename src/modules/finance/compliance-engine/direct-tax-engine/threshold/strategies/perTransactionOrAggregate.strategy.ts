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

export class PerTransactionOrAggregateThresholdStrategy
  implements ThresholdStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult {
    const perTransactionThreshold =
      legislation.threshold.perTransactionAmount ??
      legislation.threshold.thresholdAmount ??
      0;

    const aggregateThreshold =
      legislation.threshold.aggregateAmount ??
      legislation.threshold.thresholdAmount ??
      0;

    const aggregate =
      context.aggregateAmount ?? 0;

    const satisfied =
      context.amount >= perTransactionThreshold ||
      aggregate >= aggregateThreshold;

    return {
      status: satisfied
        ? "THRESHOLD_SATISFIED"
        : "THRESHOLD_NOT_SATISFIED",
      applicable: true,
      thresholdSatisfied: satisfied,
      thresholdAmount: Math.min(
        perTransactionThreshold,
        aggregateThreshold,
      ),
      taxableAmount: satisfied ? context.amount : 0,
      evaluatedAmount: Math.max(
        context.amount,
        aggregate,
      ),
      reason: satisfied
        ? "Transaction or aggregate threshold is satisfied."
        : "Neither transaction nor aggregate threshold is satisfied.",
      metadata: {
        strategy: legislation.threshold.strategy,
        withholdingCode: legislation.withholdingCode,
        paymentNatureCode:
          legislation.paymentNatureCode,
        perTransactionThreshold,
        aggregateThreshold,
        aggregate,
      },
    };
  }
}