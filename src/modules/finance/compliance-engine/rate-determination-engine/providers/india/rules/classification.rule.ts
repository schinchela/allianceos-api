import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import {
  ClassificationService,
} from "../../../../legislative-data-platform";

import {
  str,
} from "../shared/helpers";

import type {
  IndiaRateRuleDecision,
  IndiaRateRuleProvider,
  RateDecisionTraceStep,
} from "../shared/types";

export class ClassificationRule
  implements IndiaRateRuleProvider
{
  private readonly classificationService =
    new ClassificationService();

  readonly ruleCode = "CLASSIFICATION";

  readonly priority = 900;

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

    const classificationSystem =
      supplyType === "SERVICES"
        ? "SAC"
        : "HSN";

    const result =
      this.classificationService.resolve({
        countryCode: input.context.countryCode,
        lawCode: input.context.lawCode,
        lawVersion: input.context.lawVersion,
        transactionDate:
          input.context.transactionDate,
        classificationSystem,
        code,
        description:
          str(input, "description") ??
          str(input, "itemDescription"),
      });

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "CLASSIFICATION_INPUT",
        message:
          `Classification input received: ${code ?? "none"}.`,
      },
      {
        step: 2,
        type: "RULE",
        code: "CLASSIFICATION_RESOLVER",
        message:
          result.explanation,
      },
      {
        step: 3,
        type: "DECISION",
        code:
          result.matched
            ? "CLASSIFICATION_RESOLVED"
            : "CLASSIFICATION_UNRESOLVED",
        message:
          result.matched
            ? `Resolved ${classificationSystem} ${result.code}.`
            : "Classification could not be resolved.",
      },
    ];

    return {
      matched: false,

      rateCode: "CLASSIFICATION_ONLY",

      rateName: "Classification Resolution",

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
          "Classification Resolver",
        effectiveFrom:
          input.context.transactionDate,
      },

      exemption: false,

      reverseChargeApplicable: false,

      compositionApplicable: false,

      metadata: {
        classification: result,
      },

      trace,
    };
  }
}