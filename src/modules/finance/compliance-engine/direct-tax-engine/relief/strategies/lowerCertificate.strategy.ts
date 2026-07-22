import type {
  IndiaDirectTaxWithholdingCode,
} from "../../providers/india/data";

import type {
  ReliefResult,
} from "../relief.result";

import type {
  ReliefStrategy,
} from "../relief.strategy";

import type {
  ReliefContext,
} from "../relief.types";

export class LowerCertificateStrategy
  implements ReliefStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ReliefContext,
  ): ReliefResult {

    if (
  context.certificate?.certificateApplicable &&
  context.certificate.validationResult?.valid &&
  context.certificate.validationResult.certificate?.certificateType ===
    "LOWER"
) {
  return {
    status: "LOWER_RATE",
    reliefApplicable: true,
    adjustedRatePercent:
      context.certificate.validationResult.effectiveRatePercent ?? null,
    certificateNumber:
      context.certificate.validationResult.certificate.certificateNumber,
    reason:
      "Lower deduction certificate applied from Certificate Stage.",
    metadata: {
      packageCode: "DTX-048",
      withholdingCode:
        legislation.withholdingCode,
      certificate:
        context.certificate,
    },
  };
}

    if (
      !context.lowerCertificateAvailable
    ) {
      return {
        status: "NO_RELIEF",
        reliefApplicable: false,
        reason:
          "No lower deduction certificate.",
      };
    }

    return {
      status: "LOWER_RATE",
      reliefApplicable: true,
      adjustedRatePercent:
        context.lowerCertificateRatePercent ?? null,
      certificateNumber:
        context.lowerCertificateNumber ?? null,
      reason:
        "Lower deduction certificate applied.",
      metadata: {
        packageCode: "DTX-039",
        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}