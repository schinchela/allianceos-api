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

export class NilRatedRule
  implements IndiaRateRuleProvider
{
  readonly ruleCode = "NIL_RATED_SUPPLY";

  readonly priority = 980;

  applies(
    input: ComplianceCalculationInput,
  ): boolean {
    return bool(input, "isNilRated");
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {
    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "NIL_RATED_SUPPLY",
        message: "Transaction marked as nil-rated.",
      },
      {
        step: 2,
        type: "RULE",
        code: "NIL_RATED_RULE",
        message: "Nil-rate override applied.",
      },
      {
        step: 3,
        type: "DECISION",
        code: "ZERO_RATE",
        message: "GST rate determined as zero due to nil-rated supply.",
      },
    ];

    return {
      matched: true,
      rateCode: "NIL_RATED_SUPPLY",
      rateName: "Nil-rated Supply",
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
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
        notificationNumber: "Nil-rated Supply",
        effectiveFrom: input.context.transactionDate,
      },
      exemption: false,
      reverseChargeApplicable: false,
      compositionApplicable: false,
      metadata: {
        override: true,
      },
      trace,
    };
  }
}