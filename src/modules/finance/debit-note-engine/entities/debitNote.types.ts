import type { SettlementRequest } from "../../shared/entities";

export type DebitNoteStatus = "DRAFT" | "VALIDATED" | "POSTED" | "CANCELLED";

export interface DebitNote {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  debitNoteNumber: string | null;
  debitNoteDate: string;
  referenceNumber: string | null;
  narration: string | null;
  partyId: string | null;
  debitAccountId: string;
  status: DebitNoteStatus;
  totalAmount: number;
  postingRequestId: string | null;
  postedAt: string | null;
  postedBy: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
  lines: DebitNoteLine[];
}

export interface DebitNoteLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  debitNoteId: string;
  lineNumber: number;
  creditAccountId: string;
  amount: number;
  taxProfileId: string | null;
  taxAmount: number;
  grossAmount: number;
  narration: string | null;
  partyId: string | null;
  costCenterId: string | null;
  projectId: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface DebitNoteEvent {
  id: string;
  debitNoteId: string;
  eventType: string;
  eventPayload: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface CreateDebitNoteLineInput {
  creditAccountId: string;
  amount: number;
  taxProfileId?: string;
  taxAmount?: number;
  grossAmount?: number;
  narration?: string;
  partyId?: string;
  costCenterId?: string;
  projectId?: string;
}

export interface CreateDebitNoteInput {
  organizationId: string;
  financialYearId: string;
  debitNoteDate: string;
  referenceNumber?: string;
  narration?: string;
  partyId?: string;
  debitAccountId: string;
  settlements?: SettlementRequest[];
  lines: CreateDebitNoteLineInput[];
}

export interface UpdateDebitNoteInput extends Partial<CreateDebitNoteInput> {}

export interface ValidateDebitNoteInput {}

export interface PostDebitNoteInput {
  postingDate?: string;
  narration?: string;
  settlements?: SettlementRequest[];
}

export interface CancelDebitNoteInput {
  reason: string;
}

export interface DebitNoteListFilter {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  status?: DebitNoteStatus | null;
  partyId?: string | null;
  debitAccountId?: string | null;
}

export interface DebitNoteListItem {
  id: string;
  debitNoteNumber: string | null;
  debitNoteDate: string;
  partyId: string | null;
  debitAccountId: string;
  totalAmount: number;
  status: DebitNoteStatus;
}

export interface DebitNoteValidationResult {
  totalAmount: number;
  lineCount: number;
  isValid: boolean;
  errors: string[];
}