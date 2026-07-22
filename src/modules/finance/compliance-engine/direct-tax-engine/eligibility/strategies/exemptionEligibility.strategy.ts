import type {
  IndiaDirectTaxWithholdingCode,
} from "../../providers/india/data";

import type {
  EligibilityResult,
} from "../eligibility.result";

import type {
  EligibilityStrategy,
} from "../eligibility.strategy";

import type {
  EligibilityContext,
} from "../eligibility.types";

export class ExemptionEligibilityStrategy
  implements EligibilityStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: EligibilityContext,
  ): EligibilityResult {
    if (context.exemptionAvailable) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "Transaction is covered by an exemption.",
        metadata: {
          packageCode: "DTX-037",
          withholdingCode:
            legislation.withholdingCode,
          exemptionAvailable: true,
        },
      };
    }

    return {
      status: "ELIGIBLE",
      eligible: true,
      reason:
        "No exemption blocks eligibility.",
      metadata: {
        packageCode: "DTX-037",
      },
    };
  }
}