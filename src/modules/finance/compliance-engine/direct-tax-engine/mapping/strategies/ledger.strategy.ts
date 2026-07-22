import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

export class LedgerStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "Ledger";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "LEDGER";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    if (!mapping.ledgerId) {
      return {
        matched: false,
        reason: "Mapping does not define a ledger.",
      };
    }

    if (!context.ledgerId) {
      return {
        matched: false,
        reason: "Transaction does not include a ledger.",
      };
    }

    return {
      matched: mapping.ledgerId === context.ledgerId,
      reason:
        mapping.ledgerId === context.ledgerId
          ? "Ledger matched."
          : "Ledger did not match.",
    };
  }
}