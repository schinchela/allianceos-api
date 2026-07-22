import type {
  SettlementMatchingContext,
  SettlementMatchResult,
} from "../entities";

import type {
  SettlementMatchingProvider,
} from "./settlementMatchingProvider.types";

import {
  allocateSequentially,
  normalizeReference,
  sortByDocumentDate,
} from "./sharedMatching.helpers";

export class ReferenceSettlementMatchingProvider
  implements SettlementMatchingProvider
{
  readonly name =
    "reference-settlement-matching-provider";

  readonly strategy = "REFERENCE";

  supports(
    context: SettlementMatchingContext,
  ): boolean {
    return context.strategy === "REFERENCE";
  }

  async match(
    context: SettlementMatchingContext,
  ): Promise<SettlementMatchResult> {
    const sourceReference =
      normalizeReference(
        context.sourceReferenceNumber ??
          context.sourceDocumentNumber ??
          null,
      );

    const matchedCandidates =
      sourceReference
        ? context.candidateDocuments.filter(
            (candidate) =>
              normalizeReference(
                candidate.referenceNumber ??
                  candidate.documentNumber ??
                  null,
              ) === sourceReference,
          )
        : [];

    const candidates =
      matchedCandidates.length > 0
        ? matchedCandidates
        : context.candidateDocuments;

    const result =
      allocateSequentially({
        context,
        candidates:
          sortByDocumentDate(candidates),
        strategy: "REFERENCE",
        providerName: this.name,
        explanation:
          matchedCandidates.length > 0
            ? [
                "Reference matching allocated against documents with matching reference/document number.",
              ]
            : [
                "No exact reference match found; fallback allocation used document date order.",
              ],
      });

    return {
      ...result,
      warnings:
        matchedCandidates.length > 0
          ? result.warnings
          : [
              ...result.warnings,
              "No exact reference match was found.",
            ],
    };
  }
}