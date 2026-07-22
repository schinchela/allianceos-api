export type AdjustmentDocumentType =
  | "SALES_INVOICE"
  | "PURCHASE_INVOICE";

export type AdjustmentNoteKind =
  | "CREDIT_NOTE"
  | "DEBIT_NOTE";

export type AdjustmentLifecycleStatus =
  | "DRAFT"
  | "VALIDATED"
  | "POSTED"
  | "REVERSED"
  | "CANCELLED";

export interface OriginalDocumentReference {
  documentType: AdjustmentDocumentType;
  documentId: string;
  documentNumber?: string | null;
  documentDate?: string | null;
}

export interface NoteAdjustmentControlInput {
  noteKind: AdjustmentNoteKind;
  noteAmount: number;
  originalDocumentAmount: number;
  alreadyAdjustedAmount: number;
  originalDocumentStatus: string;
  notePartyId?: string | null;
  originalDocumentPartyId?: string | null;
}

export interface NoteAdjustmentControlResult {
  availableAmount: number;
  requestedAmount: number;
  valid: boolean;
  errors: string[];
}
