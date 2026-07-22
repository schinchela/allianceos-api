export interface FinanceWorkspacePreference {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId: string;
  activeFinancialYearId?: string | null;
  activeAccountingPeriodId?: string | null;
  defaultCurrency?: string | null;
  defaultBranchId?: string | null;
  defaultCostCenterId?: string | null;
  defaultProjectId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertFinanceWorkspacePreferenceInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId: string;
  activeFinancialYearId?: string | null;
  activeAccountingPeriodId?: string | null;
  defaultCurrency?: string | null;
  defaultBranchId?: string | null;
  defaultCostCenterId?: string | null;
  defaultProjectId?: string | null;
}