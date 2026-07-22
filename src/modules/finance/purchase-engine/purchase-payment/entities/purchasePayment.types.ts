export type PurchasePaymentStatus =
  | "DRAFT"
  | "POSTED"
  | "CANCELLED";

export type PaymentMode =
  | "BANK_TRANSFER"
  | "CASH"
  | "CHEQUE"
  | "UPI";

export interface PurchasePaymentLine {
  obligationId: string;
  paymentAmount: number;
}

export interface PurchasePayment {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  paymentNumber?: string | null;

  paymentDate: string;

  vendorId: string;

  bankAccountId: string; // Settlement Account Master ID

  paymentMode: PaymentMode;

  narration?: string | null;

  status: PurchasePaymentStatus;

  totalAmount: number;

  postingRequestId?: string | null;

  createdAt: string;
  createdBy?: string | null;

  lines: PurchasePaymentLine[];
}

export interface CreatePurchasePaymentInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  paymentDate: string;

  vendorId: string;

  bankAccountId: string; // Settlement Account Master ID

  paymentMode: PaymentMode;

  narration?: string;

  lines: PurchasePaymentLine[];

  createdBy?: string | null;
}