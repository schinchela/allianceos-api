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

export class CertificateEligibilityStrategy
  implements EligibilityStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: EligibilityContext,
  ): EligibilityResult {
    if (
      context.certificateAvailable &&
      !legislation.lowerCertificateAllowed &&
      !legislation.nilCertificateAllowed
    ) {
      return {
        status: "NOT_ELIGIBLE",
        eligible: false,
        reason:
          "Certificate was supplied but this legislative provision does not allow lower or nil deduction certificates.",
        metadata: {
          packageCode: "DTX-037",
          withholdingCode:
            legislation.withholdingCode,
          lowerCertificateAllowed:
            legislation.lowerCertificateAllowed,
          nilCertificateAllowed:
            legislation.nilCertificateAllowed,
        },
      };
    }

    return {
      status: "ELIGIBLE",
      eligible: true,
      reason:
        "Certificate eligibility condition satisfied.",
      metadata: {
        packageCode: "DTX-037",
      },
    };
  }
}