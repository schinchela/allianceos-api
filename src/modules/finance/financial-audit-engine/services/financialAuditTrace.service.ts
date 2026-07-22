import type {
  FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import {
  FinancialAuditTraceRepository,
} from "../repository/financialAuditTrace.repository";

export class FinancialAuditTraceService {
  private readonly repository:
    FinancialAuditTraceRepository;

  constructor(db: FinanceD1Database) {
    this.repository =
      new FinancialAuditTraceRepository(db);
  }

  async getReadableTrace(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    postingRequestId: string;
  }) {
    const trace =
      await this.repository.getReadableTrace(
        params,
      );

    if (!trace) {
      throw new Error(
        "Posting trace was not found.",
      );
    }

    return trace;
  }
}
