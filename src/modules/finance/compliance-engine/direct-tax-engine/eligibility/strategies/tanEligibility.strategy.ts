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

export class TanEligibilityStrategy
  implements EligibilityStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: EligibilityContext,
  ): EligibilityResult {
    if (
      legislation.tanMandatory &&
      context.tanAvailable === false
    ) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "TAN is mandatory but not available.",
        metadata: {
          packageCode: "DTX-037",
          withholdingCode:
            legislation.withholdingCode,
          tanMandatory:
            legislation.tanMandatory,
          tanAvailable:
            context.tanAvailable,
        },
      };
    }

    return {
      status: "ELIGIBLE",
      eligible: true,
      reason:
        "TAN eligibility condition satisfied.",
      metadata: {
        packageCode: "DTX-037",
      },
    };
  }
}