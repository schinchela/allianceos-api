import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type {
  FinanceWorkspacePreference,
  UpsertFinanceWorkspacePreferenceInput,
} from "../types/workspacePreferences.types";

function mapRow(row: any): FinanceWorkspacePreference {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    userId: row.user_id,
    activeFinancialYearId: row.active_financial_year_id,
    activeAccountingPeriodId: row.active_accounting_period_id,
    defaultCurrency: row.default_currency,
    defaultBranchId: row.default_branch_id,
    defaultCostCenterId: row.default_cost_center_id,
    defaultProjectId: row.default_project_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class FinanceWorkspacePreferencesRepository {
  constructor(private readonly db: FinanceD1Database) {}

  async get(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    userId: string;
  }): Promise<FinanceWorkspacePreference | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_workspace_preferences
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND user_id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.userId,
      )
      .first<any>();

    return row ? mapRow(row) : null;
  }

  async upsert(
    input: UpsertFinanceWorkspacePreferenceInput,
  ): Promise<FinanceWorkspacePreference> {
    const existing = await this.get(input);

    const id =
      existing?.id ??
      `fwp_${crypto.randomUUID().replaceAll("-", "")}`;

    await this.db
      .prepare(
        `
        INSERT INTO finance_workspace_preferences (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          user_id,
          active_financial_year_id,
          active_accounting_period_id,
          default_currency,
          default_branch_id,
          default_cost_center_id,
          default_project_id,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT(tenant_id, finance_tenant_id, organization_id, user_id)
        DO UPDATE SET
          active_financial_year_id = excluded.active_financial_year_id,
          active_accounting_period_id = excluded.active_accounting_period_id,
          default_currency = excluded.default_currency,
          default_branch_id = excluded.default_branch_id,
          default_cost_center_id = excluded.default_cost_center_id,
          default_project_id = excluded.default_project_id,
          updated_at = CURRENT_TIMESTAMP
        `,
      )
      .bind(
        id,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.userId,
        input.activeFinancialYearId ?? null,
        input.activeAccountingPeriodId ?? null,
        input.defaultCurrency ?? null,
        input.defaultBranchId ?? null,
        input.defaultCostCenterId ?? null,
        input.defaultProjectId ?? null,
      )
      .run();

    const saved = await this.get(input);

    if (!saved) {
      throw new Error("Workspace preference could not be saved.");
    }

    return saved;
  }
}