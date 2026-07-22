export type TransactionReferenceStatus = "ACTIVE" | "INACTIVE" | "BLOCKED";

export type AccountLookupPurpose =
  | "ANY"
  | "MANUAL_POSTING"
  | "RECEIVABLE_CONTROL"
  | "PAYABLE_CONTROL"
  | "ADVANCE_RECEIVED"
  | "ADVANCE_PAID"
  | "CASH_OR_BANK"
  | "INCOME"
  | "EXPENSE"
  | "ASSET"
  | "LIABILITY";

export type SettlementDirection = "INBOUND" | "OUTBOUND" | "BOTH";

export type AccountResolutionPurpose =
  | "RECEIVABLE_CONTROL"
  | "PAYABLE_CONTROL"
  | "ADVANCE_RECEIVED"
  | "ADVANCE_PAID"
  | "RECEIPT_SETTLEMENT"
  | "PAYMENT_SETTLEMENT"
  | "ROUND_OFF"
  | "BANK_CHARGES"
  | "SUSPENSE"
  | "MANUAL_POSTING"
  | "SALES_REVENUE"
  | "PURCHASE_DEBIT"
  | "OUTPUT_TAX"
  | "OUTPUT_CGST"
  | "OUTPUT_SGST"
  | "OUTPUT_IGST"
  | "OUTPUT_UTGST"
  | "OUTPUT_CESS"
  | "INPUT_TAX";

export type AccountResolutionSource =
  | "MANUAL_SELECTION"
  | "SETTLEMENT_ACCOUNT"
  | "PARTY_ACCOUNTING_PROFILE"
  | "ORGANIZATION_DEFAULT";

export type PreviewWarningSeverity = "INFO" | "WARNING" | "BLOCKING";

export type LedgerBalanceSide = "DEBIT" | "CREDIT" | "ZERO";

export type LedgerBalanceEffect =
  | "INCREASE"
  | "DECREASE"
  | "NO_CHANGE";

export interface PartyLookupItem {
  value: string;
  label: string;
  code: string;
  legalName: string | null;
  partyKind: "ORGANIZATION" | "INDIVIDUAL";
  status: TransactionReferenceStatus;
  description: string;
}

export interface AccountLookupItem {
  value: string;
  label: string;
  code: string;
  accountType: "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";
  naturalBalance: "DEBIT" | "CREDIT";
  cashAccount: boolean;
  bankAccount: boolean;
  controlAccount: boolean;
  postingAllowed: boolean;
  status: "ACTIVE" | "INACTIVE";
  description: string;
}

export interface SettlementAccountLookupItem {
  value: string;
  label: string;
  code: string;
  accountType: string;
  currencyCode: string;
  direction: SettlementDirection;
  bankName: string | null;
  maskedAccountNumber: string | null;
  postingAccount: AccountLookupItem;
  description: string;
}

export interface ResolvedAccountReference {
  account: AccountLookupItem;
  source: AccountResolutionSource;
  sourceLabel: string;
  settlementAccount: SettlementAccountLookupItem | null;
}

export interface PreviewLedgerLineInput {
  accountId: string;
  partyId?: string | null;
  debitAmount: number;
  creditAmount: number;
  narration?: string | null;
  source?: AccountResolutionSource;
  sourceLabel?: string | null;
}

export interface PreviewPartyMovementInput {
  partyId: string;
  movementAmount: number;
}

export interface PreviewSettlementAllocationInput {
  documentNumber: string;
  originalAmount: number;
  currentOutstanding: number;
  allocatedAmount: number;
}

export interface TransactionImpactPreviewInput {
  documentType: string;
  currencyCode: string;
  grossAmount?: number;
  discountAmount?: number;
  adjustmentAmount?: number;
  taxableAmount?: number;
  taxAmount?: number;
  withholdingAmount?: number;
  roundOffAmount?: number;
  netAmount?: number;
  allocatedAmount?: number;
  outstandingAmount?: number;
  ledgerLines: PreviewLedgerLineInput[];
  partyMovements?: PreviewPartyMovementInput[];
  settlementAllocations?: PreviewSettlementAllocationInput[];
  unallocatedAmount?: number;
  toleranceAmount?: number;
  writeOffAmount?: number;
}

export interface PreviewWarning {
  code: string;
  message: string;
  severity: PreviewWarningSeverity;
}

export interface TransactionImpactPreview {
  document: {
    documentType: string;
    currencyCode: string;
    state: "DRAFT_CALCULATION";
    label: "Draft calculation — not yet posted";
  };
  totals: {
    grossAmount: number;
    discountAmount: number;
    adjustmentAmount: number;
    taxableAmount: number;
    taxAmount: number;
    withholdingAmount: number;
    roundOffAmount: number;
    netAmount: number;
    allocatedAmount: number;
    unallocatedAmount: number;
    outstandingAmount: number;
  };
  ledgerImpact: Array<{
    account: AccountLookupItem;
    party: PartyLookupItem | null;

    debitAmount: number;
    creditAmount: number;
    netMovement: number;

    currentSignedBalance: number;
    currentBalance: number;
    currentBalanceSide: LedgerBalanceSide;

    projectedSignedBalance: number;
    projectedBalance: number;
    projectedBalanceSide: LedgerBalanceSide;

    balanceChange: number;
    balanceEffect: LedgerBalanceEffect;

    narration: string | null;
    source: AccountResolutionSource;
    sourceLabel: string;
  }>;
  partyImpact: Array<{
    party: PartyLookupItem;
    currentOutstanding: number;
    movementAmount: number;
    projectedOutstanding: number;
    creditLimit: number | null;
    projectedAvailableCredit: number | null;
  }>;
  settlementImpact: {
    allocations: Array<{
      documentNumber: string;
      originalAmount: number;
      currentOutstanding: number;
      allocatedAmount: number;
      projectedOutstanding: number;
    }>;
    unallocatedAmount: number;
    toleranceAmount: number;
    writeOffAmount: number;
  } | null;
  postingSummary: {
    postingEngine: "FINANCE_POSTING_ENGINE";
    entryCount: number;
    accountsAffected: number;
    partiesAffected: number;
    totalDebit: number;
    totalCredit: number;
    difference: number;
    balanced: boolean;
  };
  totalDebit: number;
  totalCredit: number;
  difference: number;
  balanced: boolean;
  warnings: PreviewWarning[];
}
