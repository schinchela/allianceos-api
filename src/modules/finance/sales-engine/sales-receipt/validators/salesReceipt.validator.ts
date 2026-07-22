import type {
  CreateSalesReceiptInput,
  CreateSalesReceiptLineInput,
} from "../entities";

export class SalesReceiptValidator {
  static validateCreate(input: CreateSalesReceiptInput): string[] {
    const errors: string[] = [];

    if (!input.tenantId) errors.push("tenantId is required.");
    if (!input.financeTenantId) errors.push("financeTenantId is required.");
    if (!input.organizationId) errors.push("organizationId is required.");
    if (!input.financialYearId) errors.push("financialYearId is required.");

    if (!input.receiptDate) errors.push("receiptDate is required.");
    if (!input.customerId) errors.push("customerId is required.");
    if (!input.bankAccountId) errors.push("bankAccountId is required.");
    if (!input.paymentMode) errors.push("paymentMode is required.");

    if (!input.lines || input.lines.length === 0) {
      errors.push("At least one receipt allocation line is required.");
    } else {
      input.lines.forEach((line, index) => {
        errors.push(...this.validateLine(line, index));
      });
    }

    return errors;
  }

  private static validateLine(
    line: CreateSalesReceiptLineInput,
    index: number
  ): string[] {
    const errors: string[] = [];
    const row = index + 1;

    if (!line.obligationId) {
      errors.push(`Line ${row}: obligationId is required.`);
    }

    if (line.receiptAmount <= 0) {
      errors.push(`Line ${row}: receiptAmount must be greater than zero.`);
    }

    return errors;
  }
}