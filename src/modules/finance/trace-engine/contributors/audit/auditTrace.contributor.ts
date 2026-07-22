import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../../shared/base/BaseFinanceRepository";
import type { TraceContributor } from "../traceContributor.types";

interface AuditReviewTraceRow {
  engagement_id: string;
  engagement_title: string;
  review_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

interface AuditExceptionTraceRow {
  exception_id: string;
  severity: string;
  status: string;
  title: string;
  management_response: string | null;
}

interface AuditEventTraceRow {
  performed_at: string;
  event_type: string;
  message: string | null;
  performed_by: string | null;
}

export class AuditTraceContributor
  extends BaseFinanceRepository
  implements TraceContributor
{
  readonly code = "AUDIT_TRACE";
  readonly label = "Audit Trace";

  constructor(db: FinanceD1Database) {
    super(db);
  }

  async contribute(params: Parameters<TraceContributor["contribute"]>[0]) {
    const reviews = await this.all<AuditReviewTraceRow>(
      `
      SELECT
        r.engagement_id,
        e.title AS engagement_title,
        r.review_status,
        r.reviewed_by,
        r.reviewed_at
      FROM finance_audit_reviews r
      INNER JOIN finance_audit_engagements e
        ON e.id = r.engagement_id
       AND e.tenant_id = r.tenant_id
       AND e.finance_tenant_id = r.finance_tenant_id
       AND e.organization_id = r.organization_id
      WHERE r.tenant_id = ?
        AND r.finance_tenant_id = ?
        AND r.organization_id = ?
        AND r.source_engine = ?
        AND r.source_type = ?
        AND r.source_id = ?
      ORDER BY r.reviewed_at DESC, r.created_at DESC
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

    params.trace.audit.reviews = reviews.map((row) => ({
      engagementId: row.engagement_id,
      engagementTitle: row.engagement_title,
      reviewStatus: row.review_status,
      reviewedBy: row.reviewed_by,
      reviewedAt: row.reviewed_at,
    }));

    const exceptions = await this.all<AuditExceptionTraceRow>(
      `
      SELECT
        ex.id AS exception_id,
        ex.severity,
        ex.status,
        ex.title,
        ex.management_response
      FROM finance_audit_exceptions ex
      INNER JOIN finance_audit_engagement_vouchers ev
        ON ev.id = ex.engagement_voucher_id
       AND ev.tenant_id = ex.tenant_id
       AND ev.finance_tenant_id = ex.finance_tenant_id
       AND ev.organization_id = ex.organization_id
      WHERE ex.tenant_id = ?
        AND ex.finance_tenant_id = ?
        AND ex.organization_id = ?
        AND ev.source_engine = ?
        AND ev.source_type = ?
        AND ev.source_id = ?
      ORDER BY ex.created_at DESC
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

    params.trace.audit.exceptions = exceptions.map((row) => ({
      exceptionId: row.exception_id,
      severity: row.severity,
      status: row.status,
      title: row.title,
      managementResponse: row.management_response,
    }));

    const events = await this.all<AuditEventTraceRow>(
      `
      SELECT
        ae.performed_at,
        ae.event_type,
        ae.message,
        ae.performed_by
      FROM finance_audit_events ae
      LEFT JOIN finance_audit_engagement_vouchers ev
        ON ev.id = ae.engagement_voucher_id
       AND ev.tenant_id = ae.tenant_id
       AND ev.finance_tenant_id = ae.finance_tenant_id
       AND ev.organization_id = ae.organization_id
      WHERE ae.tenant_id = ?
        AND ae.finance_tenant_id = ?
        AND ae.organization_id = ?
        AND ev.source_engine = ?
        AND ev.source_type = ?
        AND ev.source_id = ?
      ORDER BY ae.performed_at ASC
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

    for (const event of events) {
      params.trace.timeline.push({
        timestamp: event.performed_at,
        eventType: event.event_type,
        title: this.titleForEvent(event.event_type),
        description: event.message,
        actor: event.performed_by,
      });
    }

    if (
      params.trace.audit.reviews.length > 0 ||
      params.trace.audit.exceptions.length > 0
    ) {
      params.trace.integrity.auditHash = null;

      if (params.trace.audit.exceptions.some((item) => item.status !== "CLOSED")) {
        params.trace.integrity.overallStatus = "REQUIRES_REVIEW";
      }
    }
  }

  private titleForEvent(eventType: string): string {
    return eventType
      .split("_")
      .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
      .join(" ");
  }
}