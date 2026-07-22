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

export class MonthlyThresholdStrategy
  implements ThresholdStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult {
    const threshold =
      legislation.threshold.monthlyAmount ??
      legislation.threshold.thresholdAmount ??
      0;

    const monthlyAmount =
      context.monthlyAmount ?? context.amount;

    const satisfied =
      monthlyAmount >= threshold;

    return {
      status: satisfied
        ? "THRESHOLD_SATISFIED"
        : "THRESHOLD_NOT_SATISFIED",
      applicable: true,
      thresholdSatisfied: satisfied,
      thresholdAmount: threshold,
      taxableAmount: satisfied ? context.amount : 0,
      evaluatedAmount: monthlyAmount,
      reason: satisfied
        ? "Monthly or part-month threshold is satisfied."
        : "Monthly or part-month amount is below threshold.",
      metadata: {
        strategy: legislation.threshold.strategy,
        withholdingCode: legislation.withholdingCode,
        paymentNatureCode:
          legislation.paymentNatureCode,
      },
    };
  }
}