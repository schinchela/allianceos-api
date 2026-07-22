import type {
  BalanceSheetReport,
  BankBookReport,
  CashBookReport,
  FinanceReportFilter,
  ProfitAndLossReport,
} from "../../reporting-engine/entities/reporting.types";
import { ReportingRepository } from "../../reporting-engine/repositories/reporting.repository";
import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

export interface FinanceCommandCenterReportBundle {
  cashBook: CashBookReport;
  bankBook: BankBookReport;
  balanceSheet: BalanceSheetReport;
  profitAndLoss: ProfitAndLossReport;
}

export interface FinanceCommandCenterRepositoryParams {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
  generatedAt: string;
}

export class FinanceCommandCenterRepository extends BaseFinanceRepository {
  private readonly reportingRepository: ReportingRepository;

  constructor(db: FinanceD1Database) {
    super(db);
    this.reportingRepository = new ReportingRepository(db);
  }

  async getCommandCenterReports(
    params: FinanceCommandCenterRepositoryParams,
  ): Promise<FinanceCommandCenterReportBundle> {
    const reportParams = {
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      filters: params.filters,
      generatedAt: params.generatedAt,
    };

    const [cashBook, bankBook, balanceSheet, profitAndLoss] =
      await Promise.all([
        this.reportingRepository.getCashBook(reportParams),
        this.reportingRepository.getBankBook(reportParams),
        this.reportingRepository.getBalanceSheet(reportParams),
        this.reportingRepository.getProfitAndLoss(reportParams),
      ]);

    return {
      cashBook,
      bankBook,
      balanceSheet,
      profitAndLoss,
    };
  }

   async getWorkspaceContext(params: {
    tenantId: string;
    financeTenantId: string;
    accountingPeriodId?: string | null;
    organizationId: string;
    userId?: string | null;
  }) {

    const preference = params.userId
  ? await this.db
      .prepare(
        `
        SELECT active_financial_year_id, active_accounting_period_id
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
      .first<any>()
  : null;

    const organization = await this.db
      .prepare(
        `
        SELECT
          id,
          organization_code,
          organization_name,
          legal_name,
          base_currency,
          currency_symbol
        FROM finance_organizations
        WHERE id = ?
          AND finance_tenant_id = ?
          AND deleted_at IS NULL
        LIMIT 1
        `,
      )
      .bind(params.organizationId, params.financeTenantId)
      .first<any>();

    const platformUser = params.userId
      ? await this.db
          .prepare(
            `
            SELECT id, name, email
            FROM users
            WHERE id = ?
            LIMIT 1
            `,
          )
          .bind(params.userId)
          .first<any>()
      : null;

    const financeUser = params.userId
      ? await this.db
          .prepare(
            `
            SELECT
              id,
              platform_user_id,
              display_name,
              finance_role_code
            FROM finance_users
            WHERE platform_user_id = ?
              AND finance_tenant_id = ?
              AND status = 'ACTIVE'
            LIMIT 1
            `,
          )
          .bind(params.userId, params.financeTenantId)
          .first<any>()
      : null;

    const financialYear = preference?.active_financial_year_id
  ? await this.db
      .prepare(
        `
        SELECT id, year_code, year_name, start_date, end_date, status
        FROM finance_financial_years
        WHERE id = ?
          AND tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        LIMIT 1
        `,
      )
      .bind(
        preference.active_financial_year_id,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
      )
      .first<any>()
  : await this.db
      .prepare(
        `
        SELECT id, year_code, year_name, start_date, end_date, status
        FROM finance_financial_years
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND is_current = 1
        LIMIT 1
        `,
      )
      .bind(params.tenantId, params.financeTenantId, params.organizationId)
      .first<any>();

    const selectedAccountingPeriodId =
  params.accountingPeriodId ?? preference?.active_accounting_period_id ?? null;

const accountingPeriod = financialYear
  ? selectedAccountingPeriodId
    ? await this.db
        .prepare(
          `
          SELECT id, period_name, start_date, end_date, status
          FROM finance_accounting_periods
          WHERE id = ?
            AND tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
          LIMIT 1
          `,
        )
        .bind(
          selectedAccountingPeriodId,
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          financialYear.id,
        )
        .first<any>()
    : await this.db
        .prepare(
          `
          SELECT id, period_name, start_date, end_date, status
          FROM finance_accounting_periods
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
            AND status != 'LOCKED'
          ORDER BY
            CASE
              WHEN date('now') BETWEEN date(start_date) AND date(end_date) THEN 0
              WHEN status = 'OPEN' THEN 1
              ELSE 2
            END,
            start_date DESC
          LIMIT 1
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          financialYear.id,
        )
        .first<any>()
  : null;
    return {
      organization: {
        id: organization?.id ?? params.organizationId,
        code: organization?.organization_code ?? "ORG",
        name: organization?.organization_name ?? "Organization",
        legalName: organization?.legal_name ?? null,
        currencyCode: organization?.base_currency ?? "INR",
        currencySymbol: organization?.currency_symbol ?? "₹",
      },
      currentUser: {
        id: financeUser?.id ?? platformUser?.id ?? params.userId ?? "user",
        platformUserId: financeUser?.platform_user_id ?? platformUser?.id ?? null,
        displayName:
          financeUser?.display_name ??
          platformUser?.name ??
          platformUser?.email ??
          "User",
        email: platformUser?.email ?? null,
        financeRoleCode: financeUser?.finance_role_code ?? null,
      },
      financialYear: financialYear
        ? {
            id: financialYear.id,
            code: financialYear.year_code,
            name: financialYear.year_name,
            startDate: financialYear.start_date,
            endDate: financialYear.end_date,
            status: financialYear.status,
          }
        : null,
      accountingPeriod: accountingPeriod
        ? {
            id: accountingPeriod.id,
            name: accountingPeriod.period_name,
            startDate: accountingPeriod.start_date,
            endDate: accountingPeriod.end_date,
            status: accountingPeriod.status,
          }
        : null,
    };
  }
}