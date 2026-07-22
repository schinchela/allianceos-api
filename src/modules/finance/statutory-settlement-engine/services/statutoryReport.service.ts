import {
  StatutoryReportRepository,
} from "../repositories/statutoryReport.repository";

export class StatutoryReportService {
  constructor(
    private readonly repository:
      StatutoryReportRepository,
  ) {}

  overview(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    return this.repository.overview(
      params,
    );
  }

  liabilityAging(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    return this.repository.liabilityAging(
      params,
    );
  }

  settlementRegister(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    return this.repository.settlementRegister(
      params,
    );
  }

  auditEvidence(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    return this.repository.auditEvidence(
      params,
    );
  }
}
