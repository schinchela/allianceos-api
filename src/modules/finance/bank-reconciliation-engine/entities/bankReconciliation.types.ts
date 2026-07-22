export type BankReconciliationSessionStatus =
  | "DRAFT"
  | "IMPORTING"
  | "PARSED"
  | "VALIDATED"
  | "MATCHING"
  | "SUGGESTIONS_READY"
  | "AWAITING_APPROVAL"
  | "EXECUTING"
  | "RECONCILED"
  | "CLOSED"
  | "FAILED"
  | "VOID";

export type BankStatementLineDirection = "INFLOW" | "OUTFLOW";

export type BankStatementLineStatus =
  | "IMPORTED"
  | "MATCHED"
  | "PARTIALLY_MATCHED"
  | "SUGGESTED"
  | "APPROVED_FOR_VOUCHER"
  | "VOUCHER_CREATED"
  | "RECONCILED"
  | "IGNORED"
  | "EXCEPTION";

export type BankReconciliationMatchStatus =
  | "AUTO_MATCHED"
  | "MANUAL_MATCHED"
  | "PARTIAL_MATCH"
  | "UNMATCHED"
  | "REJECTED";

export type BankVoucherSuggestionType =
  | "AUTO_RECEIPT"
  | "AUTO_PAYMENT"
  | "AUTO_CONTRA"
  | "BANK_CHARGES"
  | "INTEREST_INCOME"
  | "TDS_DEDUCTION"
  | "MANUAL_REVIEW";

export type BankVoucherSuggestionStatus =
  | "DRAFT"
  | "READY"
  | "APPROVAL_REQUIRED"
  | "APPROVED"
  | "REJECTED"
  | "EXECUTED"
  | "FAILED";

export type BankReconciliationEventType =
  | "SESSION_CREATED"
  | "STATEMENT_IMPORTED"
  | "STATEMENT_VALIDATED"
  | "MATCHING_STARTED"
  | "LINE_AUTO_MATCHED"
  | "LINE_MANUAL_MATCHED"
  | "LINE_RECONCILED"
  | "SUGGESTION_CREATED"
  | "SUGGESTION_APPROVED"
  | "SUGGESTION_REJECTED"
  | "VOUCHER_CREATED"
  | "SESSION_RECONCILED"
  | "SESSION_CLOSED"
  | "SESSION_FAILED"
  | "SESSION_VOIDED";

export interface ParsedBankStatementAccount {
  bankName: string | null;
  branchName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  ifsc: string | null;
  currencyCode: string | null;
}

export interface ParsedBankStatementLine {
  transactionDate: string;
  valueDate: string | null;
  description: string;
  referenceNumber: string | null;
  chequeNumber: string | null;
  direction: BankStatementLineDirection;
  amount: number;
  runningBalance: number | null;
  rawText: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface ParsedBankStatement {
  account: ParsedBankStatementAccount;
  statementFromDate: string | null;
  statementToDate: string | null;
  openingBalance: number | null;
  closingBalance: number | null;
  lines: ParsedBankStatementLine[];
  providerCode: string;
  providerVersion: string;
  confidence: number;
  metadata?: Record<string, unknown> | null;
}

export interface BankReconciliationSession {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  bankAccountId: string;
  status: BankReconciliationSessionStatus;
  providerCode: string | null;
  providerVersion: string | null;
  documentId: string | null;
  statementFromDate: string | null;
  statementToDate: string | null;
  openingBalance: number | null;
  closingBalance: number | null;
  importedLineCount: number;
  matchedLineCount: number;
  suggestedLineCount: number;
  reconciledLineCount: number;
  exceptionLineCount: number;
  metadataJson: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  closedBy: string | null;
  closedAt: string | null;
}

export interface BankStatementLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  sessionId: string;
  bankAccountId: string;
  transactionDate: string;
  valueDate: string | null;
  description: string;
  referenceNumber: string | null;
  chequeNumber: string | null;
  direction: BankStatementLineDirection;
  amount: number;
  runningBalance: number | null;
  rawText: string | null;
  status: BankStatementLineStatus;
  confidence: number | null;
  metadataJson: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BankReconciliationMatch {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  sessionId: string;
  statementLineId: string;
  ledgerEntryId: string | null;
  postingRequestId: string | null;
  matchStatus: BankReconciliationMatchStatus;
  matchScore: number;
  matchReason: string | null;
  matchedBy: string | null;
  matchedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BankVoucherSuggestion {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  sessionId: string;
  statementLineId: string;
  suggestionType: BankVoucherSuggestionType;
  status: BankVoucherSuggestionStatus;
  confidence: number;
  reason: string;
  voucherEngine: string | null;
  voucherPayloadJson: string | null;
  approvalRequired: boolean;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectedBy: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  createdVoucherId: string | null;
  createdPostingRequestId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BankReconciliationEvent {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  sessionId: string;
  statementLineId: string | null;
  suggestionId: string | null;
  eventType: BankReconciliationEventType;
  fromStatus: string | null;
  toStatus: string | null;
  message: string | null;
  metadataJson: string | null;
  performedBy: string | null;
  performedAt: string;
}

export interface CreateBankReconciliationSessionInput {
  organizationId: string;
  financialYearId: string;
  bankAccountId: string;
  documentId?: string | null;
  providerCode?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface ImportParsedBankStatementInput {
  organizationId: string;
  sessionId: string;
  statement: ParsedBankStatement;
}

export interface BankReconciliationSessionListFilters {
  organizationId: string;
  financialYearId?: string | null;
  bankAccountId?: string | null;
  status?: BankReconciliationSessionStatus | null;
}

export interface BankVoucherSuggestionApprovalInput {
  organizationId: string;
  suggestionId: string;
  approvalNotes?: string | null;
}

export interface BankVoucherSuggestionRejectionInput {
  organizationId: string;
  suggestionId: string;
  rejectionReason: string;
}

export interface BankReconciliationContext {
  tenantId: string;
  financeTenantId: string;
  userId: string | null;
}

export interface BankReconciliationValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}