import type {
  ContraTransferMode,
  ContraVoucherValidationResult,
  CreateContraVoucherInput,
  UpdateContraVoucherInput,
} from "../entities";

const TRANSFER_MODES: ContraTransferMode[] = [
  "CASH_TO_BANK",
  "BANK_TO_CASH",
  "BANK_TO_BANK",
  "CASH_TO_CASH",
];

export class ContraVoucherRules {
  static validateCreate(input: CreateContraVoucherInput): void {
    this.validateOrganization(input.organizationId);
    this.validateFinancialYear(input.financialYearId);
    this.validateVoucherDate(input.voucherDate);
    this.validateAccounts(input.fromAccountId, input.toAccountId);
    this.validateTransferMode(input.transferMode);
    this.validateAmount(input.amount);
  }

  static validateUpdate(input: UpdateContraVoucherInput): void {
    if (input.organizationId !== undefined) {
      this.validateOrganization(input.organizationId);
    }

    if (input.financialYearId !== undefined) {
      this.validateFinancialYear(input.financialYearId);
    }

    if (input.voucherDate !== undefined) {
      this.validateVoucherDate(input.voucherDate);
    }

    if (
      input.fromAccountId !== undefined ||
      input.toAccountId !== undefined
    ) {
      if (input.fromAccountId && input.toAccountId) {
        this.validateAccounts(input.fromAccountId, input.toAccountId);
      }
    }

    if (input.transferMode !== undefined) {
      this.validateTransferMode(input.transferMode);
    }

    if (input.amount !== undefined) {
      this.validateAmount(input.amount);
    }
  }

  static calculateValidation(input: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
  }): ContraVoucherValidationResult {
    const errors: string[] = [];

    if (!input.fromAccountId || !String(input.fromAccountId).trim()) {
      errors.push("From account is required.");
    }

    if (!input.toAccountId || !String(input.toAccountId).trim()) {
      errors.push("To account is required.");
    }

    if (
      input.fromAccountId &&
      input.toAccountId &&
      input.fromAccountId === input.toAccountId
    ) {
      errors.push("From account and to account cannot be same.");
    }

    const amount = Number(input.amount || 0);

    if (!Number.isFinite(amount) || amount <= 0) {
      errors.push("Contra voucher amount must be greater than zero.");
    }

    return {
      amount: Number.isFinite(amount) ? amount : 0,
      isValid: errors.length === 0,
      errors,
    };
  }

  static ensureDraft(status: string): void {
    if (status !== "DRAFT") {
      throw new Error("Only draft contra vouchers can be modified.");
    }
  }

  static ensurePostable(status: string): void {
  if (status !== "VALIDATED") {
    throw new Error(
      "Only validated contra vouchers can be posted.",
    );
  }
}

  static ensureCancellable(status: string): void {
    if (status === "CANCELLED") {
      throw new Error("Contra voucher is already cancelled.");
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

  private static validateAccounts(
    fromAccountId: string,
    toAccountId: string,
  ): void {
    if (!fromAccountId || !String(fromAccountId).trim()) {
      throw new Error("From account is required.");
    }

    if (!toAccountId || !String(toAccountId).trim()) {
      throw new Error("To account is required.");
    }

    if (fromAccountId === toAccountId) {
      throw new Error("From account and to account cannot be same.");
    }
  }

  private static validateTransferMode(mode: ContraTransferMode): void {
    if (!TRANSFER_MODES.includes(mode)) {
      throw new Error("Invalid transfer mode.");
    }
  }

  private static validateAmount(amount: number): void {
    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      throw new Error("Contra voucher amount must be greater than zero.");
    }
  }
}