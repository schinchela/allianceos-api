export type SettlementMatchingStrategy =
  | "MANUAL"
  | "FIFO"
  | "DUE_DATE"
  | "REFERENCE"
  | "SPECIFIC_DOCUMENT";

export interface SettlementCandidateDocument {
  documentType: string;
  documentId: string;
  documentLineId?: string | null;

  documentNumber?: string | null;
  documentDate?: string | null;
  dueDate?: string | null;
  referenceNumber?: string | null;

  partyId?: string | null;
  accountId?: string | null;
  currencyCode?: string | null;

  outstandingAmount: number;
  priority?: number | null;

  metadata?: Record<string, unknown>;
}

export interface SettlementManualMatchRequest {
  targetDocumentType: string;
  targetDocumentId: string;
  targetDocumentLineId?: string | null;
  amount: number;
  allocationReference?: string | null;
  metadata?: Record<string, unknown>;
}

export interface SettlementMatchingContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;

  settlementId?: string | null;

  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceDocumentLineId?: string | null;

  sourceDocumentNumber?: string | null;
  sourceDocumentDate?: string | null;
  sourceReferenceNumber?: string | null;

  partyId?: string | null;
  accountId?: string | null;
  currencyCode?: string | null;

  remainingAmount: number;

  strategy: SettlementMatchingStrategy;

  manualMatches?: SettlementManualMatchRequest[];

  candidateDocuments: SettlementCandidateDocument[];

  metadata?: Record<string, unknown>;
}

export interface SettlementMatchedDocument {
  targetDocumentType: string;
  targetDocumentId: string;
  targetDocumentLineId?: string | null;

  matchedAmount: number;

  targetBalanceBefore: number;
  targetBalanceAfter: number;

  allocationReference?: string | null;

  candidate?: SettlementCandidateDocument;

  metadata?: Record<string, unknown>;
}

export interface SettlementMatchResult {
  strategy: SettlementMatchingStrategy;
  providerName: string;
  success: boolean;

  sourceBalanceBefore: number;
  sourceBalanceAfter: number;

  totalMatchedAmount: number;
  unmatchedAmount: number;

  matches: SettlementMatchedDocument[];

  explanation: string[];
  warnings: string[];

  metadata?: Record<string, unknown>;
}