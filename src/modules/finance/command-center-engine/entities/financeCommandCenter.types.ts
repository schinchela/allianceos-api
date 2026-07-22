export type FinanceCommandCenterValueType =
  | "AMOUNT"
  | "COUNT"
  | "PERCENTAGE"
  | "TEXT";

export type FinanceCommandCenterCardStatus =
  | "HEALTHY"
  | "WARNING"
  | "CRITICAL"
  | "INFO";

export type FinanceCommandCenterMetricGroup =
  | "PRIMARY_POSITION"
  | "OPERATIONS_CONTROL"
  | "BALANCE_SHEET"
  | "ADDITIONAL";

export type FinanceCommandCenterMetricCode =
  | "CASH_BANK_BALANCE"
  | "RECEIVABLES_OUTSTANDING"
  | "PAYABLES_OUTSTANDING"
  | "CURRENT_PERIOD_INCOME"
  | "CURRENT_PERIOD_EXPENSES"
  | "OPERATING_RESULT"
  | "TOTAL_ASSETS"
  | "TOTAL_LIABILITIES"
  | "TOTAL_EQUITY"
  | "UNPOSTED_VOUCHERS"
  | "BANK_RECONCILIATION_EXCEPTIONS"
  | "STATUTORY_LIABILITIES_DUE"
  | "ACTIVE_CONTROL_EXCEPTIONS"
  | "POSTED_TODAY";

export type FinanceCommandCenterAlertSeverity =
  | "INFO"
  | "WARNING"
  | "CRITICAL";

export interface FinanceCommandCenterFilters {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  accountingPeriodId?: string | null;
}

export interface FinanceWorkspaceOrganization {
  id: string;
  code: string;
  name: string;
  legalName?: string | null;
  currencyCode: string;
  currencySymbol: string;
}

export interface FinanceWorkspaceUser {
  id: string;
  platformUserId?: string | null;
  displayName: string;
  email?: string | null;
  financeRoleCode?: string | null;
}

export interface FinanceWorkspaceFinancialYear {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
}

export interface FinanceWorkspacePeriod {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
}

export interface FinanceCommandCenterWorkspace {
  organization: FinanceWorkspaceOrganization;
  currentUser: FinanceWorkspaceUser;
  financialYear?: FinanceWorkspaceFinancialYear | null;
  accountingPeriod?: FinanceWorkspacePeriod | null;
}

export interface FinanceCommandCenterReportInfo {
  reportCode: "FINANCE_COMMAND_CENTER";
  title: string;
  generatedAt: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
}

export interface FinanceCommandCenterSummary {
  cashBalance: number;
  bankBalance: number;
  cashAndBankBalance: number;
  totalReceivables: number | null;
  totalPayables: number | null;
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  gstPayable: number | null;
  tdsPayable: number | null;
  draftVouchers: number | null;
  pendingPostings: number | null;
  postedToday: number | null;
}

export interface FinanceCommandCenterCardTrend {
  direction: "UP" | "DOWN" | "FLAT";
  label: string;
  value?: number | null;
}

export interface FinanceCommandCenterCard {
  code: FinanceCommandCenterMetricCode;
  label: string;
  helper: string;
  group: FinanceCommandCenterMetricGroup;
  displayOrder: number;
  value: number | string | null;
  valueType: FinanceCommandCenterValueType;
  available: boolean;
  trend?: FinanceCommandCenterCardTrend | null;
  status?: FinanceCommandCenterCardStatus;
}

export interface FinanceCommandCenterAlert {
  code: string;
  severity: FinanceCommandCenterAlertSeverity;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface FinanceCommandCenterLink {
  code: string;
  label: string;
  route: string;
}

export interface FinanceCommandCenterDataset {
  workspace: FinanceCommandCenterWorkspace;
  reportInfo: FinanceCommandCenterReportInfo;
  summary: FinanceCommandCenterSummary;
  cards: FinanceCommandCenterCard[];
  alerts: FinanceCommandCenterAlert[];
  links: FinanceCommandCenterLink[];
}

export interface FinanceCommandCenterBuildParams {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId?: string | null;
  filters: FinanceCommandCenterFilters;
  generatedAt: string;
}