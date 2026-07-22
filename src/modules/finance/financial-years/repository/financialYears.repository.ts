import type {
  CreateAccountingPeriodDto,
  CreateFinancialYearDto,
  UpdateAccountingPeriodDto,
  UpdateFinancialYearDto,
} from "../types/financialYears.types";

type D1 = D1Database;

export class FinancialYearsRepository {
  constructor(private readonly db: D1) {}

  async listFinancialYears(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
  }) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_financial_years
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY start_date DESC
        `,
      )
      .bind(params.tenantId, params.financeTenantId, params.organizationId)
      .all();

    return result.results ?? [];
  }

  async getFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }) {
    return (
      (await this.db
        .prepare(
          `
          SELECT *
          FROM finance_financial_years
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND id = ?
          LIMIT 1
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
        )
        .first()) ?? null
    );
  }

  async getPeriodSummary(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }) {
    const row = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) AS open,
          SUM(CASE WHEN status = 'CLOSED' THEN 1 ELSE 0 END) AS closed,
          SUM(CASE WHEN status = 'LOCKED' THEN 1 ELSE 0 END) AS locked,
          SUM(CASE WHEN is_adjustment_period = 1 THEN 1 ELSE 0 END) AS adjustment
        FROM finance_accounting_periods
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .first<any>();

    return {
      total: Number(row?.total ?? 0),
      open: Number(row?.open ?? 0),
      closed: Number(row?.closed ?? 0),
      locked: Number(row?.locked ?? 0),
      adjustment: Number(row?.adjustment ?? 0),
    };
  }

  async createFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string;
    dto: CreateFinancialYearDto;
  }) {
    const id = crypto.randomUUID();

    if (params.dto.isCurrent) {
      await this.clearCurrentFinancialYear({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.dto.organizationId,
      });
    }

    await this.db
      .prepare(
        `
        INSERT INTO finance_financial_years (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          year_code,
          year_name,
          start_date,
          end_date,
          status,
          is_current,
          is_locked,
          notes,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP, ?)
        `,
      )
      .bind(
        id,
        params.tenantId,
        params.financeTenantId,
        params.dto.organizationId,
        params.dto.yearCode,
        params.dto.yearName,
        params.dto.startDate,
        params.dto.endDate,
        params.dto.status || "OPEN",
        params.dto.isCurrent ? 1 : 0,
        params.dto.notes || null,
        params.userId,
        params.userId,
      )
      .run();

    return id;
  }

  async updateFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
    dto: UpdateFinancialYearDto;
  }) {
    const existing: any = await this.getFinancialYear(params);

    if (!existing) {
      throw new Error("Financial year not found.");
    }

    if (Number(existing.is_locked) === 1) {
      throw new Error("Locked financial years cannot be edited.");
    }

    const next = {
      yearCode: params.dto.yearCode ?? existing.year_code,
      yearName: params.dto.yearName ?? existing.year_name,
      startDate: params.dto.startDate ?? existing.start_date,
      endDate: params.dto.endDate ?? existing.end_date,
      status: params.dto.status ?? existing.status,
      isCurrent:
        params.dto.isCurrent === undefined
          ? Number(existing.is_current) === 1
          : params.dto.isCurrent,
      notes:
        params.dto.notes === undefined ? existing.notes : params.dto.notes,
    };

    if (next.isCurrent) {
      await this.clearCurrentFinancialYear({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
      });
    }

    await this.db
      .prepare(
        `
        UPDATE finance_financial_years
        SET
          year_code = ?,
          year_name = ?,
          start_date = ?,
          end_date = ?,
          status = ?,
          is_current = ?,
          notes = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        next.yearCode,
        next.yearName,
        next.startDate,
        next.endDate,
        next.status,
        next.isCurrent ? 1 : 0,
        next.notes || null,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .run();

    return this.getFinancialYear(params);
  }

  async deleteFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }) {
    await this.db
      .prepare(
        `
        DELETE FROM finance_financial_years
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .run();
  }

  async setFinancialYearStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
    status: "OPEN" | "CLOSED" | "LOCKED";
  }) {
    await this.db
      .prepare(
        `
        UPDATE finance_financial_years
        SET
          status = ?,
          is_locked = CASE WHEN ? = 'LOCKED' THEN 1 ELSE 0 END,
          closed_at = CASE WHEN ? = 'CLOSED' THEN CURRENT_TIMESTAMP ELSE closed_at END,
          closed_by = CASE WHEN ? = 'CLOSED' THEN ? ELSE closed_by END,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.status,
        params.status,
        params.status,
        params.status,
        params.userId,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .run();

    return this.getFinancialYear(params);
  }
    async setCurrentFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
  }) {
    await this.clearCurrentFinancialYear(params);

    await this.db
      .prepare(
        `
        UPDATE finance_financial_years
        SET
          is_current = 1,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .run();

    return this.getFinancialYear(params);
  }

  async clearCurrentFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
  }) {
    await this.db
      .prepare(
        `
        UPDATE finance_financial_years
        SET
          is_current = 0,
          updated_at = CURRENT_TIMESTAMP
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        `,
      )
      .bind(params.tenantId, params.financeTenantId, params.organizationId)
      .run();
  }

  async listAccountingPeriods(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string;
  }) {
    const sql = params.financialYearId
      ? `
        SELECT *
        FROM finance_accounting_periods
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
        ORDER BY period_number ASC
        `
      : `
        SELECT *
        FROM finance_accounting_periods
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY period_number ASC
        `;

    const statement = this.db.prepare(sql);

    const result = params.financialYearId
      ? await statement
          .bind(
            params.tenantId,
            params.financeTenantId,
            params.organizationId,
            params.financialYearId,
          )
          .all()
      : await statement
          .bind(params.tenantId, params.financeTenantId, params.organizationId)
          .all();

    return result.results ?? [];
  }

  async getAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
  }) {
    return (
      (await this.db
        .prepare(
          `
          SELECT *
          FROM finance_accounting_periods
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND id = ?
          LIMIT 1
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.periodId,
        )
        .first()) ?? null
    );
  }

  async createAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string;
    dto: CreateAccountingPeriodDto;
  }) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO finance_accounting_periods (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          period_code,
          period_name,
          period_type,
          period_number,
          quarter_number,
          start_date,
          end_date,
          status,
          is_locked,
          is_adjustment_period,
          notes,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP, ?)
        `,
      )
      .bind(
        id,
        params.tenantId,
        params.financeTenantId,
        params.dto.organizationId,
        params.dto.financialYearId,
        params.dto.periodCode,
        params.dto.periodName,
        params.dto.periodType || "MONTH",
        params.dto.periodNumber,
        params.dto.quarterNumber ?? null,
        params.dto.startDate,
        params.dto.endDate,
        params.dto.status || "OPEN",
        params.dto.isAdjustmentPeriod ? 1 : 0,
        params.dto.notes || null,
        params.userId,
        params.userId,
      )
      .run();

    return id;
  }

  async updateAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
    userId: string;
    dto: UpdateAccountingPeriodDto;
  }) {
    const existing: any = await this.getAccountingPeriod(params);

    if (!existing) {
      throw new Error("Accounting period not found.");
    }

    if (Number(existing.is_locked) === 1) {
      throw new Error("Locked accounting periods cannot be edited.");
    }

    await this.db
      .prepare(
        `
        UPDATE finance_accounting_periods
        SET
          period_code = ?,
          period_name = ?,
          period_type = ?,
          period_number = ?,
          quarter_number = ?,
          start_date = ?,
          end_date = ?,
          status = ?,
          is_adjustment_period = ?,
          notes = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.dto.periodCode ?? existing.period_code,
        params.dto.periodName ?? existing.period_name,
        params.dto.periodType ?? existing.period_type,
        params.dto.periodNumber ?? existing.period_number,
        params.dto.quarterNumber === undefined
          ? existing.quarter_number
          : params.dto.quarterNumber,
        params.dto.startDate ?? existing.start_date,
        params.dto.endDate ?? existing.end_date,
        params.dto.status ?? existing.status,
        params.dto.isAdjustmentPeriod === undefined
          ? existing.is_adjustment_period
          : params.dto.isAdjustmentPeriod
            ? 1
            : 0,
        params.dto.notes === undefined ? existing.notes : params.dto.notes,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.periodId,
      )
      .run();

    return this.getAccountingPeriod(params);
  }

  async deleteAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
  }) {
    await this.db
      .prepare(
        `
        DELETE FROM finance_accounting_periods
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.periodId,
      )
      .run();
  }

  async setAccountingPeriodStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
    userId: string;
    status: "OPEN" | "CLOSED" | "LOCKED";
  }) {
    await this.db
      .prepare(
        `
        UPDATE finance_accounting_periods
        SET
          status = ?,
          is_locked = CASE WHEN ? = 'LOCKED' THEN 1 ELSE 0 END,
          closed_at = CASE WHEN ? = 'CLOSED' THEN CURRENT_TIMESTAMP ELSE closed_at END,
          closed_by = CASE WHEN ? = 'CLOSED' THEN ? ELSE closed_by END,
          locked_at = CASE WHEN ? = 'LOCKED' THEN CURRENT_TIMESTAMP ELSE locked_at END,
          locked_by = CASE WHEN ? = 'LOCKED' THEN ? ELSE locked_by END,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.status,
        params.status,
        params.status,
        params.status,
        params.userId,
        params.status,
        params.status,
        params.userId,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.periodId,
      )
      .run();

    return this.getAccountingPeriod(params);
  }
}