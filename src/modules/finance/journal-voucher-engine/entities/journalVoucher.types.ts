import type { FinanceReportFilter } from "../../reporting-engine/entities/reporting.types";

export type JournalVoucherStatus =
  | "DRAFT"
  | "VALIDATED"
  | "POSTED"
  | "REVERSED"
  | "CANCELLED";

export type JournalVoucherLineType = "DEBIT" | "CREDIT";

export interface JournalVoucherLineInput {
  accountId: string;
  lineType: JournalVoucherLineType;
  amount: number;
  narration?: string | null;
  partyId?: string | null;
  costCenterId?: string | null;
  projectId?: string | null;
}

export interface CreateJournalVoucherInput {
  organizationId: string;
  financialYearId: string;
  voucherDate: string;
  referenceNumber?: string | null;
  narration?: string | null;
  lines: JournalVoucherLineInput[];
}

export interface UpdateJournalVoucherInput {
  expectedVersion?: number;
  voucherDate?: string;
  referenceNumber?: string | null;
  narration?: string | null;
  lines?: JournalVoucherLineInput[];
}

export interface JournalVoucherLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  journalVoucherId: string;
  lineNumber: number;
  accountId: string;
  lineType: JournalVoucherLineType;
  debit: number;
  credit: number;
  amount: number;
  narration: string | null;
  partyId: string | null;
  costCenterId: string | null;
  projectId: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface JournalVoucher {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  voucherNumber: string | null;
  voucherDate: string;
  referenceNumber: string | null;
  narration: string | null;
  status: JournalVoucherStatus;
  totalDebit: number;
  totalCredit: number;
  difference: number;
  postingRequestId: string | null;
  postedAt: string | null;
  postedBy: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  reversedAt: string | null;
  reversedBy: string | null;
  reversalReason: string | null;
  version: number;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  lines: JournalVoucherLine[];
}

export interface JournalVoucherListItem {
  id: string;
  organizationId: string;
  financialYearId: string;
  voucherNumber: string | null;
  voucherDate: string;
  referenceNumber: string | null;
  narration: string | null;
  status: JournalVoucherStatus;
  totalDebit: number;
  totalCredit: number;
  difference: number;
  postingRequestId: string | null;
  reversedAt: string | null;
  reversalReason: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface JournalVoucherListFilter extends FinanceReportFilter {
  status?: JournalVoucherStatus | null;
}

export interface JournalVoucherValidationResult {
  isValid: boolean;
  totalDebit: number;
  totalCredit: number;
  difference: number;
  errors: string[];
}

export interface PostJournalVoucherInput {
  postingDate?: string | null;
  narration?: string | null;
}

export interface CancelJournalVoucherInput {
  reason: string;
}

export interface ReverseJournalVoucherInput {
  reason: string;
  idempotencyKey?: string | null;
}
