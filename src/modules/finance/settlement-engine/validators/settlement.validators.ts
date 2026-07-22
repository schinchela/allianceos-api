import type {
  CreateSettlementInput,
  CreateSettlementMatchInput,
  MatchingStrategy,
  Settlement,
} from "../entities";

export class SettlementValidator {
  static validateCreate(
    input: CreateSettlementInput,
  ): void {
    if (!input.organizationId) {
      throw new Error("Organization is required.");
    }

    if (!input.financialYearId) {
      throw new Error("Financial year is required.");
    }

    if (!input.ownerEngine) {
      throw new Error("Owner engine is required.");
    }

    if (!input.ownerDocumentType) {
      throw new Error("Owner document type is required.");
    }

    if (!input.ownerDocumentId) {
      throw new Error("Owner document id is required.");
    }

    if (!input.sourceEngine) {
      throw new Error("Source engine is required.");
    }

    if (!input.sourceDocumentType) {
      throw new Error("Source document type is required.");
    }

    if (!input.sourceDocumentId) {
      throw new Error("Source document id is required.");
    }

    if (input.grossAmount <= 0) {
      throw new Error("Gross amount must be greater than zero.");
    }

    if (input.settlementType !== "ADVANCE" && !input.matches.length) {
      throw new Error("At least one settlement allocation is required.");
    }

    if (input.settlementType === "ADVANCE" && input.matches.length > 0) {
      throw new Error("Advance settlements cannot contain invoice allocations.");
    }

    input.matches.forEach((match) =>
      this.validateMatch(match),
    );

    this.validateStrategy(
      input.matchingStrategy ?? "MANUAL",
    );
  }

  static validateSettlement(
    settlement: Settlement,
  ): void {
    if (!settlement.id) {
      throw new Error("Settlement id is required.");
    }

    if (settlement.netSettlementAmount <= 0) {
      throw new Error(
        "Net settlement amount must be greater than zero.",
      );
    }

    if (settlement.exchangeRate <= 0) {
      throw new Error(
        "Exchange rate must be greater than zero.",
      );
    }
  }

  static validateMatch(
    match: CreateSettlementMatchInput,
  ): void {
    if (!match.obligationId) {
      throw new Error("Obligation is required.");
    }

    if (match.allocatedAmount <= 0) {
      throw new Error(
        "Allocated amount must be greater than zero.",
      );
    }
  }

  static validateStrategy(
    strategy: MatchingStrategy,
  ): void {
    const supported: MatchingStrategy[] = [
      "MANUAL",
      "FIFO",
      "LIFO",
      "DUE_DATE",
      "REFERENCE_NUMBER",
      "EXACT_AMOUNT",
      "CUSTOM",
    ];

    if (!supported.includes(strategy)) {
      throw new Error(
        "Unsupported matching strategy.",
      );
    }
  }
}