import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

export class NarrationStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "Narration";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "NARRATION";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    const needle =
      mapping.narrationContains
        ?.trim()
        .toUpperCase();

    const haystack =
      context.narration
        ?.trim()
        .toUpperCase();

    if (!needle) {
      return {
        matched: false,
        reason:
          "Mapping does not define narration text.",
      };
    }

    if (!haystack) {
      return {
        matched: false,
        reason:
          "Transaction narration not supplied.",
      };
    }

    const matched =
      haystack.includes(needle);

    return {
      matched,
      reason: matched
        ? "Narration text matched."
        : "Narration text did not match.",
    };
  }
}