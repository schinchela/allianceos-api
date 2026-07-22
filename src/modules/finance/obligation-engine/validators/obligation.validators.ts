import type {
  AdjustObligationInput,
  CancelObligationInput,
  Obligation,
  RaiseObligationInput,
  ReopenObligationInput,
} from "../entities";

export class ObligationValidator {
  static validateRaise(input: RaiseObligationInput): void {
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

    if (!input.obligationType) {
      throw new Error("Obligation type is required.");
    }

    if (!input.documentDate) {
      throw new Error("Document date is required.");
    }

    if (Number(input.originalAmount) <= 0) {
      throw new Error("Original amount must be greater than zero.");
    }
  }

  static validateObligation(obligation: Obligation): void {
    if (!obligation.id) {
      throw new Error("Obligation id is required.");
    }

    if (obligation.originalAmount <= 0) {
      throw new Error("Original amount must be greater than zero.");
    }

    if (obligation.settledAmount < 0) {
      throw new Error("Settled amount cannot be negative.");
    }

    if (obligation.outstandingAmount < 0) {
      throw new Error("Outstanding amount cannot be negative.");
    }

    if (obligation.exchangeRate <= 0) {
      throw new Error("Exchange rate must be greater than zero.");
    }
  }

  static validateAdjust(input: AdjustObligationInput): void {
    if (!input.organizationId) {
      throw new Error("Organization is required.");
    }

    if (!input.financialYearId) {
      throw new Error("Financial year is required.");
    }

    if (!input.obligationId) {
      throw new Error("Obligation is required.");
    }

    if (!Number.isFinite(Number(input.settledAmountDelta))) {
      throw new Error("Settlement delta must be a valid number.");
    }
  }

  static validateCancel(input: CancelObligationInput): void {
    if (!input.organizationId) {
      throw new Error("Organization is required.");
    }

    if (!input.financialYearId) {
      throw new Error("Financial year is required.");
    }

    if (!input.obligationId) {
      throw new Error("Obligation is required.");
    }

    if (!input.reason?.trim()) {
      throw new Error("Cancellation reason is required.");
    }
  }

  static validateReopen(input: ReopenObligationInput): void {
    if (!input.organizationId) {
      throw new Error("Organization is required.");
    }

    if (!input.financialYearId) {
      throw new Error("Financial year is required.");
    }

    if (!input.obligationId) {
      throw new Error("Obligation is required.");
    }

    if (!input.reason?.trim()) {
      throw new Error("Reopen reason is required.");
    }
  }
}