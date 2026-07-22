import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import {
  bool,
} from "../shared/helpers";

import type {
  IndiaRateRuleDecision,
  IndiaRateRuleProvider,
  RateDecisionTraceStep,
} from "../shared/types";

export class NonGstRule
  implements IndiaRateRuleProvider
{
  readonly ruleCode = "NON_GST_SUPPLY";

  readonly priority = 1000;

  applies(
    input: ComplianceCalculationInput,
  ): boolean {
    return bool(
      input,
      "isNonGst",
    );
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "NON_GST",
        message:
          "Transaction marked as Non-GST.",
      },
      {
        step: 2,
        type: "RULE",
        code: "NON_GST_RULE",
        message:
          "Statutory override applied.",
      },
      {
        step: 3,
        type: "DECISION",
        code: "ZERO_RATE",
        message:
          "GST rate overridden to zero.",
      },
    ];

    return {

      matched: true,

      rateCode: "NON_GST_SUPPLY",

      rateName: "Non-GST Supply",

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
        notificationNumber:
          "Statutory Override",
        effectiveFrom:
          input.context.transactionDate,
      },

      exemption: true,

      reverseChargeApplicable:
        false,

      compositionApplicable:
        false,

      metadata: {
        override: true,
      },

      trace,
    };
  }
}