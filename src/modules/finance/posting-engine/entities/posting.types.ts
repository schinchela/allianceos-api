export type PostingStatus =
  | "DRAFT"
  | "VALIDATED"
  | "POSTED"
  | "FAILED"
  | "REVERSED"
  | "CANCELLED";

export type PostingSourceEngine =
  | "FINANCE"
  | "INVENTORY"
  | "CRM"
  | "MEMBERSHIP"
  | "HRM"
  | "PAYROLL"
  | "ASSETS"
  | "BANKING"
  | "PROJECTS"
  | "PROCUREMENT"
  | "CUSTOM";

export type PostingSourceType =
  | "JOURNAL"
  | "OPENING_BALANCE"
  | "SALES_INVOICE"
  | "PURCHASE_INVOICE"
  | "TAX_DEBIT_NOTE"
  | "TAX_CREDIT_NOTE"
  | "PAYMENT"
  | "RECEIPT"
  | "PAYROLL"
  | "MEMBERSHIP_RECEIPT"
  | "ASSET_ACQUISITION"
  | "ASSET_DISPOSAL"
  | "STOCK_MOVEMENT"
  | "BANK_TRANSACTION"
  | "MANUAL";

export interface PostingTotals {
  totalDebit: number;
  totalCredit: number;
  difference: number;
}

export interface PostingRequest {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  sourceEngine: PostingSourceEngine;
  sourceType: PostingSourceType;
  sourceId: string;

  postingDate: string;
  financialYearId: string;
  accountingPeriodId: string | null;

  referenceNumber: string | null;
  narration: string | null;

  status: PostingStatus;

  totalDebit: number;
  totalCredit: number;
  difference: number;

  failureReason: string | null;

  validatedAt: string | null;
  validatedBy: string | null;

  postedAt: string | null;
  postedBy: string | null;

  reversedAt: string | null;
  reversedBy: string | null;
  reversalReason: string | null;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string | null;
  updatedBy: string | null;

  deletedAt: string | null;
  deletedBy: string | null;

  version: number;
}

export interface PostingLine {
  id: string;
  postingRequestId: string;
  accountId: string;
  partyId: string | null;
  debit: number;
  credit: number;
  lineNarration: string | null;
  sourceLineId: string | null;
  sequenceNumber: number;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
  version: number;
}

export interface PostingEvent {
  id: string;
  postingRequestId: string;
  eventName: string;
  eventPayload: string | null;
  occurredAt: string;
  occurredBy: string | null;
}