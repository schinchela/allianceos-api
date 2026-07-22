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

export class ExemptRule
  implements IndiaRateRuleProvider
{
  readonly ruleCode = "EXEMPT_SUPPLY";

  readonly priority = 990;

  applies(
    input: ComplianceCalculationInput,
  ): boolean {
    return bool(input, "isExempt");
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {
    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "EXEMPT_SUPPLY",
        message: "Transaction marked as exempt.",
      },
      {
        step: 2,
        type: "RULE",
        code: "EXEMPT_RULE",
        message: "Exemption override applied.",
      },
      {
        step: 3,
        type: "DECISION",
        code: "ZERO_RATE",
        message: "GST rate determined as zero due to exemption.",
      },
    ];

    return {
      matched: true,
      rateCode: "EXEMPT_SUPPLY",
      rateName: "Exempt Supply",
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
        notificationNumber: "Statutory Exemption",
        effectiveFrom: input.context.transactionDate,
      },
      exemption: true,
      reverseChargeApplicable: false,
      compositionApplicable: false,
      metadata: {
        override: true,
      },
      trace,
    };
  }
}