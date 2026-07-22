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

export class ExemptionStrategy
  implements ReliefStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ReliefContext,
  ): ReliefResult {
    if (!context.exemptionAvailable) {
      return {
        status: "NO_RELIEF",
        reliefApplicable: false,
        adjustedRatePercent: null,
        reason: "No exemption available.",
      };
    }

    return {
      status: "EXEMPT",
      reliefApplicable: true,
      adjustedRatePercent: 0,
      exemptionReason:
        context.exemptionReason ?? null,
      reason:
        "Transaction covered by exemption.",
      metadata: {
        packageCode: "DTX-039",
        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}