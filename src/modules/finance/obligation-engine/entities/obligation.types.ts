export type ObligationType =
  | "RECEIVABLE"
  | "PAYABLE"
  | "MEMBERSHIP_DUE"
  | "ADVANCE"
  | "DEPOSIT"
  | "LOAN"
  | "REFUND"
  | "RETENTION"
  | "TAX"
  | "CUSTOM";

export type ObligationStatus =
  | "OPEN"
  | "PARTIALLY_SETTLED"
  | "SETTLED"
  | "CANCELLED";

export interface Obligation {
  id: string;
  version: number;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  ownerEngine: string;
  ownerDocumentType: string;
  ownerDocumentId: string;

  sourceEngine: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceDocumentLineId: string | null;

  obligationType: ObligationType;

  partyId: string | null;
  accountId: string | null;

  documentDate: string;
  dueDate: string | null;

  currencyCode: string;
  exchangeRate: number;

  originalAmount: number;
  settledAmount: number;
  outstandingAmount: number;

  status: ObligationStatus;

  metadata: string | null;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string | null;
  updatedBy: string | null;

  closedAt: string | null;
  closedBy: string | null;

  cancelledAt: string | null;
  cancelledBy: string | null;
}

export interface RaiseObligationInput {
  organizationId: string;
  financialYearId: string;

  ownerEngine: string;
  ownerDocumentType: string;
  ownerDocumentId: string;

  sourceEngine: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceDocumentLineId?: string;

  obligationType: ObligationType;

  partyId?: string;
  accountId?: string;

  documentDate: string;
  dueDate?: string;

  currencyCode?: string;
  exchangeRate?: number;

  originalAmount: number;

  metadata?: Record<string, unknown>;
}

export interface AdjustObligationInput {
  organizationId: string;
  financialYearId: string;

  obligationId: string;

  settledAmountDelta: number;

  reason?: string;
  metadata?: Record<string, unknown>;
}

export interface CancelObligationInput {
  organizationId: string;
  financialYearId: string;

  obligationId: string;

  reason: string;
}

export interface ReopenObligationInput {
  organizationId: string;
  financialYearId: string;

  obligationId: string;

  reason: string;
}

export interface ObligationListFilter {
  organizationId: string;
  financialYearId?: string | null;
  ownerDocumentType?: string | null;
  ownerDocumentId?: string | null;
  sourceDocumentType?: string | null;
  sourceDocumentId?: string | null;
  partyId?: string | null;
  accountId?: string | null;
  obligationType?: ObligationType | null;
  status?: ObligationStatus | null;
}