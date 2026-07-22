import type {
  CreateSalesDeliveryInput,
  CreateSalesDeliveryLineInput,
} from "../entities";

export class SalesDeliveryValidator {
  static validateCreate(input: CreateSalesDeliveryInput): string[] {
    const errors: string[] = [];

    if (!input.tenantId) {
      errors.push("tenantId is required.");
    }

    if (!input.financeTenantId) {
      errors.push("financeTenantId is required.");
    }

    if (!input.organizationId) {
      errors.push("organizationId is required.");
    }

    if (!input.financialYearId) {
      errors.push("financialYearId is required.");
    }

    if (!input.salesOrderId) {
      errors.push("salesOrderId is required.");
    }

    if (!input.deliveryDate) {
      errors.push("deliveryDate is required.");
    }

    if (!input.lines || input.lines.length === 0) {
      errors.push("At least one delivery line is required.");
    } else {
      input.lines.forEach((line, index) => {
        errors.push(...this.validateLine(line, index));
      });
    }

    return errors;
  }

  private static validateLine(
    line: CreateSalesDeliveryLineInput,
    index: number
  ): string[] {
    const errors: string[] = [];
    const row = index + 1;

    if (!line.salesOrderLineId) {
      errors.push(`Line ${row}: salesOrderLineId is required.`);
    }

    if (line.quantity <= 0) {
      errors.push(`Line ${row}: quantity must be greater than zero.`);
    }

    return errors;
  }
}