import type {
  FinanceDocumentProcessingIssue,
  FinanceDocumentProcessingSessionStatus,
  FinanceDocumentProviderConfidenceLevel,
} from "../entities";

export interface FinanceDocumentProcessingSessionSnapshot {
  sessionId: string;
  engineCode: string;
  documentId: string;
  documentType: string;
  providerCode: string | null;
  status: FinanceDocumentProcessingSessionStatus;
  confidence: number | null;
  confidenceLevel: FinanceDocumentProviderConfidenceLevel | null;
  issues: FinanceDocumentProcessingIssue[];
  startedAt: string;
  completedAt: string | null;
  failedAt: string | null;
  errorMessage: string | null;
  metadata: Record<string, unknown> | null;
}

export interface FinanceDocumentProcessingSessionTransition {
  fromStatus: FinanceDocumentProcessingSessionStatus;
  toStatus: FinanceDocumentProcessingSessionStatus;
  message?: string | null;
  metadata?: Record<string, unknown> | null;
}