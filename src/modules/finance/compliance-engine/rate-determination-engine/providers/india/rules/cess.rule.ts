import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import {
  bool,
  str,
} from "../shared/helpers";

import type {
  IndiaRateRuleDecision,
  IndiaRateRuleProvider,
  RateDecisionTraceStep,
} from "../shared/types";

export class CessRule
  implements IndiaRateRuleProvider
{
  readonly ruleCode = "CESS";

  readonly priority = 600;

  applies(
    input: ComplianceCalculationInput,
  ): boolean {
    return (
      bool(input, "cessApplicable") ||
      !!str(input, "cessType")
    );
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {
    const cessType =
      str(input, "cessType") ?? "COMPENSATION_CESS";

    const cessRate =
      this.getCessRate(input);

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "CESS_APPLICABLE",
        message:
          `Cess applicable. Type: ${cessType}.`,
      },
      {
        step: 2,
        type: "RULE",
        code: "CESS_RULE",
        message:
          "Cess metadata recorded for final rate selection.",
      },
      {
        step: 3,
        type: "DECISION",
        code: "CONTINUE_PIPELINE",
        message:
          "Rate determination continues with cess metadata.",
      },
    ];

    return {
      matched: false,
      rateCode: "CESS",
      rateName: "Cess",
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      gstRate: 0,
      breakup: {
        cgstRate: 0,
        sgstRate: 0,
        igstRate: 0,
        utgstRate: 0,
        cessRate,
      },
      source: {
        notificationAssetId: "",
        notificationNumber: "Compensation Cess",
        effectiveFrom: input.context.transactionDate,
      },
      exemption: false,
      reverseChargeApplicable: false,
      compositionApplicable: false,
      metadata: {
        cess: {
          applicable: true,
          cessType,
          cessRate,
        },
      },
      trace,
    };
  }

  private getCessRate(
    input: ComplianceCalculationInput,
  ): number {
    const transaction =
      (input as ComplianceCalculationInput & {
        transaction?: Record<string, unknown>;
      }).transaction ?? {};

    const value = transaction.cessRate;

    return typeof value === "number"
      ? value
      : 0;
  }
}