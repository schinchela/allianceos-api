import type {
  SettlementRequest,
  VoucherSettlementTreatment,
} from "../../shared/entities";

export type PaymentVoucherStatus =
  | "DRAFT"
  | "VALIDATED"
  | "POSTED"
  | "CANCELLED";

export type PaymentMode =
  | "CASH"
  | "BANK"
  | "CHEQUE"
  | "UPI"
  | "CARD"
  | "NEFT"
  | "RTGS"
  | "IMPS"
  | "OTHER";

export interface PaymentVoucher {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  voucherNumber: string | null;
  voucherDate: string;
  referenceNumber: string | null;
  narration: string | null;
  paymentMode: PaymentMode;
  paymentAccountId: string;
  payeePartyId: string | null;
  instrumentNumber: string | null;
  instrumentDate: string | null;
  bankReferenceNumber: string | null;
  status: PaymentVoucherStatus;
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
  lines: PaymentVoucherLine[];
}

export interface PaymentVoucherLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  paymentVoucherId: string;
  lineNumber: number;
  expenseAccountId: string;
  amount: number;
  narration: string | null;
  partyId: string | null;
  costCenterId: string | null;
  projectId: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface PaymentVoucherEvent {
  id: string;
  paymentVoucherId: string;
  eventType: string;
  eventPayload: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface CreatePaymentVoucherLineInput {
  expenseAccountId: string;
  amount: number;
  narration?: string;
  partyId?: string;
  costCenterId?: string;
  projectId?: string;
}

export interface CreatePaymentVoucherInput {
  organizationId: string;
  financialYearId: string;
  voucherDate: string;
  paymentMode: PaymentMode;
  paymentAccountId: string;
  payeePartyId?: string;
  referenceNumber?: string;
  narration?: string;
  instrumentNumber?: string;
  instrumentDate?: string;
  bankReferenceNumber?: string;
  settlements?: SettlementRequest[];
  lines: CreatePaymentVoucherLineInput[];
}

export interface UpdatePaymentVoucherInput
  extends Partial<CreatePaymentVoucherInput> {}

export interface ValidatePaymentVoucherInput {}

export interface PostPaymentVoucherInput {
  postingDate?: string;
  narration?: string;
  settlementTreatment?: VoucherSettlementTreatment;
  settlements?: SettlementRequest[];
}

export interface CancelPaymentVoucherInput {
  reason: string;
}

export interface PaymentVoucherListFilter {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  paymentMode?: PaymentMode | null;
  status?: PaymentVoucherStatus | null;
  payeePartyId?: string | null;
}

export interface PaymentVoucherListItem {
  id: string;
  voucherNumber: string | null;
  voucherDate: string;
  paymentMode: PaymentMode;
  totalAmount: number;
  status: PaymentVoucherStatus;
}

export interface PaymentVoucherValidationResult {
  totalAmount: number;
  lineCount: number;
  isValid: boolean;
  errors: string[];
}