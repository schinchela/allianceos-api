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

export class NilCertificateStrategy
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
    "NIL"
) {
  return {
    status: "NIL_RATE",
    reliefApplicable: true,
    adjustedRatePercent: 0,
    certificateNumber:
      context.certificate.validationResult.certificate.certificateNumber,
    reason:
      "Nil deduction certificate applied from Certificate Stage.",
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
      !context.nilCertificateAvailable
    ) {
      return {
        status: "NO_RELIEF",
        reliefApplicable: false,
        reason:
          "No nil deduction certificate.",
      };
    }

    return {
      status: "NIL_RATE",
      reliefApplicable: true,
      adjustedRatePercent: 0,
      certificateNumber:
        context.nilCertificateNumber ?? null,
      reason:
        "Nil deduction certificate applied.",
      metadata: {
        packageCode: "DTX-039",
        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}