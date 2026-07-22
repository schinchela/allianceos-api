export type SettlementType =
  | "RECEIPT"
  | "PAYMENT"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE"
  | "ADVANCE"
  | "REFUND"
  | "WRITE_OFF"
  | "DISCOUNT"
  | "EXCHANGE_DIFFERENCE"
  | "TAX_ADJUSTMENT"
  | "MANUAL";

export type SettlementStatus = "ACTIVE" | "REVERSED" | "CANCELLED";

export type MatchingStrategy =
  | "MANUAL"
  | "FIFO"
  | "LIFO"
  | "DUE_DATE"
  | "REFERENCE_NUMBER"
  | "EXACT_AMOUNT"
  | "CUSTOM";

export interface Settlement {
  id: string;
  version: number;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  ownerEngine: string;
  ownerDocumentType: string;
  ownerDocumentId: string;

  sourceEngine: string;
  sourceDocumentType: string;
  sourceDocumentId: string;

  settlementType: SettlementType;
  matchingStrategy: MatchingStrategy;

  partyId: string | null;
  accountId: string | null;

  settlementDate: string;

  currencyCode: string;
  exchangeRate: number;

  grossAmount: number;
  discountAmount: number;
  writeOffAmount: number;
  taxAdjustmentAmount: number;
  exchangeDifferenceAmount: number;
  netSettlementAmount: number;

  remarks: string | null;
  status: SettlementStatus;
  metadata: string | null;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string | null;
  updatedBy: string | null;

  reversedAt: string | null;
  reversedBy: string | null;

  cancelledAt: string | null;
  cancelledBy: string | null;
}

export interface SettlementMatch {
  id: string;
  settlementId: string;
  obligationId: string;

  sequenceNumber: number;

  allocatedAmount: number;
  discountAmount: number;
  writeOffAmount: number;
  taxAdjustmentAmount: number;
  exchangeDifferenceAmount: number;
  netAmount: number;

  remarks: string | null;
  metadata: string | null;

  createdAt: string;
  createdBy: string | null;
}

export interface SettlementEvent {
  id: string;
  settlementId: string;
  eventType: string;
  eventPayload: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface CreateSettlementMatchInput {
  obligationId: string;
  allocatedAmount: number;
  discountAmount?: number;
  writeOffAmount?: number;
  taxAdjustmentAmount?: number;
  exchangeDifferenceAmount?: number;
  remarks?: string;
  metadata?: Record<string, unknown>;
}

export interface CreateSettlementInput {
  organizationId: string;
  financialYearId: string;

  ownerEngine: string;
  ownerDocumentType: string;
  ownerDocumentId: string;

  sourceEngine: string;
  sourceDocumentType: string;
  sourceDocumentId: string;

  settlementType: SettlementType;
  matchingStrategy?: MatchingStrategy;

  partyId?: string;
  accountId?: string;

  settlementDate: string;

  currencyCode?: string;
  exchangeRate?: number;

  grossAmount: number;
  discountAmount?: number;
  writeOffAmount?: number;
  taxAdjustmentAmount?: number;
  exchangeDifferenceAmount?: number;

  remarks?: string;
  metadata?: Record<string, unknown>;

  matches: CreateSettlementMatchInput[];
}

export interface ReverseSettlementInput {
  organizationId: string;
  financialYearId: string;
  reason: string;
}

export interface CancelSettlementInput {
  organizationId: string;
  financialYearId: string;
  reason: string;
}

export interface SettlementListFilter {
  organizationId: string;
  financialYearId?: string | null;
  sourceDocumentType?: string | null;
  sourceDocumentId?: string | null;
  ownerDocumentType?: string | null;
  ownerDocumentId?: string | null;
  partyId?: string | null;
  accountId?: string | null;
  status?: SettlementStatus | null;
  fromDate?: string | null;
  toDate?: string | null;
}