export type TraceIntegrityStatus =
  | "VALID"
  | "WARNING"
  | "STALE"
  | "REQUIRES_REVIEW";

export interface TraceRequest {
  sourceEngine: string;
  sourceType: string;
  sourceId: string;
}

export interface TraceSource {
  sourceEngine: string;
  sourceType: string;
  sourceId: string;

  referenceNumber: string | null;
  documentNumber: string | null;

  documentDate: string | null;
  postingDate: string | null;

  status: string | null;

  currencyCode: string | null;
  amount: number | null;

  currentVersion: number;

  editable: false;
}

export interface TraceVersion {
  versionNumber: number;

  versionId: string;

  createdAt: string;

  createdBy: string | null;

  reason: string | null;

  isCurrent: boolean;
}

export interface TracePosting {
  postingRequestId: string;

  postingStatus: string;

  postingVersion: number;

  postedAt: string | null;

  postedBy: string | null;
}

export interface TraceLedgerEntry {
  ledgerEntryId: string;

  accountId: string;

  accountCode: string | null;

  accountName: string | null;

  debit: number;

  credit: number;

  currencyCode: string | null;

  dimensions: Record<string, unknown> | null;
}

export interface TraceReportingUsage {
  reportCode: string;

  reportName: string;

  consumed: boolean;
}

export interface TraceComplianceUsage {
  engine: string;

  status: string;

  reference: string | null;
}

export interface TraceAuditReview {
  engagementId: string;

  engagementTitle: string;

  reviewStatus: string;

  reviewedBy: string | null;

  reviewedAt: string | null;
}

export interface TraceAuditException {
  exceptionId: string;

  severity: string;

  status: string;

  title: string;

  managementResponse: string | null;
}

export interface TraceTimelineEvent {
  timestamp: string;

  eventType: string;

  title: string;

  description: string | null;

  actor: string | null;
}

export interface TraceIntegrity {
  voucherHash: string | null;

  postingHash: string | null;

  ledgerHash: string | null;

  reportingHash: string | null;

  auditHash: string | null;

  overallStatus: TraceIntegrityStatus;

  verifiedAt: string | null;
}

export interface FinanceTrace {
  source: TraceSource;

  versions: TraceVersion[];

  posting: TracePosting | null;

  ledger: TraceLedgerEntry[];

  reporting: TraceReportingUsage[];

  compliance: TraceComplianceUsage[];

  audit: {
    reviews: TraceAuditReview[];

    exceptions: TraceAuditException[];
  };

  timeline: TraceTimelineEvent[];

  integrity: TraceIntegrity;
}