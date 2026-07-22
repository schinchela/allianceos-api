export type LedgerEntrySide = "DEBIT" | "CREDIT";

export interface LedgerEntry {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  postingRequestId: string;

  accountId: string;
  partyId: string | null;

  financialYearId: string;
  accountingPeriodId: string | null;

  transactionDate: string;

  referenceNumber: string | null;
  narration: string | null;

  debit: number;
  credit: number;

  runningBalance: number;

  reversedEntryId: string | null;
  isReversal: boolean;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string | null;
  updatedBy: string | null;

  deletedAt: string | null;
  deletedBy: string | null;

  version: number;
}

export interface LedgerDailyBalance {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  accountId: string;
  balanceDate: string;

  totalDebit: number;
  totalCredit: number;
  closingBalance: number;

  createdAt: string;
  updatedAt: string | null;

  version: number;
}

export interface LedgerEvent {
  id: string;

  ledgerEntryId: string;

  eventName: string;

  eventPayload: string | null;

  occurredAt: string;

  occurredBy: string | null;
}

export interface CreateLedgerEntryInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  postingRequestId: string;

  accountId: string;
  partyId: string | null;

  financialYearId: string;
  accountingPeriodId: string | null;

  transactionDate: string;

  referenceNumber: string | null;
  narration: string | null;

  debit: number;
  credit: number;

  createdBy: string | null;
}

export interface LedgerAccountBalance {
  accountId: string;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}

export interface LedgerQueryParams {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  accountId?: string;
  partyId?: string;
  postingRequestId?: string;

  fromDate?: string;
  toDate?: string;
}