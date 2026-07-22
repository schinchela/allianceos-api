import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

export class DefaultStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "Default";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "DEFAULT";
  }

  evaluate(
    _context: DirectTaxMappingContext,
    _mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    return {
      matched: true,
      reason:
        "Default mapping rule matched.",
    };
  }
}