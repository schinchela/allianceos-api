export type OutstandingStatus =
  | "OPEN"
  | "PARTIALLY_SETTLED"
  | "SETTLED"
  | "OVERPAID"
  | "WRITTEN_OFF";

export interface DocumentOutstanding {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;

  documentType: string;
  documentId: string;
  documentLineId?: string | null;

  documentNumber?: string | null;
  documentDate?: string | null;
  dueDate?: string | null;
  referenceNumber?: string | null;

  partyId?: string | null;
  accountId?: string | null;
  currencyCode?: string | null;

  originalAmount: number;
  allocatedAmount: number;
  outstandingAmount: number;

  outstandingStatus: OutstandingStatus;

  lastAllocationId?: string | null;
  lastAllocationAt?: string | null;

  ageBucket?: string | null;

  metadata?: Record<string, unknown>;

  createdAt: string;
  createdBy?: string | null;

  updatedAt: string;
  updatedBy?: string | null;
}

export interface InitializeOutstandingInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;

  documentType: string;
  documentId: string;
  documentLineId?: string | null;

  documentNumber?: string | null;
  documentDate?: string | null;
  dueDate?: string | null;
  referenceNumber?: string | null;

  partyId?: string | null;
  accountId?: string | null;
  currencyCode?: string | null;

  originalAmount: number;

  metadata?: Record<string, unknown>;
}

export interface UpdateOutstandingBalancesInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  documentType: string;
  documentId: string;
  documentLineId?: string | null;

  allocatedAmount: number;
  outstandingAmount: number;
  outstandingStatus: OutstandingStatus;

  lastAllocationId?: string | null;
  lastAllocationAt?: string | null;

  updatedBy?: string | null;
}

export interface UpdateOutstandingAgeBucketInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  documentType: string;
  documentId: string;
  documentLineId?: string | null;

  ageBucket: string;
  updatedBy?: string | null;
}