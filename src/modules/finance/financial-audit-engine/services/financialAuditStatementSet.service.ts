import {
  ReportingRepository,
} from "../../reporting-engine/repositories/reporting.repository";
import {
  ReportingService,
} from "../../reporting-engine/services/reporting.service";
import type {
  FinanceReportCode,
  FinanceReportFilter,
} from "../../reporting-engine/entities/reporting.types";
import type {
  FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

const STATEMENT_CODES: FinanceReportCode[] = [
  "TRIAL_BALANCE",
  "PROFIT_AND_LOSS",
  "BALANCE_SHEET",
  "CASH_FLOW",
  "SCHEDULES",
];

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("");
}

export interface FinancialStatementAuditContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId: string | null;
}


interface FinancialStatementAuditSetRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  engagement_id: string | null;
  version_number: number;
  status: "DRAFT" | "AUDITED" | "FINALIZED" | "SUPERSEDED";
  statement_codes_json: string;
  snapshot_json: string;
  snapshot_checksum: string;
  audit_conclusion: string | null;
  audited_by: string | null;
  audited_at: string | null;
  finalized_by: string | null;
  finalized_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  financial_year_code?: string | null;
  financial_year_name?: string | null;
  engagement_title?: string | null;
  auditor_name?: string | null;
  finalizer_name?: string | null;
}

export class FinancialAuditStatementSetService {
  private readonly reporting: ReportingService;

  constructor(
    private readonly db: FinanceD1Database,
  ) {
    this.reporting = new ReportingService(
      new ReportingRepository(db),
    );
  }

  async listFinancialYears(params: {
    context: FinancialStatementAuditContext;
  }) {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          year_code,
          year_name,
          start_date,
          end_date,
          status,
          is_current,
          is_locked
        FROM finance_financial_years
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY
          is_current DESC,
          start_date DESC,
          year_code DESC
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
      )
      .all<{
        id: string;
        year_code: string;
        year_name: string;
        start_date: string;
        end_date: string;
        status: string;
        is_current: number;
        is_locked: number;
      }>();

    return result.results || [];
  }

  async createSnapshot(params: {
    context: FinancialStatementAuditContext;
    financialYearId: string;
    engagementId?: string | null;
  }) {
    if (!params.financialYearId) {
      throw new Error("Financial year is required.");
    }

    const financialYear = await this.db
      .prepare(
        `
        SELECT
          id,
          year_code,
          year_name,
          start_date,
          end_date,
          status,
          is_locked
        FROM finance_financial_years
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.financialYearId,
      )
      .first<{
        id: string;
        year_code: string;
        year_name: string;
        start_date: string;
        end_date: string;
        status: string;
        is_locked: number;
      }>();

    if (!financialYear) {
      throw new Error(
        "The selected Finance financial year was not found.",
      );
    }

    const filters: FinanceReportFilter = {
      organizationId: params.context.organizationId,
      financialYearId: financialYear.id,
      fromDate: financialYear.start_date,
      toDate: financialYear.end_date,
      accountId: null,
      partyId: null,
    };

    const reports: Record<string, unknown> = {};

    for (const code of STATEMENT_CODES) {
      try {
        reports[code] = await this.reporting.generate({
          code,
          tenantId: params.context.tenantId,
          financeTenantId: params.context.financeTenantId,
          organizationId: params.context.organizationId,
          filters,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown reporting error";

        throw new Error(
          `Unable to generate ${code}: ${message}`,
        );
      }
    }

    const snapshot = {
      financialYearId: financialYear.id,
      financialYearCode: financialYear.year_code,
      financialYearName: financialYear.year_name,
      periodFrom: financialYear.start_date,
      periodTo: financialYear.end_date,
      generatedAt: new Date().toISOString(),
      statementCodes: STATEMENT_CODES,
      reports,
    };

    const snapshotJson = JSON.stringify(snapshot);
    const checksum = await sha256(snapshotJson);

    const versionRow = await this.db
      .prepare(
        `
        SELECT
          COALESCE(MAX(version_number), 0) + 1 AS next_version
        FROM finance_audit_statement_sets
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.financialYearId,
      )
      .first<{ next_version: number }>();

    const now = new Date().toISOString();
    const id = createId("fass");

    await this.db
      .prepare(
        `
        INSERT INTO finance_audit_statement_sets (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          engagement_id,
          version_number,
          status,
          statement_codes_json,
          snapshot_json,
          snapshot_checksum,
          audit_conclusion,
          audited_by,
          audited_at,
          finalized_by,
          finalized_at,
          created_by,
          created_at,
          updated_at
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, 'DRAFT',
          ?, ?, ?, NULL, NULL, NULL, NULL, NULL,
          ?, ?, ?
        )
        `,
      )
      .bind(
        id,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.financialYearId,
        params.engagementId || null,
        Number(versionRow?.next_version || 1),
        JSON.stringify(STATEMENT_CODES),
        snapshotJson,
        checksum,
        params.context.userId,
        now,
        now,
      )
      .run();

    return this.getSet({
      context: params.context,
      statementSetId: id,
    });
  }

  async listSets(params: {
    context: FinancialStatementAuditContext;
    financialYearId?: string | null;
  }) {
    const bindings: Array<string | number | null> = [
      params.context.tenantId,
      params.context.financeTenantId,
      params.context.organizationId,
    ];

    let yearClause = "";

    if (params.financialYearId) {
      yearClause = "AND s.financial_year_id = ?";
      bindings.push(params.financialYearId);
    }

    const result = await this.db
      .prepare(
        `
        SELECT
          s.id,
          s.financial_year_id,
          fy.year_code AS financial_year_code,
          fy.year_name AS financial_year_name,
          s.engagement_id,
          e.title AS engagement_title,
          s.version_number,
          s.status,
          s.snapshot_checksum,
          s.audit_conclusion,
          s.audited_at,
          s.finalized_at,
          COALESCE(auditor.name, s.audited_by) AS auditor_name,
          COALESCE(finalizer.name, s.finalized_by) AS finalizer_name,
          s.created_at,
          s.updated_at
        FROM finance_audit_statement_sets s
        LEFT JOIN finance_financial_years fy
          ON fy.id = s.financial_year_id
         AND fy.finance_tenant_id = s.finance_tenant_id
         AND fy.organization_id = s.organization_id
        LEFT JOIN finance_audit_engagements e
          ON e.id = s.engagement_id
        LEFT JOIN users auditor
          ON auditor.id = s.audited_by
        LEFT JOIN users finalizer
          ON finalizer.id = s.finalized_by
        WHERE s.tenant_id = ?
          AND s.finance_tenant_id = ?
          AND s.organization_id = ?
          ${yearClause}
        ORDER BY
          s.financial_year_id DESC,
          s.version_number DESC
        `,
      )
      .bind(...bindings)
      .all<Record<string, unknown>>();

    return result.results || [];
  }

  async getSet(params: {
    context: FinancialStatementAuditContext;
    statementSetId: string;
  }) {
    const row = await this.db
      .prepare(
        `
        SELECT
          s.*,
          fy.year_code AS financial_year_code,
          fy.year_name AS financial_year_name,
          e.title AS engagement_title,
          COALESCE(auditor.name, s.audited_by) AS auditor_name,
          COALESCE(finalizer.name, s.finalized_by) AS finalizer_name
        FROM finance_audit_statement_sets s
        LEFT JOIN finance_financial_years fy
          ON fy.id = s.financial_year_id
         AND fy.finance_tenant_id = s.finance_tenant_id
         AND fy.organization_id = s.organization_id
        LEFT JOIN finance_audit_engagements e
          ON e.id = s.engagement_id
        LEFT JOIN users auditor
          ON auditor.id = s.audited_by
        LEFT JOIN users finalizer
          ON finalizer.id = s.finalized_by
        WHERE s.tenant_id = ?
          AND s.finance_tenant_id = ?
          AND s.organization_id = ?
          AND s.id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.statementSetId,
      )
      .first<FinancialStatementAuditSetRow>();

    if (!row) {
      throw new Error("Financial statement audit set was not found.");
    }

    return {
      ...row,
      statement_codes: JSON.parse(String(row.statement_codes_json || "[]")),
      snapshot: JSON.parse(String(row.snapshot_json || "{}")),
    };
  }

  async markAudited(params: {
    context: FinancialStatementAuditContext;
    statementSetId: string;
    conclusion: string;
  }) {
    if (!params.conclusion.trim()) {
      throw new Error("Audit conclusion is required.");
    }

    const current = await this.getSet(params);

    if (current.status !== "DRAFT") {
      throw new Error("Only a draft statement set can be marked audited.");
    }

    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_audit_statement_sets
        SET status = 'AUDITED',
            audit_conclusion = ?,
            audited_by = ?,
            audited_at = ?,
            updated_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.conclusion.trim(),
        params.context.userId,
        now,
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.statementSetId,
      )
      .run();

    return this.getSet(params);
  }

  async finalize(params: {
    context: FinancialStatementAuditContext;
    statementSetId: string;
  }) {
    const current = await this.getSet(params);

    if (current.status !== "AUDITED") {
      throw new Error("The statement set must be audited before finalization.");
    }

    if (current.engagement_id) {
      const unresolved = await this.db
        .prepare(
          `
          SELECT COUNT(*) AS total
          FROM finance_audit_exceptions
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND engagement_id = ?
            AND severity IN ('MATERIAL', 'CRITICAL')
            AND status NOT IN ('ACCEPTED', 'CLOSED')
          `,
        )
        .bind(
          params.context.tenantId,
          params.context.financeTenantId,
          params.context.organizationId,
          current.engagement_id,
        )
        .first<{ total: number }>();

      if (Number(unresolved?.total || 0) > 0) {
        throw new Error(
          "Material or critical audit exceptions must be resolved before finalization.",
        );
      }
    }

    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_audit_statement_sets
        SET status = 'SUPERSEDED',
            updated_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'FINALIZED'
          AND id <> ?
        `,
      )
      .bind(
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        current.financial_year_id,
        params.statementSetId,
      )
      .run();

    await this.db
      .prepare(
        `
        UPDATE finance_audit_statement_sets
        SET status = 'FINALIZED',
            finalized_by = ?,
            finalized_at = ?,
            updated_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.context.userId,
        now,
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.statementSetId,
      )
      .run();

    return this.getSet(params);
  }

  async getErpStatus(params: {
    context: FinancialStatementAuditContext;
    financialYearId: string;
  }) {
    const row = await this.db
      .prepare(
        `
        SELECT
          s.id,
          s.financial_year_id,
          fy.year_code AS financial_year_code,
          fy.year_name AS financial_year_name,
          s.engagement_id,
          e.title AS engagement_title,
          s.version_number,
          s.status,
          s.snapshot_checksum,
          s.audit_conclusion,
          s.audited_at,
          s.finalized_at,
          COALESCE(auditor.name, s.audited_by) AS auditor_name,
          COALESCE(finalizer.name, s.finalized_by) AS finalizer_name
        FROM finance_audit_statement_sets s
        LEFT JOIN finance_financial_years fy
          ON fy.id = s.financial_year_id
         AND fy.finance_tenant_id = s.finance_tenant_id
         AND fy.organization_id = s.organization_id
        LEFT JOIN finance_audit_engagements e
          ON e.id = s.engagement_id
        LEFT JOIN users auditor
          ON auditor.id = s.audited_by
        LEFT JOIN users finalizer
          ON finalizer.id = s.finalized_by
        WHERE s.tenant_id = ?
          AND s.finance_tenant_id = ?
          AND s.organization_id = ?
          AND s.financial_year_id = ?
          AND s.status IN ('AUDITED', 'FINALIZED')
        ORDER BY
          CASE s.status
            WHEN 'FINALIZED' THEN 1
            ELSE 2
          END,
          s.version_number DESC
        LIMIT 1
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.financialYearId,
      )
      .first<Record<string, unknown>>();

    return row || null;
  }
}
