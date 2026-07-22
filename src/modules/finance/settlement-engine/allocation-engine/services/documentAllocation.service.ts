import {
  DocumentAllocationRules,
} from "../business-rules";

import type {
  CreateDocumentAllocationInput,
  DocumentAllocation,
  ReverseDocumentAllocationInput,
} from "../entities";

import {
  DocumentAllocationRepository,
} from "../repositories";

import {
  DocumentOutstandingRepository,
  DocumentOutstandingService,
} from "../../outstanding-engine";

export class DocumentAllocationService {
  private readonly outstandingService: DocumentOutstandingService;

  constructor(
    private readonly repository: DocumentAllocationRepository,
  ) {
    this.outstandingService =
      new DocumentOutstandingService(
        new DocumentOutstandingRepository(
          this.repository.getDatabase(),
        ),
      );
  }

  async create(
    input: CreateDocumentAllocationInput,
    userId?: string | null,
  ): Promise<DocumentAllocation> {
    DocumentAllocationRules.validateCreate(input);

    const allocation =
      await this.repository.create(input, userId);

    await this.applyAllocationToOutstanding(
      allocation,
      userId,
    );

    return allocation;
  }

  async reverse(
    input: ReverseDocumentAllocationInput,
    userId?: string | null,
  ): Promise<DocumentAllocation> {
    const allocation =
      await this.repository.findById(input);

    if (!allocation) {
      throw new Error("Document allocation not found.");
    }

    DocumentAllocationRules.ensureReversible(allocation);

    const reversal =
      await this.repository.reverse(
        input,
        allocation,
        userId,
      );

    await this.reverseAllocationFromOutstanding(
      allocation,
      reversal,
      userId,
    );

    return reversal;
  }

  async listBySettlement(
    settlementId: string,
  ): Promise<DocumentAllocation[]> {
    return this.repository.listBySettlement(
      settlementId,
    );
  }

  async listBySourceDocument(params: {
    sourceDocumentType: string;
    sourceDocumentId: string;
  }): Promise<DocumentAllocation[]> {
    return this.repository.listBySourceDocument(params);
  }

  async listByTargetDocument(params: {
    targetDocumentType: string;
    targetDocumentId: string;
  }): Promise<DocumentAllocation[]> {
    return this.repository.listByTargetDocument(params);
  }

  private async applyAllocationToOutstanding(
    allocation: DocumentAllocation,
    userId?: string | null,
  ): Promise<void> {
    await this.outstandingService.applyAllocation({
      tenantId: allocation.tenantId,
      financeTenantId: allocation.financeTenantId,
      organizationId: allocation.organizationId,

      documentType: allocation.sourceDocumentType,
      documentId: allocation.sourceDocumentId,
      documentLineId:
        allocation.sourceDocumentLineId ?? null,

      allocationId: allocation.id,
      allocatedAmountDelta:
        allocation.allocatedAmount,
      allocationAt: allocation.createdAt,
      userId: userId ?? null,
    });

    await this.outstandingService.applyAllocation({
      tenantId: allocation.tenantId,
      financeTenantId: allocation.financeTenantId,
      organizationId: allocation.organizationId,

      documentType: allocation.targetDocumentType,
      documentId: allocation.targetDocumentId,
      documentLineId:
        allocation.targetDocumentLineId ?? null,

      allocationId: allocation.id,
      allocatedAmountDelta:
        allocation.allocatedAmount,
      allocationAt: allocation.createdAt,
      userId: userId ?? null,
    });
  }

  private async reverseAllocationFromOutstanding(
    original: DocumentAllocation,
    reversal: DocumentAllocation,
    userId?: string | null,
  ): Promise<void> {
    await this.outstandingService.reverseAllocation({
      tenantId: original.tenantId,
      financeTenantId: original.financeTenantId,
      organizationId: original.organizationId,

      documentType: original.sourceDocumentType,
      documentId: original.sourceDocumentId,
      documentLineId:
        original.sourceDocumentLineId ?? null,

      allocationId: reversal.id,
      reversedAmount: original.allocatedAmount,
      allocationAt: reversal.createdAt,
      userId: userId ?? null,
    });

    await this.outstandingService.reverseAllocation({
      tenantId: original.tenantId,
      financeTenantId: original.financeTenantId,
      organizationId: original.organizationId,

      documentType: original.targetDocumentType,
      documentId: original.targetDocumentId,
      documentLineId:
        original.targetDocumentLineId ?? null,

      allocationId: reversal.id,
      reversedAmount: original.allocatedAmount,
      allocationAt: reversal.createdAt,
      userId: userId ?? null,
    });
  }
}