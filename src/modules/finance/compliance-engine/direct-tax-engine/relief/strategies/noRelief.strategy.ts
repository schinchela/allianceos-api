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

export class NoReliefStrategy
  implements ReliefStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ReliefContext,
  ): ReliefResult {
    return {
      status: "NO_RELIEF",
      reliefApplicable: false,
      adjustedRatePercent: null,
      reason:
        "No statutory relief applicable.",
      metadata: {
        packageCode: "DTX-039",
        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}