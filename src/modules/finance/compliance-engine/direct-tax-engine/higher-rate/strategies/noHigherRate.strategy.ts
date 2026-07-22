import type {
  IndiaDirectTaxWithholdingCode,
} from "../../providers/india/data";

import type {
  HigherRateResult,
} from "../higherRate.result";

import type {
  HigherRateStrategy,
} from "../higherRate.strategy";

import type {
  HigherRateContext,
} from "../higherRate.types";

export class NoHigherRateStrategy
  implements HigherRateStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: HigherRateContext,
  ): HigherRateResult {

    return {
      status: "NO_HIGHER_RATE",

      higherRateApplicable: false,

      effectiveRatePercent:
        context.reliefRatePercent ??
        context.baseRatePercent,

      baseRatePercent:
        context.baseRatePercent,

      reason:
        "No higher-rate provisions applicable.",

      metadata: {
        packageCode: "DTX-040",
        withholdingCode:
          legislation.withholdingCode,
      },
    };
  }
}