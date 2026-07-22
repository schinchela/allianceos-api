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

export class TreatyStrategy
  implements ReliefStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ReliefContext,
  ): ReliefResult {

    if (
      !context.treatyAvailable
    ) {
      return {
        status: "NO_RELIEF",
        reliefApplicable: false,
        reason:
          "No treaty benefit available.",
      };
    }

    return {
      status: "TREATY_RATE",
      reliefApplicable: true,
      adjustedRatePercent:
        context.treatyRatePercent ?? null,
      reason:
        "Treaty benefit applied.",
      metadata: {
        packageCode: "DTX-039",
        withholdingCode:
          legislation.withholdingCode,
        treatyCountryCode:
          context.treatyCountryCode,
      },
    };
  }
}