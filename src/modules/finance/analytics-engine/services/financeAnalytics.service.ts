import type {
  FinanceInsightStatus,
} from "../entities";
import {
  FinanceAnalyticsRepository,
} from "../repositories";

export class FinanceAnalyticsService {
  constructor(
    private readonly repository:
      FinanceAnalyticsRepository,
  ) {}

  overview(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }) {
    return Promise.all([
      this.repository.summary(params),
      this.repository.list(params),
    ]).then(([summary, insights]) => ({
      summary,
      insights,
    }));
  }

  performance(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }) {
    return this.repository.performance(
      params,
    );
  }

  cashflow(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }) {
    return this.repository.cashflow(
      params,
    );
  }

  workingCapital(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }) {
    return this.repository.workingCapital(
      params,
    );
  }

  profitability(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }) {
    return this.repository.profitability(
      params,
    );
  }

  controls(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }) {
    return this.repository.controls(
      params,
    );
  }

  refresh(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string | null;
  }) {
    return this.repository.generate(params);
  }

  updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    id: string;
    status: FinanceInsightStatus;
    notes?: string | null;
    userId: string | null;
  }) {
    return this.repository.updateStatus(params);
  }
}
