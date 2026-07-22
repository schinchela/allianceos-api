import type {
  SettlementMatchingContext,
  SettlementMatchResult,
} from "../entities";

import type {
  SettlementMatchingProvider,
} from "./settlementMatchingProvider.types";

import {
  allocateSequentially,
  sortByDocumentDate,
} from "./sharedMatching.helpers";

export class FifoSettlementMatchingProvider
  implements SettlementMatchingProvider
{
  readonly name =
    "fifo-settlement-matching-provider";

  readonly strategy = "FIFO";

  supports(
    context: SettlementMatchingContext,
  ): boolean {
    return context.strategy === "FIFO";
  }

  async match(
    context: SettlementMatchingContext,
  ): Promise<SettlementMatchResult> {
    return allocateSequentially({
      context,
      candidates:
        sortByDocumentDate(
          context.candidateDocuments,
        ),
      strategy: "FIFO",
      providerName: this.name,
      explanation: [
        "FIFO matching allocated against oldest document date first.",
      ],
    });
  }
}