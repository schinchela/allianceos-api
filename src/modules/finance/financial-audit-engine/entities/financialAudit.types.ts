export type FinancialAuditEngagementStatus =
  | "DRAFT"
  | "OPEN"
  | "IN_PROGRESS"
  | "READY_TO_CLOSE"
  | "CLOSED"
  | "REOPENED"
  | "VOID";

export type FinancialAuditType =
  | "STATUTORY_AUDIT"
  | "INTERNAL_AUDIT"
  | "TAX_AUDIT"
  | "GST_AUDIT"
  | "DUE_DILIGENCE"
  | "MANAGEMENT_AUDIT"
  | "CUSTOM";

export type FinancialAuditSamplingMethod =
  | "PERCENTAGE"
  | "FIXED_COUNT"
  | "MONETARY_THRESHOLD"
  | "RISK_BASED"
  | "MANUAL";

export type FinancialAuditPopulationSource =
  | "ALL_VOUCHERS"
  | "POSTED_VOUCHERS"
  | "VOUCHER_TYPE"
  | "SOURCE_ENGINE"
  | "DATE_RANGE"
  | "MANUAL_SELECTION";

export type FinancialAuditVoucherReviewStatus =
  | "NOT_REVIEWED"
  | "IN_REVIEW"
  | "AUDITED"
  | "EXCEPTION_RAISED"
  | "CORRECTION_REQUESTED"
  | "CORRECTED_PENDING_REVIEW"
  | "ACCEPTED_WITH_EXCEPTION"
  | "REJECTED";

export type FinancialAuditExceptionStatus =
  | "OPEN"
  | "MANAGEMENT_RESPONDED"
  | "CORRECTED"
  | "ACCEPTED"
  | "REJECTED"
  | "CLOSED";

export type FinancialAuditExceptionSeverity =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "MATERIAL"
  | "CRITICAL";

export type FinancialAuditRiskLevel =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL";

export type FinancialAuditUserRole =
  | "AUDITOR"
  | "AUDIT_MANAGER"
  | "AUDIT_PARTNER"
  | "ERP_PREPARER"
  | "ERP_APPROVER"
  | "ADMIN";

export type FinancialAuditOpinion =
  | "CLEAN"
  | "QUALIFIED"
  | "ADVERSE"
  | "DISCLAIMER"
  | "NOT_APPLICABLE";

export type FinancialAuditEventType =
  | "ENGAGEMENT_CREATED"
  | "ENGAGEMENT_OPENED"
  | "SAMPLE_SELECTED"
  | "VOUCHER_MARKED_IN_REVIEW"
  | "VOUCHER_MARKED_AUDITED"
  | "EXCEPTION_RAISED"
  | "CORRECTION_REQUESTED"
  | "MANAGEMENT_RESPONDED"
  | "EXCEPTION_ACCEPTED"
  | "EXCEPTION_REJECTED"
  | "VOUCHER_REOPENED"
  | "ENGAGEMENT_READY_TO_CLOSE"
  | "ENGAGEMENT_CLOSED"
  | "ENGAGEMENT_REOPENED"
  | "ENGAGEMENT_VOIDED";

export interface FinancialAuditMaterialityConfig {
  overallMateriality: number | null;
  performanceMateriality: number | null;
  trivialThreshold: number | null;
  currencyCode: string | null;
}

export interface FinancialAuditSamplingConfig {
  method: FinancialAuditSamplingMethod;
  samplePercentage: number | null;
  fixedSampleCount: number | null;
  monetaryThreshold: number | null;
  minimumSampleCount: number | null;
  includeHighRiskVouchers: boolean;
  includeEditedVouchers: boolean;
  includeReversedVouchers: boolean;
  includeBackdatedVouchers: boolean;
  includeRoundNumberVouchers: boolean;
  allowManualOverride: boolean;
}

export interface FinancialAuditCloseConfig {
  allowCloseBeforeFullPopulationAudit: boolean;
  requireSampleCompletion: boolean;
  requireAllMaterialExceptionsClosed: boolean;
  requireManagementResponseForExceptions: boolean;
  maximumOpenLowSeverityExceptions: number | null;
  maximumOpenMediumSeverityExceptions: number | null;
  maximumOpenHighSeverityExceptions: number | null;
}

export interface FinancialAuditEngagement {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  auditType: FinancialAuditType;
  title: string;
  description: string | null;
  status: FinancialAuditEngagementStatus;
  populationSource: FinancialAuditPopulationSource;
  sourceEngine: string | null;
  sourceType: string | null;
  fromDate: string | null;
  toDate: string | null;
  samplingConfigJson: string;
  materialityConfigJson: string | null;
  closeConfigJson: string;
  totalPopulationCount: number;
  requiredSampleCount: number;
  selectedSampleCount: number;
  auditedSampleCount: number;
  exceptionCount: number;
  openExceptionCount: number;
  finalOpinion: FinancialAuditOpinion | null;
  finalConclusion: string | null;
  openedAt: string | null;
  closedAt: string | null;
  closedBy: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialAuditEngagementVoucher {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  engagementId: string;
  sourceEngine: string;
  sourceType: string;
  sourceId: string;
  voucherNumber: string | null;
  voucherDate: string | null;
  partyId: string | null;
  accountId: string | null;
  amount: number;
  currencyCode: string | null;
  postingRequestId: string | null;
  ledgerEntryCount: number;
  voucherVersionId: string | null;
  voucherVersionNumber: number | null;
  riskLevel: FinancialAuditRiskLevel;
  riskReason: string | null;
  reviewStatus: FinancialAuditVoucherReviewStatus;
  selectedBy: string | null;
  selectedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  auditedBy: string | null;
  auditedAt: string | null;
  latestKnownVoucherVersionId: string | null;
  latestKnownVoucherVersionNumber: number | null;
  requiresReReview: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialAuditReview {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  engagementId: string;
  engagementVoucherId: string;
  sourceEngine: string;
  sourceType: string;
  sourceId: string;
  voucherVersionId: string | null;
  voucherVersionNumber: number | null;
  reviewStatus: FinancialAuditVoucherReviewStatus;
  reviewNotes: string | null;
  tickMarksJson: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialAuditException {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  engagementId: string;
  engagementVoucherId: string;
  reviewId: string | null;
  severity: FinancialAuditExceptionSeverity;
  status: FinancialAuditExceptionStatus;
  title: string;
  description: string;
  requestedCorrection: string | null;
  managementResponse: string | null;
  managementRespondedBy: string | null;
  managementRespondedAt: string | null;
  auditorConclusion: string | null;
  closedBy: string | null;
  closedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialAuditEvent {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  engagementId: string;
  engagementVoucherId: string | null;
  exceptionId: string | null;
  eventType: FinancialAuditEventType;
  fromStatus: string | null;
  toStatus: string | null;
  message: string | null;
  metadataJson: string | null;
  performedBy: string | null;
  performedAt: string;
}

export interface FinancialAuditAccessPolicy {
  canViewAuditCenter: boolean;
  canViewFinancialAudits: boolean;
  canCreateEngagement: boolean;
  canOpenEngagement: boolean;
  canSelectSamples: boolean;
  canViewVoucherReadOnly: boolean;
  canEditVoucher: false;
  canMarkVoucherAudited: boolean;
  canRaiseException: boolean;
  canRespondToException: boolean;
  canCloseEngagement: boolean;
  canViewApprovalCenter: boolean;
}

export interface CreateFinancialAuditEngagementInput {
  organizationId: string;
  financialYearId: string;
  auditType: FinancialAuditType;
  title: string;
  description?: string | null;
  populationSource: FinancialAuditPopulationSource;
  sourceEngine?: string | null;
  sourceType?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  samplingConfig: FinancialAuditSamplingConfig;
  materialityConfig?: FinancialAuditMaterialityConfig | null;
  closeConfig: FinancialAuditCloseConfig;
}

export interface FinancialAuditEngagementListFilters {
  organizationId: string;
  financialYearId?: string | null;
  status?: FinancialAuditEngagementStatus | null;
  auditType?: FinancialAuditType | null;
}

export interface SelectFinancialAuditSamplesInput {
  organizationId: string;
  engagementId: string;
  manualVoucherIds?: string[];
}

export interface MarkFinancialAuditVoucherAuditedInput {
  organizationId: string;
  engagementVoucherId: string;
  reviewNotes?: string | null;
  tickMarks?: Record<string, unknown> | null;
}

export interface RaiseFinancialAuditExceptionInput {
  organizationId: string;
  engagementVoucherId: string;
  reviewId?: string | null;
  severity: FinancialAuditExceptionSeverity;
  title: string;
  description: string;
  requestedCorrection?: string | null;
}

export interface RespondToFinancialAuditExceptionInput {
  organizationId: string;
  exceptionId: string;
  managementResponse: string;
}

export interface CloseFinancialAuditEngagementInput {
  organizationId: string;
  engagementId: string;
  finalOpinion: FinancialAuditOpinion;
  finalConclusion: string;
}

export interface FinancialAuditCloseReadiness {
  readyToClose: boolean;
  reasons: string[];
  totalPopulationCount: number;
  requiredSampleCount: number;
  selectedSampleCount: number;
  auditedSampleCount: number;
  exceptionCount: number;
  openExceptionCount: number;
}

export interface FinancialAuditContext {
  tenantId: string;
  financeTenantId: string;
  userId: string | null;
  userRole?: FinancialAuditUserRole | null;
}

export interface FinancialAuditValidationResult {
  valid: boolean;
  errors: string[];
}