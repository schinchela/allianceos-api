import type {
  CreatePurchaseOrderInput,
  CreatePurchaseOrderLineInput,
} from "../entities";

export class PurchaseOrderValidator {
  static validateCreate(input: CreatePurchaseOrderInput): string[] {
    const errors: string[] = [];

    if (!input.tenantId) errors.push("tenantId is required.");
    if (!input.financeTenantId) errors.push("financeTenantId is required.");
    if (!input.organizationId) errors.push("organizationId is required.");
    if (!input.financialYearId) errors.push("financialYearId is required.");

    if (!input.purchaseOrderDate) {
      errors.push("purchaseOrderDate is required.");
    }

    if (!input.vendorId) {
      errors.push("vendorId is required.");
    }

    if (!input.lines || input.lines.length === 0) {
      errors.push("At least one purchase order line is required.");
    } else {
      input.lines.forEach((line, index) => {
        errors.push(...this.validateLine(line, index));
      });
    }

    return errors;
  }

  private static validateLine(
    line: CreatePurchaseOrderLineInput,
    index: number
  ): string[] {
    const errors: string[] = [];
    const row = index + 1;

    if (!line.itemType) {
      errors.push(`Line ${row}: itemType is required.`);
    }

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