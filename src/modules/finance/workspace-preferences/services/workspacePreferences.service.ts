import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import { FinanceWorkspacePreferencesRepository } from "../repository/workspacePreferences.repository";
import type { UpsertFinanceWorkspacePreferenceInput } from "../types/workspacePreferences.types";

export class FinanceWorkspacePreferencesService {
  private readonly repository: FinanceWorkspacePreferencesRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new FinanceWorkspacePreferencesRepository(db);
  }

  get(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    userId: string;
  }) {
    return this.repository.get(params);
  }

  async upsert(input: UpsertFinanceWorkspacePreferenceInput) {
    if (!input.userId) {
      throw new FinanceValidationError({
        userId: "User is required to save workspace preferences.",
      });
    }

    if (input.activeAccountingPeriodId) {
      const period = await this.repository["db"]
        .prepare(
          `
          SELECT id, status
          FROM finance_accounting_periods
          WHERE id = ?
            AND tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
          LIMIT 1
          `,
        )
        .bind(
          input.activeAccountingPeriodId,
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
        )
        .first<any>();

      if (!period) {
        throw new FinanceValidationError({
          activeAccountingPeriodId: "Accounting period was not found.",
        });
      }

      if (period.status === "LOCKED") {
        throw new FinanceValidationError({
          activeAccountingPeriodId:
            "Locked accounting periods cannot be selected as active working period.",
        });
      }
    }

    return this.repository.upsert(input);
  }
}