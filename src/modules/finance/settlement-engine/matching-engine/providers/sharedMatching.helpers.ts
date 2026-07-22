import type {
  SettlementCandidateDocument,
  SettlementMatchedDocument,
  SettlementMatchingContext,
  SettlementMatchingStrategy,
  SettlementMatchResult,
} from "../entities";

export function positiveAmount(
  value: unknown,
): number {
  const numberValue = Number(value ?? 0);

  return Number.isFinite(numberValue)
    ? Math.max(0, numberValue)
    : 0;
}

export function sortByDocumentDate(
  candidates: SettlementCandidateDocument[],
): SettlementCandidateDocument[] {
  return [...candidates].sort((a, b) => {
    const aDate =
      a.documentDate ??
      a.dueDate ??
      "";
    const bDate =
      b.documentDate ??
      b.dueDate ??
      "";

    if (aDate !== bDate) {
      return aDate.localeCompare(bDate);
    }

    return (a.documentNumber ?? a.documentId).localeCompare(
      b.documentNumber ?? b.documentId,
    );
  });
}

export function sortByDueDate(
  candidates: SettlementCandidateDocument[],
): SettlementCandidateDocument[] {
  return [...candidates].sort((a, b) => {
    const aDate =
      a.dueDate ??
      a.documentDate ??
      "";
    const bDate =
      b.dueDate ??
      b.documentDate ??
      "";

    if (aDate !== bDate) {
      return aDate.localeCompare(bDate);
    }

    return (a.documentNumber ?? a.documentId).localeCompare(
      b.documentNumber ?? b.documentId,
    );
  });
}

export function allocateSequentially(params: {
  context: SettlementMatchingContext;
  candidates: SettlementCandidateDocument[];
  strategy: SettlementMatchingStrategy;
  providerName: string;
  explanation: string[];
}): SettlementMatchResult {
  let remaining =
    positiveAmount(params.context.remainingAmount);

  const matches: SettlementMatchedDocument[] = [];

  for (const candidate of params.candidates) {
    if (remaining <= 0) {
      break;
    }

    const candidateOutstanding =
      positiveAmount(candidate.outstandingAmount);

    if (candidateOutstanding <= 0) {
      continue;
    }

    const matchedAmount =
      Math.min(remaining, candidateOutstanding);

    matches.push({
      targetDocumentType:
        candidate.documentType,
      targetDocumentId:
        candidate.documentId,
      targetDocumentLineId:
        candidate.documentLineId ?? null,
      matchedAmount,
      targetBalanceBefore:
        candidateOutstanding,
      targetBalanceAfter:
        candidateOutstanding - matchedAmount,
      allocationReference:
        candidate.referenceNumber ??
        candidate.documentNumber ??
        null,
      candidate,
      metadata: {
        candidatePriority:
          candidate.priority ?? null,
        strategy:
          params.strategy,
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
    strategy: params.strategy,
    providerName: params.providerName,
    success: true,
    sourceBalanceBefore:
      params.context.remainingAmount,
    sourceBalanceAfter:
      Math.max(
        0,
        params.context.remainingAmount -
          totalMatchedAmount,
      ),
    totalMatchedAmount,
    unmatchedAmount:
      Math.max(
        0,
        params.context.remainingAmount -
          totalMatchedAmount,
      ),
    matches,
    explanation:
      params.explanation,
    warnings:
      totalMatchedAmount < params.context.remainingAmount
        ? [
            "Matching completed with unmatched balance.",
          ]
        : [],
    metadata: {
      candidateCount:
        params.candidates.length,
      matchedCount:
        matches.length,
    },
  };
}

export function normalizeReference(
  value: string | null | undefined,
): string {
  return (value ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}