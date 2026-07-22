import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import {
  str,
} from "../shared/helpers";

import type {
  IndiaRateRuleDecision,
  IndiaRateRuleProvider,
  RateDecisionTraceStep,
} from "../shared/types";

export class NotificationResolverRule
  implements IndiaRateRuleProvider
{
  readonly ruleCode = "NOTIFICATION_RESOLVER";

  readonly priority = 800;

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

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "CLASSIFICATION_FOR_NOTIFICATION",
        message:
          `Classification ${code ?? "unknown"} available for notification resolution.`,
      },
      {
        step: 2,
        type: "RULE",
        code: "NOTIFICATION_RESOLVER",
        message:
          `Selected base notification ${notificationNumber}.`,
      },
      {
        step: 3,
        type: "DECISION",
        code: "NOTIFICATION_SELECTED",
        message:
          `Notification ${notificationNumber} selected for rate lookup.`,
      },
    ];

    return {
      matched: false,

      rateCode: "NOTIFICATION_RESOLUTION_ONLY",

      rateName: "Notification Resolution",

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
          input.context.transactionDate,
      },

      exemption: false,

      reverseChargeApplicable: false,

      compositionApplicable: false,

      metadata: {
        notificationResolution: {
          notificationNumber,
          classificationCode: code,
          supplyType,
        },
      },

      trace,
    };
  }
}