import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  FinancialAuditEngagement,
  FinancialAuditRiskLevel,
} from "../entities";

export interface FinancialAuditPopulationRow {
  postingRequestId: string;
  sourceEngine: string;
  sourceType: string;
  sourceId: string;
  voucherNumber: string | null;
  voucherDate: string;
  amount: number;
  ledgerEntryCount: number;
  postingVersion: number;
  riskLevel: FinancialAuditRiskLevel;
  riskReason: string | null;
}

interface AuditPopulationSqlRow {
  posting_request_id: string;
  source_engine: string;
  source_type: string;
  source_id: string;
  voucher_number: string | null;
  voucher_date: string;
  amount: number;
  ledger_entry_count: number;
  posting_version: number;
  risk_level: FinancialAuditRiskLevel;
  risk_reason: string | null;
}

export class FinancialAuditPopulationRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async countPopulation(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagement: Pick<
      FinancialAuditEngagement,
      | "financialYearId"
      | "populationSource"
      | "sourceEngine"
      | "sourceType"
      | "fromDate"
      | "toDate"
    >;
  }): Promise<number> {
    const query = this.buildPopulationWhere(params);
    const row = await this.first<{ total: number }>(
      `
      SELECT COUNT(*) AS total
      FROM finance_posting_requests pr
      WHERE ${query.where.join(" AND ")}
      `,
      query.bindings,
    );

    return Number(row?.total || 0);
  }

  async listPopulation(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagement: Pick<
      FinancialAuditEngagement,
      | "financialYearId"
      | "populationSource"
      | "sourceEngine"
      | "sourceType"
      | "fromDate"
      | "toDate"
    >;
    limit?: number;
  }): Promise<FinancialAuditPopulationRow[]> {
    const query = this.buildPopulationWhere(params);
    const limit = Math.max(1, Math.min(Number(params.limit || 500), 5000));

    const rows = await this.all<AuditPopulationSqlRow>(
      `
      SELECT
        pr.id AS posting_request_id,
        pr.source_engine AS source_engine,
        pr.source_type AS source_type,
        pr.source_id AS source_id,
        pr.reference_number AS voucher_number,
        pr.posting_date AS voucher_date,
        CASE
          WHEN ABS(COALESCE(pr.total_debit, 0)) >= ABS(COALESCE(pr.total_credit, 0))
            THEN ABS(COALESCE(pr.total_debit, 0))
          ELSE ABS(COALESCE(pr.total_credit, 0))
        END AS amount,
        (
          SELECT COUNT(*)
          FROM finance_ledger_entries le
          WHERE le.posting_request_id = pr.id
            AND le.deleted_at IS NULL
        ) AS ledger_entry_count,
        pr.version AS posting_version,
        CASE
          WHEN pr.status = 'REVERSED' THEN 'HIGH'
          WHEN ABS(COALESCE(pr.total_debit, 0)) >= 100000 THEN 'HIGH'
          WHEN ABS(COALESCE(pr.total_debit, 0)) >= 50000 THEN 'MEDIUM'
          ELSE 'LOW'
        END AS risk_level,
        CASE
          WHEN pr.status = 'REVERSED' THEN 'Reversed posting'
          WHEN ABS(COALESCE(pr.total_debit, 0)) >= 100000 THEN 'High value posting'
          WHEN ABS(COALESCE(pr.total_debit, 0)) >= 50000 THEN 'Medium value posting'
          ELSE NULL
        END AS risk_reason
      FROM finance_posting_requests pr
      WHERE ${query.where.join(" AND ")}
      ORDER BY
        CASE
          WHEN pr.status = 'REVERSED' THEN 1
          WHEN ABS(COALESCE(pr.total_debit, 0)) >= 100000 THEN 2
          WHEN ABS(COALESCE(pr.total_debit, 0)) >= 50000 THEN 3
          ELSE 4
        END ASC,
        amount DESC,
        pr.posting_date ASC,
        pr.created_at ASC
      LIMIT ${limit}
      `,
      query.bindings,
    );

    return rows.map((row) => ({
      postingRequestId: row.posting_request_id,
      sourceEngine: row.source_engine,
      sourceType: row.source_type,
      sourceId: row.source_id,
      voucherNumber: row.voucher_number,
      voucherDate: row.voucher_date,
      amount: Number(row.amount || 0),
      ledgerEntryCount: Number(row.ledger_entry_count || 0),
      postingVersion: Number(row.posting_version || 1),
      riskLevel: row.risk_level,
      riskReason: row.risk_reason,
    }));
  }

  private buildPopulationWhere(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagement: Pick<
      FinancialAuditEngagement,
      | "financialYearId"
      | "populationSource"
      | "sourceEngine"
      | "sourceType"
      | "fromDate"
      | "toDate"
    >;
  }): { where: string[]; bindings: Array<string | number | null> } {
    const where = [
      "pr.tenant_id = ?",
      "pr.finance_tenant_id = ?",
      "pr.organization_id = ?",
      "pr.financial_year_id = ?",
      "pr.deleted_at IS NULL",
      "pr.status IN ('POSTED', 'REVERSED')",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.engagement.financialYearId,
    ];

    if (
      params.engagement.populationSource === "SOURCE_ENGINE" &&
      params.engagement.sourceEngine
    ) {
      where.push("pr.source_engine = ?");
      bindings.push(params.engagement.sourceEngine);
    }

    if (
      params.engagement.populationSource === "VOUCHER_TYPE" &&
      params.engagement.sourceType
    ) {
      where.push("pr.source_type = ?");
      bindings.push(params.engagement.sourceType);
    }

    if (params.engagement.fromDate) {
      where.push("pr.posting_date >= ?");
      bindings.push(params.engagement.fromDate);
    }

    if (params.engagement.toDate) {
      where.push("pr.posting_date <= ?");
      bindings.push(params.engagement.toDate);
    }

    return { where, bindings };
  }
}