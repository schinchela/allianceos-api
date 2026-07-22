import type {
  CreateSalesQuotationInput,
  CreateSalesQuotationLineInput,
} from "../entities";

export class SalesQuotationValidator {
  static validateCreate(input: CreateSalesQuotationInput): string[] {
    const errors: string[] = [];

    if (!input.tenantId) errors.push("tenantId is required.");
    if (!input.financeTenantId) errors.push("financeTenantId is required.");
    if (!input.organizationId) errors.push("organizationId is required.");
    if (!input.financialYearId) errors.push("financialYearId is required.");

    if (!input.customerId) {
      errors.push("customerId is required.");
    }

    if (!input.quotationDate) {
      errors.push("quotationDate is required.");
    }

    if (!input.lines || input.lines.length === 0) {
      errors.push("At least one quotation line is required.");
    } else {
      input.lines.forEach((line, index) => {
        errors.push(...this.validateLine(line, index));
      });
    }

    return errors;
  }

  private static validateLine(
    line: CreateSalesQuotationLineInput,
    index: number
  ): string[] {
    const errors: string[] = [];
    const row = index + 1;

    if (!line.description?.trim()) {
      errors.push(`Line ${row}: description is required.`);
    }

    if (line.quantity <= 0) {
      errors.push(`Line ${row}: quantity must be greater than zero.`);
    }

    if (line.rate < 0) {
      errors.push(`Line ${row}: rate cannot be negative.`);
    }

    return errors;
  }
}