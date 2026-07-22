export type SalesReceiptStatus = "DRAFT" | "POSTED" | "CANCELLED";

export type SalesReceiptTransition = "POST" | "CANCEL";

export type SalesReceiptPaymentMode =
  | "CASH"
  | "BANK_TRANSFER"
  | "CHEQUE"
  | "UPI"
  | "CARD"
  | "OTHER";

export interface SalesReceiptLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  salesReceiptId: string;
  obligationId: string;
  sourceDocumentType?: string | null;
  sourceDocumentId?: string | null;
  originalAmount: number;
  outstandingBefore: number;
  receiptAmount: number;
  outstandingAfter: number;
  createdAt: string;
  createdBy?: string | null;
}

export interface SalesReceipt {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  receiptNumber?: string | null;
  receiptDate: string;
  customerId: string;
  bankAccountId: string;
  paymentMode: SalesReceiptPaymentMode;
  referenceNumber?: string | null;
  narration?: string | null;
  status: SalesReceiptStatus;
  totalAmount: number;
  postingRequestId?: string | null;
  postedAt?: string | null;
  postedBy?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  cancellationReason?: string | null;
  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
  lines?: SalesReceiptLine[];
}

export interface CreateSalesReceiptLineInput {
  obligationId: string;
  receiptAmount: number;
}

export interface CreateSalesReceiptInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  receiptDate: string;
  customerId: string;
  bankAccountId: string;
  paymentMode: SalesReceiptPaymentMode;
  referenceNumber?: string | null;
  narration?: string | null;
  createdBy?: string | null;
  lines: CreateSalesReceiptLineInput[];
}