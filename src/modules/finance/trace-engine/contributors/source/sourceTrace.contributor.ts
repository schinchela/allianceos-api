import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../../shared/base/BaseFinanceRepository";
import type { TraceContributor } from "../traceContributor.types";

interface PostingSourceRow {
  id: string;
  source_engine: string;
  source_type: string;
  source_id: string;
  reference_number: string | null;
  posting_date: string;
  status: string;
  total_debit: number;
  total_credit: number;
  version: number;
}

export class SourceTraceContributor
  extends BaseFinanceRepository
  implements TraceContributor
{
  readonly code = "SOURCE_TRACE";
  readonly label = "Source Trace";

  constructor(db: FinanceD1Database) {
    super(db);
  }

  async contribute(params: Parameters<TraceContributor["contribute"]>[0]) {
    const row = await this.first<PostingSourceRow>(
      `
      SELECT
        id,
        source_engine,
        source_type,
        source_id,
        reference_number,
        posting_date,
        status,
        total_debit,
        total_credit,
        version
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

    params.trace.source = {
      sourceEngine: row.source_engine,
      sourceType: row.source_type,
      sourceId: row.source_id,
      referenceNumber: row.reference_number,
      documentNumber: row.reference_number,
      documentDate: row.posting_date,
      postingDate: row.posting_date,
      status: row.status,
      currencyCode: null,
      amount: Math.max(
        Math.abs(Number(row.total_debit || 0)),
        Math.abs(Number(row.total_credit || 0)),
      ),
      currentVersion: Number(row.version || 1),
      editable: false,
    };
  }
}