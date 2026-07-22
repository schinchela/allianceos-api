export type FinanceInitializationRunType =
  | "FULL"
  | "CHART_OF_ACCOUNTS"
  | "VOUCHER_TYPES"
  | "NUMBER_SERIES";

export interface RunFinanceInitializationDto {
  runType: FinanceInitializationRunType;

  /**
   * Optional list of seeders.
   * If omitted, the template determines the execution.
   */
  seeders?: string[];

  /**
   * Future:
   * ASSOCIATION
   * COMPANY
   * NGO
   * MANUFACTURING
   * etc.
   */
  templateCode?: string;

  /**
   * Force rerun.
   * Default false.
   */
  force?: boolean;
}

export interface FinanceInitializationStatusDto {
  financeTenantId: string;
  organizationId: string;

  initialized: boolean;

  chartOfAccountsInitialized: boolean;
  voucherTypesInitialized: boolean;
  numberSeriesInitialized: boolean;

  lastRunId: string | null;
  lastRunStatus: string | null;
  lastRunStartedAt: string | null;
  lastRunCompletedAt: string | null;
}

export interface FinanceInitializationSummaryDto {
  created: number;
  updated: number;
  skipped: number;
  warnings: string[];
}

export interface FinanceInitializationResultDto {
  success: boolean;

  chartOfAccounts: FinanceInitializationSummaryDto;

  voucherTypes: FinanceInitializationSummaryDto;

  numberSeries: FinanceInitializationSummaryDto;

  startedAt: string;

  completedAt: string;

  durationMs: number;
}