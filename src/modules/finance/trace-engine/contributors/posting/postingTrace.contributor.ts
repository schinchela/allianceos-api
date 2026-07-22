import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../../shared/base/BaseFinanceRepository";
import type { TraceContributor } from "../traceContributor.types";

interface PostingTraceRow {
  id: string;
  status: string;
  version: number;
  posted_at: string | null;
  posted_by: string | null;
}

export class PostingTraceContributor
  extends BaseFinanceRepository
  implements TraceContributor
{
  readonly code = "POSTING_TRACE";
  readonly label = "Posting Trace";

  constructor(db: FinanceD1Database) {
    super(db);
  }

  async contribute(params: Parameters<TraceContributor["contribute"]>[0]) {
    const row = await this.first<PostingTraceRow>(
      `
      SELECT
        id,
        status,
        version,
        posted_at,
        posted_by
      FROM finance_posting_requests
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND source_engine = ?
        AND source_type = ?
        AND source_id = ?
        AND deleted_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.request.sourceEngine,
        params.request.sourceType,
        params.request.sourceId,
      ],
    );

    if (!row) {
      return;
    }

    params.trace.posting = {
      postingRequestId: row.id,
      postingStatus: row.status,
      postingVersion: Number(row.version || 1),
      postedAt: row.posted_at,
      postedBy: row.posted_by,
    };

    params.trace.versions.push({
      versionNumber: Number(row.version || 1),
      versionId: row.id,
      createdAt: row.posted_at ?? params.context.generatedAt,
      createdBy: row.posted_by,
      reason: "Posting request version",
      isCurrent: true,
    });
  }
}