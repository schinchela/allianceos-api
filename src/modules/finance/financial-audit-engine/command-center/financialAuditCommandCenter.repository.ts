import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  FinancialAuditCommandCenterFilters,
  FinancialAuditCommandCenterRecentEngagement,
  FinancialAuditCommandCenterSummary,
} from "./financialAuditCommandCenter.types";

interface SummaryRow {
  total_engagements: number;
  draft_engagements: number;
  open_engagements: number;
  in_progress_engagements: number;
  ready_to_close_engagements: number;
  closed_engagements: number;
  total_population_count: number;
  required_sample_count: number;
  selected_sample_count: number;
  audited_sample_count: number;
  pending_review_count: number;
  exception_count: number;
  open_exception_count: number;
  management_responded_count: number;
  correction_pending_review_count: number;
}

interface RecentEngagementRow {
  id: string;
  title: string;
  audit_type: string;
  status: string;
  financial_year_id: string;
  total_population_count: number;
  required_sample_count: number;
  selected_sample_count: number;
  audited_sample_count: number;
  open_exception_count: number;
  created_at: string;
  updated_at: string;
}

export class FinancialAuditCommandCenterRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async getSummary(params: {
    tenantId: string;
    financeTenantId: string;
    filters: FinancialAuditCommandCenterFilters;
  }): Promise<FinancialAuditCommandCenterSummary> {
    const where = this.buildEngagementWhere(params);

    const row = await this.first<SummaryRow>(
      `
      SELECT
        COUNT(*) AS total_engagements,
        SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) AS draft_engagements,
        SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) AS open_engagements,
        SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) AS in_progress_engagements,
        SUM(CASE WHEN status = 'READY_TO_CLOSE' THEN 1 ELSE 0 END) AS ready_to_close_engagements,
        SUM(CASE WHEN status = 'CLOSED' THEN 1 ELSE 0 END) AS closed_engagements,
        COALESCE(SUM(total_population_count), 0) AS total_population_count,
        COALESCE(SUM(required_sample_count), 0) AS required_sample_count,
        COALESCE(SUM(selected_sample_count), 0) AS selected_sample_count,
        COALESCE(SUM(audited_sample_count), 0) AS audited_sample_count,
        COALESCE(SUM(selected_sample_count - audited_sample_count), 0) AS pending_review_count,
        COALESCE(SUM(exception_count), 0) AS exception_count,
        COALESCE(SUM(open_exception_count), 0) AS open_exception_count,
        (
          SELECT COUNT(*)
          FROM finance_audit_exceptions ex
          WHERE ex.tenant_id = ?
            AND ex.finance_tenant_id = ?
            AND ex.organization_id = ?
            ${params.filters.financialYearId ? "AND ex.engagement_id IN (SELECT id FROM finance_audit_engagements WHERE tenant_id = ? AND finance_tenant_id = ? AND organization_id = ? AND financial_year_id = ?)" : ""}
            AND ex.status = 'MANAGEMENT_RESPONDED'
        ) AS management_responded_count,
        (
          SELECT COUNT(*)
          FROM finance_audit_engagement_vouchers ev
          WHERE ev.tenant_id = ?
            AND ev.finance_tenant_id = ?
            AND ev.organization_id = ?
            ${params.filters.financialYearId ? "AND ev.engagement_id IN (SELECT id FROM finance_audit_engagements WHERE tenant_id = ? AND finance_tenant_id = ? AND organization_id = ? AND financial_year_id = ?)" : ""}
            AND ev.review_status = 'CORRECTED_PENDING_REVIEW'
        ) AS correction_pending_review_count
      FROM finance_audit_engagements
      WHERE ${where.where.join(" AND ")}
      `,
      [
        ...this.exceptionSubqueryBindings(params),
        ...this.voucherSubqueryBindings(params),
        ...where.bindings,
      ],
    );

    const requiredSampleCount = Number(row?.required_sample_count || 0);
    const auditedSampleCount = Number(row?.audited_sample_count || 0);

    return {
      totalEngagements: Number(row?.total_engagements || 0),
      draftEngagements: Number(row?.draft_engagements || 0),
      openEngagements: Number(row?.open_engagements || 0),
      inProgressEngagements: Number(row?.in_progress_engagements || 0),
      readyToCloseEngagements: Number(row?.ready_to_close_engagements || 0),
      closedEngagements: Number(row?.closed_engagements || 0),
      totalPopulationCount: Number(row?.total_population_count || 0),
      requiredSampleCount,
      selectedSampleCount: Number(row?.selected_sample_count || 0),
      auditedSampleCount,
      pendingReviewCount: Number(row?.pending_review_count || 0),
      exceptionCount: Number(row?.exception_count || 0),
      openExceptionCount: Number(row?.open_exception_count || 0),
      managementRespondedCount: Number(row?.management_responded_count || 0),
      correctionPendingReviewCount: Number(
        row?.correction_pending_review_count || 0,
      ),
      auditCompletionPercentage:
        requiredSampleCount > 0
          ? Math.round((auditedSampleCount / requiredSampleCount) * 10000) / 100
          : 0,
    };
  }

  async getRecentEngagements(params: {
    tenantId: string;
    financeTenantId: string;
    filters: FinancialAuditCommandCenterFilters;
    limit?: number;
  }): Promise<FinancialAuditCommandCenterRecentEngagement[]> {
    const where = this.buildEngagementWhere(params);
    const limit = Math.max(1, Math.min(Number(params.limit || 10), 25));

    const rows = await this.all<RecentEngagementRow>(
      `
      SELECT
        id,
        title,
        audit_type,
        status,
        financial_year_id,
        total_population_count,
        required_sample_count,
        selected_sample_count,
        audited_sample_count,
        open_exception_count,
        created_at,
        updated_at
      FROM finance_audit_engagements
      WHERE ${where.where.join(" AND ")}
      ORDER BY updated_at DESC, created_at DESC
      LIMIT ${limit}
      `,
      where.bindings,
    );

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      auditType: row.audit_type,
      status: row.status,
      financialYearId: row.financial_year_id,
      totalPopulationCount: Number(row.total_population_count || 0),
      requiredSampleCount: Number(row.required_sample_count || 0),
      selectedSampleCount: Number(row.selected_sample_count || 0),
      auditedSampleCount: Number(row.audited_sample_count || 0),
      openExceptionCount: Number(row.open_exception_count || 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  private buildEngagementWhere(params: {
    tenantId: string;
    financeTenantId: string;
    filters: FinancialAuditCommandCenterFilters;
  }): { where: string[]; bindings: Array<string | number | null> } {
    const where = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.filters.organizationId,
    ];

    if (params.filters.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    return { where, bindings };
  }

  private exceptionSubqueryBindings(params: {
    tenantId: string;
    financeTenantId: string;
    filters: FinancialAuditCommandCenterFilters;
  }): Array<string | number | null> {
    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.filters.organizationId,
    ];

    if (params.filters.financialYearId) {
      bindings.push(
        params.tenantId,
        params.financeTenantId,
        params.filters.organizationId,
        params.filters.financialYearId,
      );
    }

    return bindings;
  }

  private voucherSubqueryBindings(params: {
    tenantId: string;
    financeTenantId: string;
    filters: FinancialAuditCommandCenterFilters;
  }): Array<string | number | null> {
    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.filters.organizationId,
    ];

    if (params.filters.financialYearId) {
      bindings.push(
        params.tenantId,
        params.financeTenantId,
        params.filters.organizationId,
        params.filters.financialYearId,
      );
    }

    return bindings;
  }
}