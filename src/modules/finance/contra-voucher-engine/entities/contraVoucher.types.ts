export type ContraVoucherStatus =
  | "DRAFT"
  | "VALIDATED"
  | "POSTED"
  | "CANCELLED";

export type ContraTransferMode =
  | "CASH_TO_BANK"
  | "BANK_TO_CASH"
  | "BANK_TO_BANK"
  | "CASH_TO_CASH";

export interface ContraVoucher {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  voucherNumber: string | null;
  voucherDate: string;
  referenceNumber: string | null;
  narration: string | null;

  fromAccountId: string;
  toAccountId: string;
  transferMode: ContraTransferMode;

  instrumentNumber: string | null;
  instrumentDate: string | null;
  bankReferenceNumber: string | null;

  status: ContraVoucherStatus;
  amount: number;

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
}

export interface ContraVoucherEvent {
  id: string;
  contraVoucherId: string;
  eventType: string;
  eventPayload: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface CreateContraVoucherInput {
  organizationId: string;
  financialYearId: string;

  voucherDate: string;
  referenceNumber?: string;
  narration?: string;

  fromAccountId: string;
  toAccountId: string;
  transferMode: ContraTransferMode;

  amount: number;

  instrumentNumber?: string;
  instrumentDate?: string;
  bankReferenceNumber?: string;
}

export interface UpdateContraVoucherInput
  extends Partial<CreateContraVoucherInput> {}

export interface ValidateContraVoucherInput {}

export interface PostContraVoucherInput {
  postingDate?: string;
  narration?: string;
}

export interface CancelContraVoucherInput {
  reason: string;
}

export interface ContraVoucherListFilter {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  transferMode?: ContraTransferMode | null;
  status?: ContraVoucherStatus | null;
  fromAccountId?: string | null;
  toAccountId?: string | null;
}

export interface ContraVoucherListItem {
  id: string;
  voucherNumber: string | null;
  voucherDate: string;
  transferMode: ContraTransferMode;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  status: ContraVoucherStatus;
}

export interface ContraVoucherValidationResult {
  amount: number;
  isValid: boolean;
  errors: string[];
}