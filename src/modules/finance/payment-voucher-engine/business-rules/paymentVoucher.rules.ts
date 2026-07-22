import type {
  CreatePaymentVoucherInput,
  CreatePaymentVoucherLineInput,
  PaymentMode,
  PaymentVoucherValidationResult,
  UpdatePaymentVoucherInput,
} from "../entities";

const BANK_PAYMENT_MODES: PaymentMode[] = [
  "BANK",
  "CHEQUE",
  "UPI",
  "CARD",
  "NEFT",
  "RTGS",
  "IMPS",
];

export class PaymentVoucherRules {
  static validateCreate(input: CreatePaymentVoucherInput): void {
    this.validateOrganization(input.organizationId);
    this.validateFinancialYear(input.financialYearId);
    this.validateVoucherDate(input.voucherDate);
    this.validatePaymentMode(input.paymentMode);
    this.validatePaymentAccount(input.paymentAccountId);
    this.validateInstrumentDetails(input);
    this.validateLines(input.lines);
  }

  static validateUpdate(input: UpdatePaymentVoucherInput): void {
    if (input.organizationId !== undefined) {
      this.validateOrganization(input.organizationId);
    }

    if (input.financialYearId !== undefined) {
      this.validateFinancialYear(input.financialYearId);
    }

    if (input.voucherDate !== undefined) {
      this.validateVoucherDate(input.voucherDate);
    }

    if (input.paymentMode !== undefined) {
      this.validatePaymentMode(input.paymentMode);
    }

    if (input.paymentAccountId !== undefined) {
      this.validatePaymentAccount(input.paymentAccountId);
    }

    if (input.lines !== undefined) {
      this.validateLines(input.lines);
    }
  }

  static validateLines(lines: CreatePaymentVoucherLineInput[]): void {
    if (!Array.isArray(lines) || lines.length === 0) {
      throw new Error("Payment voucher must contain at least one line.");
    }

    for (const line of lines) {
      this.validateLine(line);
    }
  }

  static validateLine(line: CreatePaymentVoucherLineInput): void {
    if (!line.expenseAccountId || !String(line.expenseAccountId).trim()) {
      throw new Error("Expense account is required.");
    }

    const amount = Number(line.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Payment voucher line amount must be greater than zero.");
    }
  }

  static calculateValidation(
    lines: CreatePaymentVoucherLineInput[],
  ): PaymentVoucherValidationResult {
    const errors: string[] = [];

    if (!Array.isArray(lines) || lines.length === 0) {
      errors.push("Payment voucher must contain at least one line.");
    }

    let totalAmount = 0;

    for (const line of lines || []) {
      if (!line.expenseAccountId || !String(line.expenseAccountId).trim()) {
        errors.push("Expense account is required.");
      }

      const amount = Number(line.amount || 0);

      if (!Number.isFinite(amount) || amount <= 0) {
        errors.push("Payment voucher line amount must be greater than zero.");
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
      throw new Error("Only draft payment vouchers can be modified.");
    }
  }

  static ensurePostable(status: string): void {
  if (status !== "VALIDATED") {
    throw new Error(
      "Only validated payment vouchers can be posted.",
    );
  }
}

  static ensureCancellable(status: string): void {
    if (status === "CANCELLED") {
      throw new Error("Payment voucher is already cancelled.");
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

  private static validatePaymentMode(paymentMode: PaymentMode): void {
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
      ].includes(paymentMode)
    ) {
      throw new Error("Invalid payment mode.");
    }
  }

  private static validatePaymentAccount(paymentAccountId: string): void {
    if (!paymentAccountId || !String(paymentAccountId).trim()) {
      throw new Error("Payment account is required.");
    }
  }

  private static validateInstrumentDetails(
    input: Pick<
      CreatePaymentVoucherInput,
      | "paymentMode"
      | "instrumentNumber"
      | "instrumentDate"
      | "bankReferenceNumber"
    >,
  ): void {
    if (input.paymentMode === "CHEQUE") {
      if (!input.instrumentNumber || !String(input.instrumentNumber).trim()) {
        throw new Error("Cheque number is required for cheque payments.");
      }

      if (!input.instrumentDate || !String(input.instrumentDate).trim()) {
        throw new Error("Cheque date is required for cheque payments.");
      }
    }

    if (
      BANK_PAYMENT_MODES.includes(input.paymentMode) &&
      input.paymentMode !== "CHEQUE"
    ) {
      if (
        !input.bankReferenceNumber ||
        !String(input.bankReferenceNumber).trim()
      ) {
        throw new Error(
          "Bank reference number is required for bank and digital payments.",
        );
      }
    }
  }
}