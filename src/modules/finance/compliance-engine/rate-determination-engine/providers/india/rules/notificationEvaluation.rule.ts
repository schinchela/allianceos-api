import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import {
  NotificationEvaluationService,
} from "../../../../legislative-data-platform";

import {
  str,
} from "../shared/helpers";

import type {
  IndiaRateRuleDecision,
  IndiaRateRuleProvider,
  RateDecisionTraceStep,
} from "../shared/types";

export class NotificationEvaluationRule
  implements IndiaRateRuleProvider
{
  private readonly evaluator =
    new NotificationEvaluationService();

  readonly ruleCode = "NOTIFICATION_EVALUATION";

  readonly priority = 700;

  applies(
    input: ComplianceCalculationInput,
  ): boolean {
    return !!(
      str(input, "hsnSacCode") ??
      str(input, "hsn") ??
      str(input, "sac")
    );
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {
    const code =
      str(input, "hsnSacCode") ??
      str(input, "hsn") ??
      str(input, "sac");

    const supplyType =
      str(input, "supplyType");

    const notificationNumber =
      supplyType === "SERVICES"
        ? "11/2017-CT(R)"
        : "01/2017-CT(R)";

    const result =
      this.evaluator.evaluate({
        countryCode: input.context.countryCode,
        lawCode: input.context.lawCode,
        lawVersion: input.context.lawVersion,
        transactionDate:
          input.context.transactionDate,
        notificationNumber,
        classificationCode: code,
        supplyType,
        conditions: {
  restaurantWithoutItc:
    (input as ComplianceCalculationInput & {
      transaction?: Record<string, unknown>;
    }).transaction?.restaurantWithoutItc === true,
},
      });

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "NOTIFICATION_EVALUATION_INPUT",
        message:
          `Evaluating ${notificationNumber} for classification ${code ?? "unknown"}.`,
      },
      {
        step: 2,
        type: "RULE",
        code: "NOTIFICATION_EVALUATION",
        message:
          result.explanation,
      },
      {
        step: 3,
        type: "DECISION",
        code:
          result.matched
            ? "NOTIFICATION_ENTRY_MATCHED"
            : "NOTIFICATION_ENTRY_UNMATCHED",
        message:
          result.matched
            ? `Notification entry ${result.entryCode ?? "unknown"} matched.`
            : "No notification entry matched.",
      },
    ];

    return {
      matched: false,

      rateCode:
        "NOTIFICATION_EVALUATION_ONLY",

      rateName:
        "Notification Evaluation",

      countryCode:
        input.context.countryCode,

      lawCode:
        input.context.lawCode,

      lawVersion:
        input.context.lawVersion,

      gstRate: 0,

      breakup: {
        cgstRate: 0,
        sgstRate: 0,
        igstRate: 0,
        utgstRate: 0,
        cessRate: 0,
      },

      source: {
        notificationAssetId: "",
        notificationNumber,
        effectiveFrom:
          result.effectiveFrom ??
          input.context.transactionDate,
        effectiveTo:
          result.effectiveTo ?? null,
      },

      exemption: false,

      reverseChargeApplicable: false,

      compositionApplicable: false,

      metadata: {
        notificationEvaluation:
          result,
      },

      trace,
    };
  }
}