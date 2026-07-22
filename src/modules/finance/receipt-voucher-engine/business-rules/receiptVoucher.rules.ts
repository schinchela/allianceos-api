import type {
  CreateReceiptVoucherInput,
  CreateReceiptVoucherLineInput,
  ReceiptMode,
  ReceiptVoucherValidationResult,
  UpdateReceiptVoucherInput,
} from "../entities";

const BANK_RECEIPT_MODES: ReceiptMode[] = [
  "BANK",
  "CHEQUE",
  "UPI",
  "CARD",
  "NEFT",
  "RTGS",
  "IMPS",
];

export class ReceiptVoucherRules {
  static validateCreate(input: CreateReceiptVoucherInput): void {
    this.validateOrganization(input.organizationId);
    this.validateFinancialYear(input.financialYearId);
    this.validateVoucherDate(input.voucherDate);
    this.validateReceiptMode(input.receiptMode);
    this.validateReceiptAccount(input.receiptAccountId);
    this.validateInstrumentDetails(input);
    this.validateLines(input.lines);
  }

  static validateUpdate(input: UpdateReceiptVoucherInput): void {
    if (input.organizationId !== undefined) {
      this.validateOrganization(input.organizationId);
    }

    if (input.financialYearId !== undefined) {
      this.validateFinancialYear(input.financialYearId);
    }

    if (input.voucherDate !== undefined) {
      this.validateVoucherDate(input.voucherDate);
    }

    if (input.receiptMode !== undefined) {
      this.validateReceiptMode(input.receiptMode);
    }

    if (input.receiptAccountId !== undefined) {
      this.validateReceiptAccount(input.receiptAccountId);
    }

    if (input.lines !== undefined) {
      this.validateLines(input.lines);
    }
  }

  static validateLines(lines: CreateReceiptVoucherLineInput[]): void {
    if (!Array.isArray(lines) || lines.length === 0) {
      throw new Error("Receipt voucher must contain at least one line.");
    }

    for (const line of lines) {
      this.validateLine(line);
    }
  }

  static validateLine(line: CreateReceiptVoucherLineInput): void {
    if (!line.incomeAccountId || !String(line.incomeAccountId).trim()) {
      throw new Error("Income account is required.");
    }

    const amount = Number(line.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Receipt voucher line amount must be greater than zero.");
    }
  }

  static calculateValidation(
    lines: CreateReceiptVoucherLineInput[],
  ): ReceiptVoucherValidationResult {
    const errors: string[] = [];

    if (!Array.isArray(lines) || lines.length === 0) {
      errors.push("Receipt voucher must contain at least one line.");
    }

    let totalAmount = 0;

    for (const line of lines || []) {
      if (!line.incomeAccountId || !String(line.incomeAccountId).trim()) {
        errors.push("Income account is required.");
      }

      const amount = Number(line.amount || 0);

      if (!Number.isFinite(amount) || amount <= 0) {
        errors.push("Receipt voucher line amount must be greater than zero.");
      }

      totalAmount += Number.isFinite(amount) ? amount : 0;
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
      throw new Error("Only draft receipt vouchers can be modified.");
    }
  }

  static ensurePostable(status: string): void {
  if (status !== "VALIDATED") {
    throw new Error(
      "Only validated receipt vouchers can be posted.",
    );
  }
}

  static ensureCancellable(status: string): void {
    if (status === "CANCELLED") {
      throw new Error("Receipt voucher is already cancelled.");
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

  private static validateReceiptMode(receiptMode: ReceiptMode): void {
    if (
      ![
        "CASH",
        "BANK",
        "CHEQUE",
        "UPI",
        "CARD",
        "NEFT",
        "RTGS",
        "IMPS",
        "OTHER",
      ].includes(receiptMode)
    ) {
      throw new Error("Invalid receipt mode.");
    }
  }

  private static validateReceiptAccount(receiptAccountId: string): void {
    if (!receiptAccountId || !String(receiptAccountId).trim()) {
      throw new Error("Receipt account is required.");
    }
  }

  private static validateInstrumentDetails(
    input: Pick<
      CreateReceiptVoucherInput,
      | "receiptMode"
      | "instrumentNumber"
      | "instrumentDate"
      | "bankReferenceNumber"
    >,
  ): void {
    if (input.receiptMode === "CHEQUE") {
      if (!input.instrumentNumber || !String(input.instrumentNumber).trim()) {
        throw new Error("Cheque number is required for cheque receipts.");
      }

      if (!input.instrumentDate || !String(input.instrumentDate).trim()) {
        throw new Error("Cheque date is required for cheque receipts.");
      }
    }

    if (
      BANK_RECEIPT_MODES.includes(input.receiptMode) &&
      input.receiptMode !== "CHEQUE"
    ) {
      if (
        !input.bankReferenceNumber ||
        !String(input.bankReferenceNumber).trim()
      ) {
        throw new Error(
          "Bank reference number is required for bank and digital receipts.",
        );
      }
    }
  }
}