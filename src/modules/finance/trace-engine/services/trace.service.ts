import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import {
  AuditTraceContributor,
  IntegrityTraceContributor,
  LedgerTraceContributor,
  PostingTraceContributor,
  SourceTraceContributor,
} from "../contributors";
import type {
  FinanceTrace,
  TraceContext,
  TraceRequest,
} from "../entities";
import { applyTraceHashes } from "../integrity";
import { createTraceContributorRegistry } from "../registry";

export class FinanceTraceService {
  constructor(private readonly db: FinanceD1Database) {}

  async getTrace(params: {
    context: Omit<TraceContext, "generatedAt">;
    request: TraceRequest;
  }): Promise<FinanceTrace> {
    const generatedAt = new Date().toISOString();

    const context: TraceContext = {
      ...params.context,
      generatedAt,
    };

    const trace = this.createEmptyTrace(params.request, generatedAt);

    const registry = createTraceContributorRegistry([
      new SourceTraceContributor(this.db),
      new PostingTraceContributor(this.db),
      new LedgerTraceContributor(this.db),
      new AuditTraceContributor(this.db),
      new IntegrityTraceContributor(),
    ]);

    for (const contributor of registry.list()) {
      await contributor.contribute({
        trace,
        request: params.request,
        context,
      });
    }

    await applyTraceHashes(trace);

    trace.timeline = this.buildTimeline(trace);

    return trace;
  }

  private createEmptyTrace(
    request: TraceRequest,
    generatedAt: string,
  ): FinanceTrace {
    return {
      source: {
        sourceEngine: request.sourceEngine,
        sourceType: request.sourceType,
        sourceId: request.sourceId,
        referenceNumber: null,
        documentNumber: null,
        documentDate: null,
        postingDate: null,
        status: null,
        currencyCode: null,
        amount: null,
        currentVersion: 1,
        editable: false,
      },
      versions: [],
      posting: null,
      ledger: [],
      reporting: [],
      compliance: [],
      audit: {
        reviews: [],
        exceptions: [],
      },
      timeline: [],
      integrity: {
        voucherHash: null,
        postingHash: null,
        ledgerHash: null,
        reportingHash: null,
        auditHash: null,
        overallStatus: "STALE",
        verifiedAt: generatedAt,
      },
    };
  }

  private buildTimeline(trace: FinanceTrace) {
    const events: FinanceTrace["timeline"] = [...trace.timeline];

    if (trace.source.documentDate || trace.source.postingDate) {
      events.push({
        timestamp:
          trace.source.documentDate ??
          trace.source.postingDate ??
          new Date().toISOString(),
        eventType: "SOURCE_IDENTIFIED",
        title: "Source identified",
        description: `${trace.source.sourceType} source was found.`,
        actor: null,
      });
    }

    for (const version of trace.versions) {
      events.push({
        timestamp: version.createdAt,
        eventType: "VERSION_IDENTIFIED",
        title: `Version ${version.versionNumber}`,
        description: version.reason,
        actor: version.createdBy,
      });
    }

    if (trace.posting) {
      events.push({
        timestamp: trace.posting.postedAt ?? new Date().toISOString(),
        eventType: "POSTING_IDENTIFIED",
        title: "Posting request identified",
        description: `Posting request ${trace.posting.postingRequestId} is ${trace.posting.postingStatus}.`,
        actor: trace.posting.postedBy,
      });
    }

    if (trace.ledger.length > 0) {
      events.push({
        timestamp: trace.posting?.postedAt ?? new Date().toISOString(),
        eventType: "LEDGER_ENTRIES_IDENTIFIED",
        title: "Ledger entries identified",
        description: `${trace.ledger.length} ledger entr${
          trace.ledger.length === 1 ? "y" : "ies"
        } found.`,
        actor: trace.posting?.postedBy ?? null,
      });
    }

    return events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }
}