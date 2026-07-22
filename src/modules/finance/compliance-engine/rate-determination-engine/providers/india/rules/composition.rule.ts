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

export class CompositionRule
  implements IndiaRateRuleProvider
{
  readonly ruleCode = "COMPOSITION";

  readonly priority = 650;

  applies(
    input: ComplianceCalculationInput,
  ): boolean {
    return bool(
      input,
      "isComposition",
    );
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "COMPOSITION_DEALER",
        message:
          "Supplier opted for Composition Scheme.",
      },
      {
        step: 2,
        type: "RULE",
        code: "COMPOSITION_RULE",
        message:
          "Composition applicability recorded.",
      },
      {
        step: 3,
        type: "DECISION",
        code: "CONTINUE_PIPELINE",
        message:
          "Rate determination continues using notification evaluation.",
      },
    ];

    return {

      matched: false,

      rateCode: "COMPOSITION",

      rateName: "Composition",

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
        notificationNumber: "Composition",
        effectiveFrom:
          input.context.transactionDate,
      },

      exemption: false,

      reverseChargeApplicable: false,

      compositionApplicable: true,

      metadata: {
        composition: {
          applicable: true,
        },
      },

      trace,
    };
  }
}