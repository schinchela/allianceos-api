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

export class PanMissingHigherRateStrategy
  implements HigherRateStrategy
{
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: HigherRateContext,
  ): HigherRateResult {

    if (context.panAvailable !== false) {

      return {
        status: "NO_HIGHER_RATE",

        higherRateApplicable: false,

        effectiveRatePercent:
          context.reliefRatePercent ??
          context.baseRatePercent,

        baseRatePercent:
          context.baseRatePercent,

        reason:
          "PAN available.",

        metadata: {
          packageCode: "DTX-040",
        },
      };

    }

    const base =
      context.reliefRatePercent ??
      context.baseRatePercent ??
      0;

    /**
     * Placeholder for Section 206AA.
     *
     * Later we will implement:
     *
     * Higher of:
     *   • 20%
     *   • Twice the prescribed rate
     *   • Prescribed statutory rate
     */

    const effective =
      Math.max(base, 20);

    return {

      status:
        "HIGHER_RATE_APPLIED",

      higherRateApplicable:
        true,

      effectiveRatePercent:
        effective,

      baseRatePercent:
        base,

      reason:
        "Higher rate applied because PAN is not available (placeholder implementation for Section 206AA).",

      metadata: {

        packageCode:
          "DTX-040",

        withholdingCode:
          legislation.withholdingCode,

        financeAct:
          legislation.financeAct,
      },
    };
  }
}