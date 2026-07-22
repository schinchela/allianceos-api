export type FinancialAuditCommandCenterCardStatus =
  | "HEALTHY"
  | "INFO"
  | "WARNING"
  | "CRITICAL";

export type FinancialAuditCommandCenterValueType =
  | "COUNT"
  | "PERCENTAGE"
  | "AMOUNT"
  | "TEXT";

export type FinancialAuditCommandCenterAlertSeverity =
  | "INFO"
  | "WARNING"
  | "CRITICAL";

export interface FinancialAuditCommandCenterFilters {
  organizationId: string;
  financialYearId?: string | null;
}

export interface FinancialAuditCommandCenterReportInfo {
  reportCode: "FINANCIAL_AUDIT_COMMAND_CENTER";
  title: string;
  generatedAt: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
}

export interface FinancialAuditCommandCenterSummary {
  totalEngagements: number;
  draftEngagements: number;
  openEngagements: number;
  inProgressEngagements: number;
  readyToCloseEngagements: number;
  closedEngagements: number;
  totalPopulationCount: number;
  requiredSampleCount: number;
  selectedSampleCount: number;
  auditedSampleCount: number;
  pendingReviewCount: number;
  exceptionCount: number;
  openExceptionCount: number;
  managementRespondedCount: number;
  correctionPendingReviewCount: number;
  auditCompletionPercentage: number;
}

export interface FinancialAuditCommandCenterCard {
  code: string;
  label: string;
  value: number | string | null;
  valueType: FinancialAuditCommandCenterValueType;
  status: FinancialAuditCommandCenterCardStatus;
}

export interface FinancialAuditCommandCenterAlert {
  code: string;
  severity: FinancialAuditCommandCenterAlertSeverity;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface FinancialAuditCommandCenterLink {
  code: string;
  label: string;
  route: string;
}

export interface FinancialAuditCommandCenterRecentEngagement {
  id: string;
  title: string;
  auditType: string;
  status: string;
  financialYearId: string;
  totalPopulationCount: number;
  requiredSampleCount: number;
  selectedSampleCount: number;
  auditedSampleCount: number;
  openExceptionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialAuditCommandCenterDataset {
  reportInfo: FinancialAuditCommandCenterReportInfo;
  summary: FinancialAuditCommandCenterSummary;
  cards: FinancialAuditCommandCenterCard[];
  alerts: FinancialAuditCommandCenterAlert[];
  links: FinancialAuditCommandCenterLink[];
  recentEngagements: FinancialAuditCommandCenterRecentEngagement[];
}

export interface FinancialAuditCommandCenterBuildParams {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinancialAuditCommandCenterFilters;
  generatedAt: string;
}