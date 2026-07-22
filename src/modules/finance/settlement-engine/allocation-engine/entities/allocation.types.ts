export type DocumentAllocationType =
  | "PAYMENT"
  | "RECEIPT"
  | "ADVANCE"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE"
  | "OPENING_BALANCE"
  | "MANUAL"
  | "SYSTEM";

export type DocumentAllocationStatus =
  | "ACTIVE"
  | "REVERSED"
  | "VOID";

export interface DocumentAllocation {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;

  settlementId?: string | null;

  allocationSequence: number;

  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceDocumentLineId?: string | null;

  targetDocumentType: string;
  targetDocumentId: string;
  targetDocumentLineId?: string | null;

  allocationType: DocumentAllocationType;
  allocatedAmount: number;

  sourceBalanceBefore: number;
  sourceBalanceAfter: number;

  targetBalanceBefore: number;
  targetBalanceAfter: number;

  allocationReference?: string | null;

  allocationStatus: DocumentAllocationStatus;

  reversalOfAllocationId?: string | null;

  metadata?: Record<string, unknown>;

  createdAt: string;
  createdBy?: string | null;
  updatedAt: string;
  updatedBy?: string | null;
}

export interface CreateDocumentAllocationInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;

  settlementId?: string | null;

  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceDocumentLineId?: string | null;

  targetDocumentType: string;
  targetDocumentId: string;
  targetDocumentLineId?: string | null;

  allocationType: DocumentAllocationType;
  allocatedAmount: number;

  sourceBalanceBefore: number;
  targetBalanceBefore: number;

  allocationReference?: string | null;

  metadata?: Record<string, unknown>;
}

export interface ReverseDocumentAllocationInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  allocationId: string;
  reason?: string | null;
  metadata?: Record<string, unknown>;
}