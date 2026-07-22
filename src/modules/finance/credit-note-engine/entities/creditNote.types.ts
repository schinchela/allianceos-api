import type { SettlementRequest } from "../../shared/entities";

export type CreditNoteStatus =
  | "DRAFT"
  | "VALIDATED"
  | "POSTED"
  | "CANCELLED";

export type CreditNoteType = "CUSTOMER" | "VENDOR";

export interface CreditNote {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  creditNoteNumber: string | null;
  creditNoteDate: string;
  creditNoteType: CreditNoteType;

  referenceNumber: string | null;
  narration: string | null;

  partyId: string | null;
  creditAccountId: string;

  status: CreditNoteStatus;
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

  lines: CreditNoteLine[];
}

export interface CreditNoteLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  creditNoteId: string;
  lineNumber: number;

  debitAccountId: string;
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

export interface CreditNoteEvent {
  id: string;
  creditNoteId: string;
  eventType: string;
  eventPayload: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface CreateCreditNoteLineInput {
  debitAccountId: string;
  amount: number;

  taxProfileId?: string;
  taxAmount?: number;
  grossAmount?: number;

  narration?: string;
  partyId?: string;
  costCenterId?: string;
  projectId?: string;
}

export interface CreateCreditNoteInput {
  organizationId: string;
  financialYearId: string;

  creditNoteDate: string;
  creditNoteType: CreditNoteType;

  referenceNumber?: string;
  narration?: string;

  partyId?: string;
  creditAccountId: string;

  lines: CreateCreditNoteLineInput[];
}

export interface UpdateCreditNoteInput
  extends Partial<CreateCreditNoteInput> {}

export interface ValidateCreditNoteInput {}

export interface PostCreditNoteInput {
  postingDate?: string;
  narration?: string;
  settlements?: SettlementRequest[];
}

export interface CancelCreditNoteInput {
  reason: string;
}

export interface CreditNoteListFilter {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  status?: CreditNoteStatus | null;
  creditNoteType?: CreditNoteType | null;
  partyId?: string | null;
  creditAccountId?: string | null;
}

export interface CreditNoteListItem {
  id: string;
  creditNoteNumber: string | null;
  creditNoteDate: string;
  creditNoteType: CreditNoteType;
  partyId: string | null;
  creditAccountId: string;
  totalAmount: number;
  status: CreditNoteStatus;
}

export interface CreditNoteValidationResult {
  totalAmount: number;
  lineCount: number;
  isValid: boolean;
  errors: string[];
}