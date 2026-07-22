import type {
  CreateDebitNoteInput,
  CreateDebitNoteLineInput,
  DebitNoteValidationResult,
  UpdateDebitNoteInput,
} from "../entities";

export class DebitNoteRules {
  static validateCreate(input: CreateDebitNoteInput): void {
    this.validateOrganization(input.organizationId);
    this.validateFinancialYear(input.financialYearId);
    this.validateDebitNoteDate(input.debitNoteDate);
    this.validateDebitAccount(input.debitAccountId);
    this.validateLines(input.lines);
  }

  static validateUpdate(input: UpdateDebitNoteInput): void {
    if (input.organizationId !== undefined) {
      this.validateOrganization(input.organizationId);
    }

    if (input.financialYearId !== undefined) {
      this.validateFinancialYear(input.financialYearId);
    }

    if (input.debitNoteDate !== undefined) {
      this.validateDebitNoteDate(input.debitNoteDate);
    }

    if (input.debitAccountId !== undefined) {
      this.validateDebitAccount(input.debitAccountId);
    }

    if (input.lines !== undefined) {
      this.validateLines(input.lines);
    }
  }

  static validateLines(lines: CreateDebitNoteLineInput[]): void {
    if (!Array.isArray(lines) || lines.length === 0) {
      throw new Error("At least one debit note line is required.");
    }

    for (const line of lines) {
      this.validateLine(line);
    }
  }

  static validateLine(line: CreateDebitNoteLineInput): void {
    if (!line.creditAccountId || !String(line.creditAccountId).trim()) {
      throw new Error("Credit account is required.");
    }

    const amount = Number(line.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Debit note line amount must be greater than zero.");
    }

    const taxAmount = Number(line.taxAmount || 0);

    if (!Number.isFinite(taxAmount) || taxAmount < 0) {
      throw new Error("Tax amount cannot be negative.");
    }

    const grossAmount = Number(line.grossAmount || amount);

    if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
      throw new Error("Gross amount must be greater than zero.");
    }
  }

  static calculateValidation(
    lines: CreateDebitNoteLineInput[],
  ): DebitNoteValidationResult {
    const errors: string[] = [];

    if (!Array.isArray(lines) || lines.length === 0) {
      errors.push("At least one debit note line is required.");
    }

    let totalAmount = 0;

    for (const line of lines || []) {
      if (!line.creditAccountId || !String(line.creditAccountId).trim()) {
        errors.push("Credit account is required.");
      }

      const amount = Number(line.amount || 0);

      if (!Number.isFinite(amount) || amount <= 0) {
        errors.push("Debit note line amount must be greater than zero.");
      }

      const taxAmount = Number(line.taxAmount || 0);

      if (!Number.isFinite(taxAmount) || taxAmount < 0) {
        errors.push("Tax amount cannot be negative.");
      }

      const grossAmount = Number(line.grossAmount || amount);

      if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
        errors.push("Gross amount must be greater than zero.");
      }

      totalAmount += Number.isFinite(grossAmount) ? grossAmount : 0;
    }

    return {
      totalAmount,
      lineCount: Array.isArray(lines) ? lines.length : 0,
      isValid: errors.length === 0,
      errors,
    };
  }

  static ensureDraft(status: string): void {
    if (status !== "DRAFT") {
      throw new Error("Only draft debit notes can be modified.");
    }
  }

  static ensurePostable(status: string): void {
  if (status !== "VALIDATED") {
    throw new Error(
      "Only validated debit notes can be posted.",
    );
  }
}

  static ensureCancellable(status: string): void {
    if (status === "CANCELLED") {
      throw new Error("Debit note is already cancelled.");
    }
  }

  private static validateOrganization(organizationId: string): void {
    if (!organizationId || !String(organizationId).trim()) {
      throw new Error("Organization is required.");
    }
  }

  private static validateFinancialYear(financialYearId: string): void {
    if (!financialYearId || !String(financialYearId).trim()) {
      throw new Error("Financial year is required.");
    }
  }

  private static validateDebitNoteDate(debitNoteDate: string): void {
    if (!debitNoteDate || !String(debitNoteDate).trim()) {
      throw new Error("Debit note date is required.");
    }

    if (Number.isNaN(Date.parse(debitNoteDate))) {
      throw new Error("Debit note date is invalid.");
    }
  }

  private static validateDebitAccount(debitAccountId: string): void {
    if (!debitAccountId || !String(debitAccountId).trim()) {
      throw new Error("Debit account is required.");
    }
  }
}