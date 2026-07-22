import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import type {
  NotificationEvaluationResult,
} from "../../../../legislative-data-platform";

import type {
  IndiaRateRuleDecision,
  IndiaRateRuleProvider,
  RateDecisionTraceStep,
} from "../shared/types";

export class RateSelectionRule
  implements IndiaRateRuleProvider
{
  readonly ruleCode = "RATE_SELECTION";

  readonly priority = 1;

  applies(
    _input: ComplianceCalculationInput,
  ): boolean {
    return true;
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {
    const notificationEvaluation =
      this.getNotificationEvaluation(input);

    if (!notificationEvaluation?.matched) {
      throw new Error(
        "Cannot select GST rate because no notification evaluation matched.",
      );
    }

    const gstRate =
      Number(notificationEvaluation.rate ?? 0);

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "NOTIFICATION_RATE_AVAILABLE",
        message:
          `Notification rate available: ${gstRate}%.`,
      },
      {
        step: 2,
        type: "RULE",
        code: "RATE_SELECTION_RULE",
        message:
          "Selected GST rate from evaluated notification entry.",
      },
      {
        step: 3,
        type: "DECISION",
        code: "FINAL_GST_RATE_SELECTED",
        message:
          `Final GST rate selected: ${gstRate}%.`,
      },
    ];

    return {
      matched: true,

      rateCode:
        `GST_RATE_${gstRate}_NOTIFICATION`,

      rateName:
        `GST Rate ${gstRate}%`,

      countryCode:
        input.context.countryCode,

      lawCode:
        input.context.lawCode,

      lawVersion:
        input.context.lawVersion,

      gstRate,

      breakup:
  this.buildBreakup(
    gstRate,
    this.getCessRate(input),
  ),

      source: {
        notificationAssetId:
          String(
            notificationEvaluation.metadata?.notificationAssetId ?? "",
          ),

        notificationNumber:
          notificationEvaluation.notificationNumber,

        schedule:
          notificationEvaluation.schedule ?? undefined,

        serialNumber:
          notificationEvaluation.serialNumber ?? undefined,

        effectiveFrom:
          notificationEvaluation.effectiveFrom ??
          input.context.transactionDate,

        effectiveTo:
          notificationEvaluation.effectiveTo ?? null,
      },

      exemption:
        gstRate === 0,

      reverseChargeApplicable:
        false,

      compositionApplicable:
  this.isCompositionApplicable(input),

      metadata: {
        notificationEvaluation,
      },

      trace,
    };
  }

  private buildBreakup(
    gstRate: number,
    cessRate: number,
  ): {
    cgstRate: number;
    sgstRate: number;
    igstRate: number;
    utgstRate: number;
    cessRate: number;
  } {
    return {
      cgstRate: gstRate / 2,
      sgstRate: gstRate / 2,
      igstRate: gstRate,
      utgstRate: 0,
      cessRate,
    };
  }

  private getNotificationEvaluation(
    input: ComplianceCalculationInput,
  ): NotificationEvaluationResult | null {
    const pipelineMetadata =
      (input as ComplianceCalculationInput & {
        pipelineMetadata?: Record<string, unknown>;
      }).pipelineMetadata ?? {};

    const value =
      pipelineMetadata.notificationEvaluation;

    return value as NotificationEvaluationResult | null;
  }
    private isCompositionApplicable(
    input: ComplianceCalculationInput,
  ): boolean {
    const pipelineMetadata =
      (input as ComplianceCalculationInput & {
        pipelineMetadata?: Record<string, unknown>;
      }).pipelineMetadata ?? {};

    const composition =
      pipelineMetadata.composition as
        | { applicable?: boolean }
        | undefined;

    return composition?.applicable === true;
  }
  private getCessRate(
  input: ComplianceCalculationInput,
): number {
  const pipelineMetadata =
    (input as ComplianceCalculationInput & {
      pipelineMetadata?: Record<string, unknown>;
    }).pipelineMetadata ?? {};

  const cess =
    pipelineMetadata.cess as
      | { cessRate?: number }
      | undefined;

  return typeof cess?.cessRate === "number"
    ? cess.cessRate
    : 0;
}
}