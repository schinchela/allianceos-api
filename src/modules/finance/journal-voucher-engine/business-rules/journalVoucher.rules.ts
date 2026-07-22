import type {
  CreateJournalVoucherInput,
  JournalVoucherLineInput,
  JournalVoucherValidationResult,
  UpdateJournalVoucherInput,
} from "../entities";

export class JournalVoucherRules {
  static validateCreate(input: CreateJournalVoucherInput): void {
    this.validateOrganization(input.organizationId);
    this.validateFinancialYear(input.financialYearId);
    this.validateVoucherDate(input.voucherDate);
    this.validateLines(input.lines);
  }

  static validateUpdate(input: UpdateJournalVoucherInput): void {
    if (input.voucherDate !== undefined) {
      this.validateVoucherDate(input.voucherDate);
    }

    if (input.lines !== undefined) {
      this.validateLines(input.lines);
    }
  }

  static validateLines(lines: JournalVoucherLineInput[]): void {
    if (!Array.isArray(lines) || lines.length < 2) {
      throw new Error("Journal voucher must contain at least two lines.");
    }

    for (const line of lines) {
      this.validateLine(line);
    }

    const result = this.calculateValidation(lines);

    if (!result.isValid) {
      throw new Error(
        `Journal voucher is not balanced. Debit: ${result.totalDebit}, Credit: ${result.totalCredit}, Difference: ${result.difference}.`,
      );
    }
  }

  static validateLine(line: JournalVoucherLineInput): void {
    if (!line.accountId || !String(line.accountId).trim()) {
      throw new Error("Journal voucher line account is required.");
    }

    if (line.lineType !== "DEBIT" && line.lineType !== "CREDIT") {
      throw new Error("Journal voucher line type must be DEBIT or CREDIT.");
    }

    const amount = Number(line.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Journal voucher line amount must be greater than zero.");
    }
  }

  static calculateValidation(
    lines: JournalVoucherLineInput[],
  ): JournalVoucherValidationResult {
    const errors: string[] = [];

    let totalDebit = 0;
    let totalCredit = 0;

    for (const line of lines || []) {
      const amount = Number(line.amount || 0);

      if (line.lineType === "DEBIT") {
        totalDebit += amount;
      }

      if (line.lineType === "CREDIT") {
        totalCredit += amount;
      }
    }

    const difference = Number((totalDebit - totalCredit).toFixed(2));

    if (lines.length < 2) {
      errors.push("Journal voucher must contain at least two lines.");
    }

    if (totalDebit <= 0) {
      errors.push("Journal voucher must contain debit lines.");
    }

    if (totalCredit <= 0) {
      errors.push("Journal voucher must contain credit lines.");
    }

    if (Math.abs(difference) > 0.005) {
      errors.push("Journal voucher total debit and total credit must match.");
    }

    return {
      isValid: errors.length === 0,
      totalDebit,
      totalCredit,
      difference,
      errors,
    };
  }

  static ensureDraft(status: string): void {
    if (status !== "DRAFT") {
      throw new Error("Only draft journal vouchers can be modified.");
    }
  }

  static ensurePostable(status: string): void {
  if (status !== "VALIDATED") {
    throw new Error(
      "Only validated journal vouchers can be posted.",
    );
  }
}

  static ensureCancellable(status: string): void {
    if (status !== "DRAFT" && status !== "VALIDATED") {
      throw new Error(
        "Only draft or validated journal vouchers can be cancelled.",
      );
    }
  }

  static ensureReversible(status: string): void {
    if (status !== "POSTED") {
      throw new Error(
        "Only posted journal vouchers can be reversed.",
      );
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

  private static validateVoucherDate(voucherDate: string): void {
    if (!voucherDate || !String(voucherDate).trim()) {
      throw new Error("Voucher date is required.");
    }

    if (Number.isNaN(Date.parse(voucherDate))) {
      throw new Error("Voucher date is invalid.");
    }
  }
}