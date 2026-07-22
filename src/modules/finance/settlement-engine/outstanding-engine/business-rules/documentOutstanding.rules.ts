import type {
  InitializeOutstandingInput,
  OutstandingStatus,
} from "../entities";

export class DocumentOutstandingRules {
  static validateInitialize(
    input: InitializeOutstandingInput,
  ): void {
    if (!input.tenantId) {
      throw new Error("tenantId is required.");
    }

    if (!input.financeTenantId) {
      throw new Error("financeTenantId is required.");
    }

    if (!input.organizationId) {
      throw new Error("organizationId is required.");
    }

    if (!input.documentType) {
      throw new Error("documentType is required.");
    }

    if (!input.documentId) {
      throw new Error("documentId is required.");
    }

    if (
      !Number.isFinite(input.originalAmount) ||
      input.originalAmount <= 0
    ) {
      throw new Error("originalAmount must be greater than zero.");
    }
  }

  static statusForBalance(params: {
    originalAmount: number;
    allocatedAmount: number;
    outstandingAmount: number;
  }): OutstandingStatus {
    if (params.outstandingAmount < 0) {
      return "OVERPAID";
    }

    if (params.outstandingAmount === 0) {
      return "SETTLED";
    }

    if (
      params.allocatedAmount > 0 &&
      params.outstandingAmount > 0
    ) {
      return "PARTIALLY_SETTLED";
    }

    return "OPEN";
  }

  static validateBalanceUpdate(params: {
    originalAmount: number;
    allocatedAmount: number;
    outstandingAmount: number;
  }): void {
    if (!Number.isFinite(params.originalAmount)) {
      throw new Error("originalAmount must be a valid number.");
    }

    if (!Number.isFinite(params.allocatedAmount)) {
      throw new Error("allocatedAmount must be a valid number.");
    }

    if (!Number.isFinite(params.outstandingAmount)) {
      throw new Error("outstandingAmount must be a valid number.");
    }

    if (params.allocatedAmount < 0) {
      throw new Error("allocatedAmount cannot be negative.");
    }
  }
}