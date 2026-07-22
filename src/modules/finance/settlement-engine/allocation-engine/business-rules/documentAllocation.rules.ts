import type {
  CreateDocumentAllocationInput,
  DocumentAllocation,
} from "../entities";

export class DocumentAllocationRules {
  static validateCreate(
    input: CreateDocumentAllocationInput,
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

    if (!input.sourceDocumentType) {
      throw new Error("sourceDocumentType is required.");
    }

    if (!input.sourceDocumentId) {
      throw new Error("sourceDocumentId is required.");
    }

    if (!input.targetDocumentType) {
      throw new Error("targetDocumentType is required.");
    }

    if (!input.targetDocumentId) {
      throw new Error("targetDocumentId is required.");
    }

    if (
      !Number.isFinite(input.allocatedAmount) ||
      input.allocatedAmount <= 0
    ) {
      throw new Error("allocatedAmount must be greater than zero.");
    }

    if (
      input.sourceDocumentType === input.targetDocumentType &&
      input.sourceDocumentId === input.targetDocumentId &&
      (input.sourceDocumentLineId ?? "") ===
        (input.targetDocumentLineId ?? "")
    ) {
      throw new Error("Source and target document cannot be the same.");
    }

    if (input.sourceBalanceBefore < input.allocatedAmount) {
      throw new Error(
        "allocatedAmount cannot exceed source balance before allocation.",
      );
    }

    if (input.targetBalanceBefore < input.allocatedAmount) {
      throw new Error(
        "allocatedAmount cannot exceed target balance before allocation.",
      );
    }
  }

  static ensureReversible(
    allocation: DocumentAllocation,
  ): void {
    if (allocation.allocationStatus !== "ACTIVE") {
      throw new Error("Only ACTIVE allocations can be reversed.");
    }

    if (allocation.reversalOfAllocationId) {
      throw new Error("Reversal allocations cannot be reversed directly.");
    }
  }
}