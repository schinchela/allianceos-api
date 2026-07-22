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

export class AggregateOrStampDutyThresholdStrategy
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

    const stampDutyValue =
      context.stampDutyValue ?? 0;

    const evaluatedAmount =
      Math.max(
        aggregate,
        stampDutyValue,
      );

    const satisfied =
      evaluatedAmount >= threshold;

    return {
      status: satisfied
        ? "THRESHOLD_SATISFIED"
        : "THRESHOLD_NOT_SATISFIED",
      applicable: true,
      thresholdSatisfied: satisfied,
      thresholdAmount: threshold,
      taxableAmount: satisfied ? context.amount : 0,
      evaluatedAmount,
      reason: satisfied
        ? "Aggregate or stamp duty value threshold is satisfied."
        : "Neither aggregate amount nor stamp duty value satisfies the threshold.",
      metadata: {
        strategy: legislation.threshold.strategy,
        withholdingCode: legislation.withholdingCode,
        paymentNatureCode:
          legislation.paymentNatureCode,
        aggregate,
        stampDutyValue,
      },
    };
  }
}