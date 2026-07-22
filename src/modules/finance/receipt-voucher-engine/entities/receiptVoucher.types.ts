import type {
  SettlementRequest,
  VoucherSettlementTreatment,
} from "../../shared/entities";

export type ReceiptVoucherStatus =
  | "DRAFT"
  | "VALIDATED"
  | "POSTED"
  | "CANCELLED";

export type ReceiptMode =
  | "CASH"
  | "BANK"
  | "CHEQUE"
  | "UPI"
  | "CARD"
  | "NEFT"
  | "RTGS"
  | "IMPS"
  | "OTHER";

export interface ReceiptVoucher {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  voucherNumber: string | null;
  voucherDate: string;
  referenceNumber: string | null;
  narration: string | null;
  receiptMode: ReceiptMode;
  receiptAccountId: string;
  payerPartyId: string | null;
  instrumentNumber: string | null;
  instrumentDate: string | null;
  bankReferenceNumber: string | null;
  status: ReceiptVoucherStatus;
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
  lines: ReceiptVoucherLine[];
}

export interface ReceiptVoucherLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  receiptVoucherId: string;
  lineNumber: number;
  incomeAccountId: string;
  amount: number;
  narration: string | null;
  partyId: string | null;
  costCenterId: string | null;
  projectId: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface ReceiptVoucherEvent {
  id: string;
  receiptVoucherId: string;
  eventType: string;
  eventPayload: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface CreateReceiptVoucherLineInput {
  incomeAccountId: string;
  amount: number;
  narration?: string;
  partyId?: string;
  costCenterId?: string;
  projectId?: string;
}

export interface CreateReceiptVoucherInput {
  organizationId: string;
  financialYearId: string;
  voucherDate: string;
  receiptMode: ReceiptMode;
  receiptAccountId: string;
  payerPartyId?: string;
  referenceNumber?: string;
  narration?: string;
  instrumentNumber?: string;
  instrumentDate?: string;
  bankReferenceNumber?: string;
  settlements?: SettlementRequest[];
  lines: CreateReceiptVoucherLineInput[];
}

export interface UpdateReceiptVoucherInput
  extends Partial<CreateReceiptVoucherInput> {}

export interface ValidateReceiptVoucherInput {}

export interface PostReceiptVoucherInput {
  postingDate?: string;
  narration?: string;
  settlementTreatment?: VoucherSettlementTreatment;
  settlements?: SettlementRequest[];
}

export interface CancelReceiptVoucherInput {
  reason: string;
}

export interface ReceiptVoucherListFilter {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  receiptMode?: ReceiptMode | null;
  status?: ReceiptVoucherStatus | null;
  payerPartyId?: string | null;
}

export interface ReceiptVoucherListItem {
  id: string;
  voucherNumber: string | null;
  voucherDate: string;
  receiptMode: ReceiptMode;
  totalAmount: number;
  status: ReceiptVoucherStatus;
}

export interface ReceiptVoucherValidationResult {
  totalAmount: number;
  lineCount: number;
  isValid: boolean;
  errors: string[];
}