import type {
  CreateCreditNoteInput,
  CreateCreditNoteLineInput,
  CreditNoteType,
  CreditNoteValidationResult,
  UpdateCreditNoteInput,
} from "../entities";

export class CreditNoteRules {
  static validateCreate(input: CreateCreditNoteInput): void {
    this.validateOrganization(input.organizationId);
    this.validateFinancialYear(input.financialYearId);
    this.validateCreditNoteDate(input.creditNoteDate);
    this.validateCreditNoteType(input.creditNoteType);
    this.validateCreditAccount(input.creditAccountId);
    this.validateLines(input.lines);
  }

  static validateUpdate(input: UpdateCreditNoteInput): void {
    if (input.organizationId !== undefined) {
      this.validateOrganization(input.organizationId);
    }

    if (input.financialYearId !== undefined) {
      this.validateFinancialYear(input.financialYearId);
    }

    if (input.creditNoteDate !== undefined) {
      this.validateCreditNoteDate(input.creditNoteDate);
    }

    if (input.creditNoteType !== undefined) {
      this.validateCreditNoteType(input.creditNoteType);
    }

    if (input.creditAccountId !== undefined) {
      this.validateCreditAccount(input.creditAccountId);
    }

    if (input.lines !== undefined) {
      this.validateLines(input.lines);
    }
  }

  static validateLines(lines: CreateCreditNoteLineInput[]): void {
    const validation = this.calculateValidation(lines);

    if (!validation.isValid) {
      throw new Error(validation.errors.join("; "));
    }
  }

  static calculateValidation(
    lines: CreateCreditNoteLineInput[],
  ): CreditNoteValidationResult {
    const errors: string[] = [];

    if (!Array.isArray(lines) || lines.length === 0) {
      errors.push("At least one credit note line is required.");
    }

    let totalAmount = 0;

    for (const line of lines || []) {
      if (!line.debitAccountId || !String(line.debitAccountId).trim()) {
        errors.push("Debit account is required.");
      }

      const amount = Number(line.amount || 0);

      if (!Number.isFinite(amount) || amount <= 0) {
        errors.push("Credit note line amount must be greater than zero.");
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

  static ensurePostable(status: string): void {
  if (status !== "VALIDATED") {
    throw new Error(
      "Only validated credit notes can be posted.",
    );
  }
}

static ensureDraft(status: string): void {
  if (status !== "DRAFT") {
    throw new Error(
      "Only draft credit notes can be validated.",
    );
  }
}

  static ensureCancellable(status: string): void {
    if (status === "CANCELLED") {
      throw new Error("Credit note is already cancelled.");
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

  private static validateCreditNoteDate(creditNoteDate: string): void {
    if (!creditNoteDate || !String(creditNoteDate).trim()) {
      throw new Error("Credit note date is required.");
    }

    if (Number.isNaN(Date.parse(creditNoteDate))) {
      throw new Error("Credit note date is invalid.");
    }
  }

  private static validateCreditNoteType(creditNoteType: CreditNoteType): void {
    if (creditNoteType !== "CUSTOMER" && creditNoteType !== "VENDOR") {
      throw new Error("Credit note type must be CUSTOMER or VENDOR.");
    }
  }

  private static validateCreditAccount(creditAccountId: string): void {
    if (!creditAccountId || !String(creditAccountId).trim()) {
      throw new Error("Credit account is required.");
    }
  }
}