import type {
  CreatePurchaseRequestInput,
  CreatePurchaseRequestLineInput,
  UpdatePurchaseRequestInput,
} from "../entities";

export class PurchaseRequestValidator {
  static validateCreate(
    input: CreatePurchaseRequestInput
  ): string[] {
    return this.validateCommon(input);
  }

  static validateUpdate(
    input: UpdatePurchaseRequestInput
  ): string[] {
    const errors = this.validateCommon(input);

    if (!input.purchaseRequestId) {
      errors.push("purchaseRequestId is required.");
    }

    return errors;
  }

  private static validateCommon(input: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string;
    requestDate: string;
    lines: CreatePurchaseRequestLineInput[];
  }): string[] {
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

    if (!input.requestDate) {
      errors.push("requestDate is required.");
    }

    if (!input.lines || input.lines.length === 0) {
      errors.push("At least one Purchase Request line is required.");
    } else {
      input.lines.forEach((line, index) => {
        errors.push(...this.validateLine(line, index));
      });
    }

    return errors;
  }

  private static validateLine(
    line: CreatePurchaseRequestLineInput,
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

    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      errors.push(`Line ${row}: quantity must be greater than zero.`);
    }

    if (
      !Number.isFinite(line.estimatedRate) ||
      line.estimatedRate < 0
    ) {
      errors.push(`Line ${row}: estimatedRate cannot be negative.`);
    }

    return errors;
  }
}
