import type {
  SettlementMatchingContext,
  SettlementMatchResult,
} from "../entities";

import type {
  SettlementMatchingProvider,
} from "./settlementMatchingProvider.types";

import {
  allocateSequentially,
  sortByDueDate,
} from "./sharedMatching.helpers";

export class DueDateSettlementMatchingProvider
  implements SettlementMatchingProvider
{
  readonly name =
    "due-date-settlement-matching-provider";

  readonly strategy = "DUE_DATE";

  supports(
    context: SettlementMatchingContext,
  ): boolean {
    return context.strategy === "DUE_DATE";
  }

  async match(
    context: SettlementMatchingContext,
  ): Promise<SettlementMatchResult> {
    return allocateSequentially({
      context,
      candidates:
        sortByDueDate(
          context.candidateDocuments,
        ),
      strategy: "DUE_DATE",
      providerName: this.name,
      explanation: [
        "Due-date matching allocated against earliest due date first.",
      ],
    });
  }
}