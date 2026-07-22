import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

function normalize(value?: string): string {
  return (value ?? "").trim().toUpperCase();
}

export class ExpenseStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "Expense";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "EXPENSE_HEAD";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    if (!mapping.expenseHead) {
      return {
        matched: false,
        reason: "Mapping does not define an expense head.",
      };
    }

    if (!context.expenseHead) {
      return {
        matched: false,
        reason: "Transaction does not include an expense head.",
      };
    }

    const matched =
      normalize(mapping.expenseHead) ===
      normalize(context.expenseHead);

    return {
      matched,
      reason: matched
        ? "Expense head matched."
        : "Expense head did not match.",
    };
  }
}