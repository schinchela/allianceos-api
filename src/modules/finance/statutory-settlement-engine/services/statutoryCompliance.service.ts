import {
  StatutoryComplianceRepository,
  type CreateStatutoryExceptionInput,
} from "../repositories/statutoryCompliance.repository";

export class StatutoryComplianceService {
  constructor(
    private readonly repository:
      StatutoryComplianceRepository,
  ) {}

  calendar(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    fromDate?: string | null;
    toDate?: string | null;
  }) {
    return this.repository.calendar(
      params,
    );
  }

  synchronizeOverdueExceptions(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    userId: string | null;
  }) {
    return this.repository.synchronizeOverdueExceptions(
      params,
    );
  }

  createException(
    input: CreateStatutoryExceptionInput,
  ) {
    if (
      !input.exceptionCode.trim() ||
      !input.title.trim() ||
      !input.exceptionType.trim()
    ) {
      throw new Error(
        "Exception code, title and type are required.",
      );
    }

    return this.repository.createException(
      input,
    );
  }

  listExceptions(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    status?: string | null;
    severity?: string | null;
  }) {
    return this.repository.listExceptions(
      params,
    );
  }

  updateException(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    status:
      | "OPEN"
      | "IN_REVIEW"
      | "RESOLVED"
      | "DISMISSED";
    ownerUserId?: string | null;
    resolutionNotes?: string | null;
    userId: string | null;
  }) {
    if (
      ["RESOLVED", "DISMISSED"].includes(
        params.status,
      ) &&
      !params.resolutionNotes?.trim()
    ) {
      throw new Error(
        "Resolution notes are required when closing an exception.",
      );
    }

    return this.repository.updateException(
      params,
    );
  }
}
