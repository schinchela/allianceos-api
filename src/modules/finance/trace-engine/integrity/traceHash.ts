import type {
  FinanceTrace,
  TraceAuditException,
  TraceAuditReview,
  TraceLedgerEntry,
  TracePosting,
  TraceSource,
} from "../entities";

function stableStringify(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();

  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

async function sha256(value: unknown): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(stableStringify(value));
  const digest = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function buildTraceSourceHash(
  source: TraceSource,
): Promise<string> {
  return sha256({
    sourceEngine: source.sourceEngine,
    sourceType: source.sourceType,
    sourceId: source.sourceId,
    referenceNumber: source.referenceNumber,
    documentNumber: source.documentNumber,
    documentDate: source.documentDate,
    postingDate: source.postingDate,
    status: source.status,
    amount: source.amount,
    currentVersion: source.currentVersion,
  });
}

export async function buildTracePostingHash(
  posting: TracePosting | null,
): Promise<string | null> {
  if (!posting) {
    return null;
  }

  return sha256({
    postingRequestId: posting.postingRequestId,
    postingStatus: posting.postingStatus,
    postingVersion: posting.postingVersion,
    postedAt: posting.postedAt,
    postedBy: posting.postedBy,
  });
}

export async function buildTraceLedgerHash(
  ledger: TraceLedgerEntry[],
): Promise<string | null> {
  if (ledger.length === 0) {
    return null;
  }

  return sha256(
    ledger.map((entry) => ({
      ledgerEntryId: entry.ledgerEntryId,
      accountId: entry.accountId,
      accountCode: entry.accountCode,
      accountName: entry.accountName,
      debit: entry.debit,
      credit: entry.credit,
      currencyCode: entry.currencyCode,
      dimensions: entry.dimensions,
    })),
  );
}

export async function buildTraceAuditHash(params: {
  reviews: TraceAuditReview[];
  exceptions: TraceAuditException[];
}): Promise<string | null> {
  if (params.reviews.length === 0 && params.exceptions.length === 0) {
    return null;
  }

  return sha256({
    reviews: params.reviews.map((review) => ({
      engagementId: review.engagementId,
      engagementTitle: review.engagementTitle,
      reviewStatus: review.reviewStatus,
      reviewedBy: review.reviewedBy,
      reviewedAt: review.reviewedAt,
    })),
    exceptions: params.exceptions.map((exception) => ({
      exceptionId: exception.exceptionId,
      severity: exception.severity,
      status: exception.status,
      title: exception.title,
      managementResponse: exception.managementResponse,
    })),
  });
}

export async function applyTraceHashes(trace: FinanceTrace): Promise<void> {
  trace.integrity.voucherHash = await buildTraceSourceHash(trace.source);
  trace.integrity.postingHash = await buildTracePostingHash(trace.posting);
  trace.integrity.ledgerHash = await buildTraceLedgerHash(trace.ledger);
  trace.integrity.auditHash = await buildTraceAuditHash(trace.audit);
}