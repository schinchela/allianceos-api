import type {
  CreateGoodsReceiptInput,
  CreateGoodsReceiptLineInput,
} from "../entities";

export class GoodsReceiptValidator {
  static validateCreate(input: CreateGoodsReceiptInput): string[] {
    const errors: string[] = [];

    if (!input.tenantId) errors.push("tenantId is required.");
    if (!input.financeTenantId) errors.push("financeTenantId is required.");
    if (!input.organizationId) errors.push("organizationId is required.");
    if (!input.financialYearId) errors.push("financialYearId is required.");
    if (!input.grnDate) errors.push("grnDate is required.");
    if (!input.purchaseOrderId) errors.push("purchaseOrderId is required.");

    if (!input.lines || input.lines.length === 0) {
      errors.push("At least one GRN line is required.");
    } else {
      input.lines.forEach((line, index) => {
        errors.push(...this.validateLine(line, index));
      });
    }

    return errors;
  }

  private static validateLine(
    line: CreateGoodsReceiptLineInput,
    index: number
  ): string[] {
    const errors: string[] = [];
    const row = index + 1;

    if (!line.purchaseOrderLineId) {
      errors.push(`Line ${row}: purchaseOrderLineId is required.`);
    }

    if (line.quantityReceived <= 0) {
      errors.push(`Line ${row}: quantityReceived must be greater than zero.`);
    }

    return errors;
  }
}