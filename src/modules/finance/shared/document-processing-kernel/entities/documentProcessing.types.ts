export type FinanceImportedDocumentSource =
  | "UPLOAD"
  | "EMAIL"
  | "API"
  | "SCANNER"
  | "BANK_FEED"
  | "MANUAL";

export type FinanceImportedDocumentFormat =
  | "PDF"
  | "CSV"
  | "XLSX"
  | "XLS"
  | "JSON"
  | "XML"
  | "TXT"
  | "IMAGE"
  | "UNKNOWN";

export type FinanceDocumentProcessingSessionStatus =
  | "RECEIVED"
  | "CLASSIFYING"
  | "PARSING"
  | "NORMALIZING"
  | "VALIDATING"
  | "MATCHING"
  | "SUGGESTING"
  | "AWAITING_APPROVAL"
  | "EXECUTING"
  | "POSTING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type FinanceDocumentProviderConfidenceLevel =
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "FAILED";

export interface FinanceImportedDocument {
  id: string;
  fileName: string;
  mimeType: string | null;
  format: FinanceImportedDocumentFormat;
  source: FinanceImportedDocumentSource;
  countryCode?: string | null;
  documentType?: string | null;
  providerHint?: string | null;
  contentText?: string | null;
  contentBytes?: ArrayBuffer | null;
  checksum?: string | null;
  fingerprint?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface FinanceDocumentProcessingSession {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  engineCode: string;
  documentId: string;
  documentType: string;
  providerCode: string | null;
  status: FinanceDocumentProcessingSessionStatus;
  confidence: number | null;
  confidenceLevel: FinanceDocumentProviderConfidenceLevel | null;
  startedAt: string;
  completedAt: string | null;
  failedAt: string | null;
  errorMessage: string | null;
  metadata: Record<string, unknown> | null;
}

export interface FinanceDocumentValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface FinanceDocumentProcessingIssue {
  code: string;
  message: string;
  severity: "INFO" | "WARNING" | "ERROR";
  metadata?: Record<string, unknown>;
}

export interface FinanceDocumentProviderParseResult<TDocument> {
  success: boolean;
  providerCode: string;
  providerName: string;
  countryCode: string;
  documentType: string;
  format: FinanceImportedDocumentFormat;
  version: string;
  confidence: number;
  confidenceLevel: FinanceDocumentProviderConfidenceLevel;
  document: TDocument | null;
  issues: FinanceDocumentProcessingIssue[];
  rawMetadata?: Record<string, unknown>;
}

export interface FinanceDocumentProvider<TDocument> {
  readonly providerCode: string;
  readonly providerName: string;
  readonly countryCode: string;
  readonly documentType: string;
  readonly supportedFormats: readonly FinanceImportedDocumentFormat[];
  readonly version: string;

  canParse(document: FinanceImportedDocument): Promise<boolean>;

  parse(
    document: FinanceImportedDocument,
  ): Promise<FinanceDocumentProviderParseResult<TDocument>>;

  validate?(
    parsedDocument: TDocument,
  ): Promise<FinanceDocumentValidationResult>;
}