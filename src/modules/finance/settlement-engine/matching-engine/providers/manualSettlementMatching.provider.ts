import type {
  SettlementCandidateDocument,
  SettlementMatchedDocument,
  SettlementMatchingContext,
  SettlementMatchResult,
} from "../entities";

import type {
  SettlementMatchingProvider,
} from "./settlementMatchingProvider.types";

import {
  positiveAmount,
} from "./sharedMatching.helpers";

function findCandidate(
  candidates: SettlementCandidateDocument[],
  documentType: string,
  documentId: string,
  documentLineId?: string | null,
): SettlementCandidateDocument | undefined {
  return candidates.find(
    (candidate) =>
      candidate.documentType === documentType &&
      candidate.documentId === documentId &&
      (candidate.documentLineId ?? "") ===
        (documentLineId ?? ""),
  );
}

export class ManualSettlementMatchingProvider
  implements SettlementMatchingProvider
{
  readonly name =
    "manual-settlement-matching-provider";

  readonly strategy = "MANUAL";

  supports(
    context: SettlementMatchingContext,
  ): boolean {
    return context.strategy === "MANUAL";
  }

  async match(
    context: SettlementMatchingContext,
  ): Promise<SettlementMatchResult> {
    const manualMatches =
      context.manualMatches ?? [];

    if (manualMatches.length === 0) {
      return {
        strategy: "MANUAL",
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
          "No manual matches were supplied.",
        ],
        warnings: [
          "Manual matching produced no allocations.",
        ],
        metadata: {
          manualMatchCount: 0,
        },
      };
    }

    let remaining =
      positiveAmount(context.remainingAmount);

    const matches: SettlementMatchedDocument[] = [];
    const warnings: string[] = [];

    for (const manualMatch of manualMatches) {
      if (remaining <= 0) {
        break;
      }

      const requestedAmount =
        positiveAmount(manualMatch.amount);

      if (requestedAmount <= 0) {
        warnings.push(
          `Manual match ignored for ${manualMatch.targetDocumentType}/${manualMatch.targetDocumentId} because amount is zero.`,
        );
        continue;
      }

      const candidate =
        findCandidate(
          context.candidateDocuments,
          manualMatch.targetDocumentType,
          manualMatch.targetDocumentId,
          manualMatch.targetDocumentLineId,
        );

      const targetBalanceBefore =
        candidate
          ? positiveAmount(candidate.outstandingAmount)
          : requestedAmount;

      const matchedAmount =
        Math.min(
          requestedAmount,
          remaining,
          targetBalanceBefore,
        );

      if (matchedAmount <= 0) {
        warnings.push(
          `Manual match ignored for ${manualMatch.targetDocumentType}/${manualMatch.targetDocumentId} because no outstanding balance was available.`,
        );
        continue;
      }

      matches.push({
        targetDocumentType:
          manualMatch.targetDocumentType,
        targetDocumentId:
          manualMatch.targetDocumentId,
        targetDocumentLineId:
          manualMatch.targetDocumentLineId ?? null,
        matchedAmount,
        targetBalanceBefore,
        targetBalanceAfter:
          targetBalanceBefore -
          matchedAmount,
        allocationReference:
          manualMatch.allocationReference ??
          candidate?.referenceNumber ??
          candidate?.documentNumber ??
          null,
        candidate,
        metadata: {
          ...(manualMatch.metadata ?? {}),
          strategy: "MANUAL",
        },
      });

      remaining -= matchedAmount;
    }

    const totalMatchedAmount =
      matches.reduce(
        (total, match) =>
          total + match.matchedAmount,
        0,
      );

    return {
      strategy: "MANUAL",
      providerName: this.name,
      success: true,
      sourceBalanceBefore:
        context.remainingAmount,
      sourceBalanceAfter:
        Math.max(
          0,
          context.remainingAmount -
            totalMatchedAmount,
        ),
      totalMatchedAmount,
      unmatchedAmount:
        Math.max(
          0,
          context.remainingAmount -
            totalMatchedAmount,
        ),
      matches,
      explanation: [
        "Manual matching used explicitly supplied target documents.",
      ],
      warnings,
      metadata: {
        manualMatchCount:
          manualMatches.length,
        matchedCount:
          matches.length,
      },
    };
  }
}