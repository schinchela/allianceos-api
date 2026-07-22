import type {
  SettlementCandidateDocument,
  SettlementMatchingContext,
  SettlementMatchResult,
} from "../entities";

import type {
  SettlementMatchingProvider,
} from "./settlementMatchingProvider.types";

import {
  allocateSequentially,
} from "./sharedMatching.helpers";

function specificDocumentIds(
  context: SettlementMatchingContext,
): string[] {
  const metadataIds =
    Array.isArray(context.metadata?.specificDocumentIds)
      ? context.metadata?.specificDocumentIds
      : [];

  const manualIds =
    (context.manualMatches ?? []).map(
      (match) => match.targetDocumentId,
    );

  return Array.from(
    new Set(
      [...metadataIds, ...manualIds]
        .filter(
          (value): value is string =>
            typeof value === "string" &&
            value.trim().length > 0,
        )
        .map((value) => value.trim()),
    ),
  );
}

function filterCandidates(
  context: SettlementMatchingContext,
): SettlementCandidateDocument[] {
  const ids = specificDocumentIds(context);

  if (ids.length === 0) {
    return [];
  }

  return context.candidateDocuments.filter(
    (candidate) =>
      ids.includes(candidate.documentId),
  );
}

export class SpecificDocumentSettlementMatchingProvider
  implements SettlementMatchingProvider
{
  readonly name =
    "specific-document-settlement-matching-provider";

  readonly strategy = "SPECIFIC_DOCUMENT";

  supports(
    context: SettlementMatchingContext,
  ): boolean {
    return context.strategy === "SPECIFIC_DOCUMENT";
  }

  async match(
    context: SettlementMatchingContext,
  ): Promise<SettlementMatchResult> {
    const candidates =
      filterCandidates(context);

    if (candidates.length === 0) {
      return {
        strategy: "SPECIFIC_DOCUMENT",
        providerName: this.name,
        success: true,
        sourceBalanceBefore:
          context.remainingAmount,
        sourceBalanceAfter:
          context.remainingAmount,
        totalMatchedAmount: 0,
        unmatchedAmount:
          context.remainingAmount,
        matches: [],
        explanation: [
          "Specific-document matching found no candidate documents.",
        ],
        warnings: [
          "No specific candidate documents were available for matching.",
        ],
        metadata: {
          requestedDocumentIds:
            specificDocumentIds(context),
        },
      };
    }

    return allocateSequentially({
      context,
      candidates,
      strategy: "SPECIFIC_DOCUMENT",
      providerName: this.name,
      explanation: [
        "Specific-document matching allocated only against selected documents.",
      ],
    });
  }
}