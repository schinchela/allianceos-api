import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import { FinancialYearsRepository } from "../repository/financialYears.repository";
import type {
  CreateAccountingPeriodDto,
  CreateFinancialYearDto,
  UpdateAccountingPeriodDto,
  UpdateFinancialYearDto,
} from "../types/financialYears.types";

function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function endOfPreviousDay(date: Date): Date {
  const next = new Date(date);
  next.setDate(next.getDate() - 1);
  return next;
}

function monthName(date: Date): string {
  return date.toLocaleString("en-IN", { month: "long" });
}

function monthCode(date: Date): string {
  return date.toLocaleString("en-IN", { month: "short" }).toUpperCase();
}

function mapFinancialYear(row: any) {
  if (!row) return null;

  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    yearCode: row.year_code,
    yearName: row.year_name,
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status,
    isCurrent: Number(row.is_current || 0) === 1,
    isLocked: Number(row.is_locked || 0) === 1,
    closedAt: row.closed_at,
    closedBy: row.closed_by,
    notes: row.notes,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

function mapAccountingPeriod(row: any) {
  if (!row) return null;

  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    financialYearId: row.financial_year_id,
    periodCode: row.period_code,
    periodName: row.period_name,
    periodType: row.period_type,
    periodNumber: Number(row.period_number || 0),
    quarterNumber:
      row.quarter_number === null || row.quarter_number === undefined
        ? null
        : Number(row.quarter_number),
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status,
    isLocked: Number(row.is_locked || 0) === 1,
    isAdjustmentPeriod: Number(row.is_adjustment_period || 0) === 1,
    closedAt: row.closed_at,
    closedBy: row.closed_by,
    lockedAt: row.locked_at,
    lockedBy: row.locked_by,
    notes: row.notes,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

export class FinancialYearsService extends BaseFinanceService {
  private readonly repository: FinancialYearsRepository;

  constructor(db: D1Database) {
    super();
    this.repository = new FinancialYearsRepository(db);
  }

  async listFinancialYears(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
}) {
  const years = await this.repository.listFinancialYears(params);
  const result = [];

  for (const year of years as any[]) {
    const periodSummary = await this.repository.getPeriodSummary({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      financialYearId: year.id,
    });

    result.push({
      ...mapFinancialYear(year),
      periodSummary,
    });
  }

  return result;
}

 async getFinancialYear(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
}) {
  const year = await this.repository.getFinancialYear(params);

  if (!year) {
    throw new Error("Financial year not found.");
  }

  const [periods, periodSummary] = await Promise.all([
    this.repository.listAccountingPeriods({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      financialYearId: params.financialYearId,
    }),
    this.repository.getPeriodSummary(params),
  ]);

  return {
    year: {
      ...mapFinancialYear(year),
      periodSummary,
    },
    periodSummary,
    periods: periods.map(mapAccountingPeriod),
  };
}

  async createFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string;
    dto: CreateFinancialYearDto;
  }) {
    const id = await this.repository.createFinancialYear(params);

    if (params.dto.generatePeriods !== false) {
      await this.generateMonthlyPeriods({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.dto.organizationId,
        financialYearId: id,
        startDate: params.dto.startDate,
        endDate: params.dto.endDate,
        userId: params.userId,
      });
    }

    const year = await this.repository.getFinancialYear({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.dto.organizationId,
      financialYearId: id,
    });

    return mapFinancialYear(year);
  }

  async updateFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
    dto: UpdateFinancialYearDto;
  }) {
    const year = await this.repository.updateFinancialYear(params);
    return mapFinancialYear(year);
  }

  async deleteFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }) {
    const year: any = await this.repository.getFinancialYear(params);

    if (!year) {
      throw new Error("Financial year not found.");
    }

    if (Number(year.is_locked) === 1 || year.status === "LOCKED") {
      throw new Error("Locked financial years cannot be deleted.");
    }

    await this.repository.deleteFinancialYear(params);

    return {
      deleted: true,
    };
  }

  async openFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
  }) {
    const year = await this.repository.setFinancialYearStatus({
      ...params,
      status: "OPEN",
    });

    return mapFinancialYear(year);
  }

  async closeFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
  }) {
    const year = await this.repository.setFinancialYearStatus({
      ...params,
      status: "CLOSED",
    });

    return mapFinancialYear(year);
  }

  async lockFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
  }) {
    const year = await this.repository.setFinancialYearStatus({
      ...params,
      status: "LOCKED",
    });

    return mapFinancialYear(year);
  }

  async reopenFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
  }) {
    const year = await this.repository.setFinancialYearStatus({
      ...params,
      status: "OPEN",
    });

    return mapFinancialYear(year);
  }

  async setCurrentFinancialYear(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string;
  }) {
    const year = await this.repository.setCurrentFinancialYear(params);
    return mapFinancialYear(year);
  }

  async listAccountingPeriods(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string;
  }) {
    const periods = await this.repository.listAccountingPeriods(params);
    return periods.map(mapAccountingPeriod);
  }

  async createAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string;
    dto: CreateAccountingPeriodDto;
  }) {
    const id = await this.repository.createAccountingPeriod(params);

    const period = await this.repository.getAccountingPeriod({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.dto.organizationId,
      periodId: id,
    });

    return mapAccountingPeriod(period);
  }

  async updateAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
    userId: string;
    dto: UpdateAccountingPeriodDto;
  }) {
    const period = await this.repository.updateAccountingPeriod(params);
    return mapAccountingPeriod(period);
  }

  async deleteAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
  }) {
    const period: any = await this.repository.getAccountingPeriod(params);

    if (!period) {
      throw new Error("Accounting period not found.");
    }

    if (Number(period.is_locked) === 1 || period.status === "LOCKED") {
      throw new Error("Locked accounting periods cannot be deleted.");
    }

    await this.repository.deleteAccountingPeriod(params);

    return {
      deleted: true,
    };
  }

  async openAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
    userId: string;
  }) {
    const period = await this.repository.setAccountingPeriodStatus({
      ...params,
      status: "OPEN",
    });

    return mapAccountingPeriod(period);
  }

  async closeAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
    userId: string;
  }) {
    const period = await this.repository.setAccountingPeriodStatus({
      ...params,
      status: "CLOSED",
    });

    return mapAccountingPeriod(period);
  }

  async lockAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
    userId: string;
  }) {
    const period = await this.repository.setAccountingPeriodStatus({
      ...params,
      status: "LOCKED",
    });

    return mapAccountingPeriod(period);
  }

  async reopenAccountingPeriod(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodId: string;
    userId: string;
  }) {
    const period = await this.repository.setAccountingPeriodStatus({
      ...params,
      status: "OPEN",
    });

    return mapAccountingPeriod(period);
  }

  private async generateMonthlyPeriods(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    startDate: string;
    endDate: string;
    userId: string;
  }) {
    const start = new Date(params.startDate);
    const end = new Date(params.endDate);

    let cursor = new Date(start);
    let periodNumber = 1;

    while (cursor <= end && periodNumber <= 12) {
      const periodStart = new Date(cursor);
      const nextMonthStart = addMonths(periodStart, 1);
      const periodEndCandidate = endOfPreviousDay(nextMonthStart);
      const periodEnd =
        periodEndCandidate > end ? new Date(end) : periodEndCandidate;

      const month = monthName(periodStart);
      const year = periodStart.getFullYear();
      const periodCode = `${monthCode(periodStart)}-${year}`;
      const quarterNumber = Math.ceil(periodNumber / 3);

      await this.repository.createAccountingPeriod({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        userId: params.userId,
        dto: {
          organizationId: params.organizationId,
          financialYearId: params.financialYearId,
          periodCode,
          periodName: `${month} ${year}`,
          periodType: "MONTH",
          periodNumber,
          quarterNumber,
          startDate: toDateOnly(periodStart),
          endDate: toDateOnly(periodEnd),
          status: "OPEN",
          isAdjustmentPeriod: false,
        },
      });

      cursor = addMonths(cursor, 1);
      periodNumber += 1;
    }

    await this.repository.createAccountingPeriod({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      userId: params.userId,
      dto: {
        organizationId: params.organizationId,
        financialYearId: params.financialYearId,
        periodCode: `ADJ-${end.getFullYear()}`,
        periodName: "Year-end Adjustments",
        periodType: "ADJUSTMENT",
        periodNumber: 99,
        quarterNumber: null,
        startDate: params.endDate,
        endDate: params.endDate,
        status: "OPEN",
        isAdjustmentPeriod: true,
      },
    });
  }
}