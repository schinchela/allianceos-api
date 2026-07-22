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

export class PanEligibilityStrategy
  implements EligibilityStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: EligibilityContext,
  ): EligibilityResult {
    if (
      legislation.panMandatory &&
      context.panAvailable === false
    ) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "PAN is mandatory but not available. Higher-rate handling should be performed by the rate adjustment engine.",
        metadata: {
          packageCode: "DTX-037",
          withholdingCode:
            legislation.withholdingCode,
          panMandatory:
            legislation.panMandatory,
          panAvailable:
            context.panAvailable,
        },
      };
    }

    return {
      status: "ELIGIBLE",
      eligible: true,
      reason:
        "PAN eligibility condition satisfied.",
      metadata: {
        packageCode: "DTX-037",
      },
    };
  }
}