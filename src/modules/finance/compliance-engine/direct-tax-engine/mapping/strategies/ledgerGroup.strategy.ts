import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

export class LedgerGroupStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "LedgerGroup";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "LEDGER_GROUP";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    if (!mapping.ledgerGroupId) {
      return {
        matched: false,
        reason: "Mapping does not define a ledger group.",
      };
    }

    if (!context.ledgerGroupId) {
      return {
        matched: false,
        reason: "Transaction does not include a ledger group.",
      };
    }

    return {
      matched: mapping.ledgerGroupId === context.ledgerGroupId,
      reason:
        mapping.ledgerGroupId === context.ledgerGroupId
          ? "Ledger group matched."
          : "Ledger group did not match.",
    };
  }
}