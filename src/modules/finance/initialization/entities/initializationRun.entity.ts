export type FinanceInitializationRunStatus = "STARTED" | "COMPLETED" | "FAILED";

export type FinanceInitializationRunType =
  | "FULL"
  | "CHART_OF_ACCOUNTS"
  | "VOUCHER_TYPES"
  | "NUMBER_SERIES";

export interface FinanceInitializationRunEntity {
  id: string;
  financeTenantId: string;
  organizationId: string;
  runType: FinanceInitializationRunType;
  status: FinanceInitializationRunStatus;
  startedAt: string;
  completedAt: string | null;
  errorMessage: string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  version: number;
}

export interface FinanceInitializationRunRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  run_type: FinanceInitializationRunType;
  status: FinanceInitializationRunStatus;
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  version: number;
}

export function mapFinanceInitializationRunRow(
  row: FinanceInitializationRunRow,
): FinanceInitializationRunEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    runType: row.run_type,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    version: row.version,
  };
}