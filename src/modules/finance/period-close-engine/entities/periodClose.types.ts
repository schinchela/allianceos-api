export type FinancePeriodLockScope =
  | "FINANCIAL_YEAR"
  | "MONTH"
  | "QUARTER"
  | "CUSTOM_PERIOD";

export type FinancePeriodLockStatus =
  | "DRAFT"
  | "ACTIVE"
  | "RELEASED"
  | "VOID";

export type FinancePeriodCloseAction =
  | "LOCK"
  | "RELEASE"
  | "VOID";

export interface FinancePeriodLock {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  scope: FinancePeriodLockScope;
  periodCode: string;
  fromDate: string;
  toDate: string;
  status: FinancePeriodLockStatus;
  reason: string | null;
  metadataJson: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  releasedBy: string | null;
  releasedAt: string | null;
  voidedBy: string | null;
  voidedAt: string | null;
}

export interface FinancePeriodLockAudit {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  periodLockId: string;
  action: FinancePeriodCloseAction;
  fromStatus: FinancePeriodLockStatus | null;
  toStatus: FinancePeriodLockStatus;
  reason: string | null;
  metadataJson: string | null;
  performedBy: string | null;
  performedAt: string;
}

export interface CreateFinancePeriodLockInput {
  organizationId: string;
  financialYearId: string;
  scope: FinancePeriodLockScope;
  periodCode: string;
  fromDate: string;
  toDate: string;
  reason?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface ReleaseFinancePeriodLockInput {
  organizationId: string;
  reason?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface VoidFinancePeriodLockInput {
  organizationId: string;
  reason?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface FinancePeriodLockListFilters {
  organizationId: string;
  financialYearId?: string | null;
  status?: FinancePeriodLockStatus | null;
  scope?: FinancePeriodLockScope | null;
  fromDate?: string | null;
  toDate?: string | null;
}

export interface FinancePeriodLockCheckInput {
  organizationId: string;
  financialYearId: string;
  postingDate: string;
}

export interface FinancePeriodLockCheckResult {
  locked: boolean;
  lock: FinancePeriodLock | null;
  message: string | null;
}

export interface FinancePeriodCloseContext {
  tenantId: string;
  financeTenantId: string;
  userId: string | null;
}

export interface FinancePeriodLockValidationResult {
  valid: boolean;
  errors: string[];
}