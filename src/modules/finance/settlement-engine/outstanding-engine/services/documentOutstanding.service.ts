import {
  DocumentOutstandingRules,
} from "../business-rules";

import {
  DocumentOutstandingAgeingRules,
} from "../business-rules";

import type {
  DocumentOutstanding,
  InitializeOutstandingInput,
} from "../entities";

import {
  DocumentOutstandingRepository,
} from "../repositories";

export class DocumentOutstandingService {
  constructor(
    private readonly repository: DocumentOutstandingRepository,
  ) {}

  async initialize(
    input: InitializeOutstandingInput,
    userId?: string | null,
  ): Promise<DocumentOutstanding> {
    DocumentOutstandingRules.validateInitialize(input);

    return this.repository.initialize(input, userId);
  }

  async find(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    documentType: string;
    documentId: string;
    documentLineId?: string | null;
  }): Promise<DocumentOutstanding | null> {
    return this.repository.find(params);
  }

  async listOpen(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    partyId?: string | null;
    accountId?: string | null;
  }): Promise<DocumentOutstanding[]> {
    return this.repository.listOpen(params);
  }

  async listByParty(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    partyId: string;
  }): Promise<DocumentOutstanding[]> {
    return this.repository.listByParty(params);
  }

  async listByAccount(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    accountId: string;
  }): Promise<DocumentOutstanding[]> {
    return this.repository.listByAccount(params);
  }

  async applyAllocation(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;

    documentType: string;
    documentId: string;
    documentLineId?: string | null;

    allocationId: string;
    allocatedAmountDelta: number;
    allocationAt?: string | null;

    userId?: string | null;
  }): Promise<DocumentOutstanding> {
    const current = await this.repository.find({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      documentType: params.documentType,
      documentId: params.documentId,
      documentLineId: params.documentLineId ?? null,
    });

    if (!current) {
      throw new Error(
        "Outstanding record not found for document.",
      );
    }

    const allocatedAmount =
      current.allocatedAmount +
      params.allocatedAmountDelta;

    const outstandingAmount =
      current.originalAmount -
      allocatedAmount;

    DocumentOutstandingRules.validateBalanceUpdate({
      originalAmount: current.originalAmount,
      allocatedAmount,
      outstandingAmount,
    });

    const outstandingStatus =
      DocumentOutstandingRules.statusForBalance({
        originalAmount: current.originalAmount,
        allocatedAmount,
        outstandingAmount,
      });

    await this.repository.updateBalances({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      documentType: params.documentType,
      documentId: params.documentId,
      documentLineId: params.documentLineId ?? null,
      allocatedAmount,
      outstandingAmount,
      outstandingStatus,
      lastAllocationId: params.allocationId,
      lastAllocationAt:
        params.allocationAt ?? new Date().toISOString(),
      updatedBy: params.userId ?? null,
    });

    const updated = await this.repository.find({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      documentType: params.documentType,
      documentId: params.documentId,
      documentLineId: params.documentLineId ?? null,
    });

    if (!updated) {
      throw new Error(
        "Outstanding record not found after balance update.",
      );
    }

    return updated;
  }

  async reverseAllocation(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;

    documentType: string;
    documentId: string;
    documentLineId?: string | null;

    allocationId: string;
    reversedAmount: number;
    allocationAt?: string | null;

    userId?: string | null;
  }): Promise<DocumentOutstanding> {
    return this.applyAllocation({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      documentType: params.documentType,
      documentId: params.documentId,
      documentLineId: params.documentLineId ?? null,
      allocationId: params.allocationId,
      allocatedAmountDelta: -Math.abs(params.reversedAmount),
      allocationAt: params.allocationAt ?? null,
      userId: params.userId ?? null,
    });
  }

      async recalculateAgeBuckets(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    asOfDate: string;
    partyId?: string | null;
    accountId?: string | null;
    userId?: string | null;
  }): Promise<DocumentOutstanding[]> {
    const rows = await this.repository.listOpen({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      partyId: params.partyId ?? null,
      accountId: params.accountId ?? null,
    });

    for (const row of rows) {
      const ageBucket =
        DocumentOutstandingAgeingRules.calculateAgeBucket({
          dueDate: row.dueDate,
          documentDate: row.documentDate,
          asOfDate: params.asOfDate,
        });

      await this.repository.updateAgeBucket({
        tenantId: row.tenantId,
        financeTenantId: row.financeTenantId,
        organizationId: row.organizationId,
        documentType: row.documentType,
        documentId: row.documentId,
        documentLineId: row.documentLineId ?? null,
        ageBucket,
        updatedBy: params.userId ?? null,
      });
    }

    return this.repository.listOpen({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      partyId: params.partyId ?? null,
      accountId: params.accountId ?? null,
    });
  }
}