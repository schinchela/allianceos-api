export type IndiaGstActivationStatus =
  | "IMPORTING"
  | "ACTIVE"
  | "SUPERSEDED"
  | "ROLLED_BACK"
  | "FAILED";

export interface IndiaGstActivationOperator {
  operatorId: string;
  operatorName?: string;
  reason: string;
  reference?: string;
}

export interface IndiaGstNormalizedRateRecord {
  classificationSystem: string;
  classificationCode: string;
  classificationId?: string;
  matchScope: string;
  automaticActivationAllowed: boolean;
  rateEntryType: string;
  taxability: string;
  totalGstRate: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  utgstRate?: number;
  cessRate?: number;
  cessAmount?: number;
  cessUnitCode?: string;
  cessCalculationBasis?: string;
  reverseChargeApplicable: boolean;
  reverseChargeCategory?: string;
  inputTaxCreditAllowed?: boolean;
  scheduleCode?: string;
  scheduleName?: string;
  notificationNumber: string;
  notificationDate?: string;
  notificationSerialNumber?: string;
  notificationEntryDescription?: string;
  conditionExpression?: unknown;
  requiredConditions?: unknown[];
  excludedConditions?: unknown[];
  explanation?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  sourceNote?: string;
  metadata: Record<string, unknown> & {
    sourceRecordId: string;
  };
}

export interface IndiaGstActivationRecord {
  stagingRecordId: string;
  idempotencyKey: string;
  status: "READY_FOR_ACTIVATION" | "QUARANTINED";
  automaticActivationAllowed: boolean;
  quarantineReasons: string[];
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  record: IndiaGstNormalizedRateRecord;
}

export interface IndiaGstActivationManifest {
  activationId: string;
  activationStatus: "ACTIVE";
  activatedAt: string;
  activatedBy: IndiaGstActivationOperator;
  sourceActivationCandidateId: string;
  sourceReviewQueueId: string;
  sourceStagingDatasetId: string;
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  effectiveFrom: string;
  recordCount: number;
  automaticallyReadyCount: number;
  manuallyApprovedCount: number;
  recordsChecksumSha256: string;
  candidateChecksumSha256: string;
  supersedesActivationId?: string;
  records: IndiaGstActivationRecord[];
}

export interface IndiaGstActivationSummary {
  activationId: string;
  activationStatus: IndiaGstActivationStatus;
  activatedAt: string;
  activatedByOperatorId: string;
  activatedByOperatorName: string | null;
  activationReason: string;
  activationReference: string | null;
  sourceActivationCandidateId: string;
  sourceReviewQueueId: string;
  sourceStagingDatasetId: string;
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  effectiveFrom: string;
  recordCount: number;
  automaticallyReadyCount: number;
  manuallyApprovedCount: number;
  recordsChecksumSha256: string;
  candidateChecksumSha256: string;
  supersedesActivationId: string | null;
  supersededByActivationId: string | null;
  supersededAt: string | null;
  rolledBackAt: string | null;
  rollbackReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IndiaGstRateSearchQuery {
  classificationSystem?: string;
  classificationCode?: string;
  notificationNumber?: string;
  scheduleCode?: string;
  taxability?: string;
  effectiveOn?: string;
  search?: string;
  limit: number;
  offset: number;
}

export interface IndiaGstRateSearchItem {
  activationId: string;
  recordSequence: number;
  idempotencyKey: string;
  sourceRecordId: string;
  classificationSystem: string;
  classificationCode: string;
  classificationId: string | null;
  matchScope: string;
  rateEntryType: string;
  taxability: string;
  totalGstRate: number;
  cgstRate: number | null;
  sgstRate: number | null;
  igstRate: number | null;
  utgstRate: number | null;
  cessRate: number | null;
  cessAmount: number | null;
  cessUnitCode: string | null;
  reverseChargeApplicable: boolean;
  reverseChargeCategory: string | null;
  inputTaxCreditAllowed: boolean | null;
  scheduleCode: string | null;
  scheduleName: string | null;
  notificationNumber: string;
  notificationDate: string | null;
  notificationSerialNumber: string | null;
  notificationEntryDescription: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  automaticActivationAllowed: boolean;
  metadata: unknown;
}

export interface IndiaGstRollbackRequest {
  operatorId: string;
  operatorName?: string;
  reason: string;
  reference?: string;
}


export type IndiaGstDeterminationStatus =
  | "DETERMINED"
  | "MULTIPLE_CANDIDATES"
  | "UNRESOLVED_CONDITIONS"
  | "NOT_FOUND";

export type IndiaGstCandidateApplicability =
  | "APPLIES"
  | "DOES_NOT_APPLY";

export interface IndiaGstCandidateResolution {
  sourceRecordId: string;
  applicability: IndiaGstCandidateApplicability;
  reason: string;
  resolvedBy?: string;
}

export interface IndiaGstMedicineFacts {
  therapeuticOrProphylacticUse?: boolean;
  putUpInMeasuredDoses?: boolean;
  putUpForRetailSale?: boolean;
  heading3002?: boolean;
  heading3005?: boolean;
  heading3006?: boolean;
  coveredByNilRateSerial113?: boolean;
  diagnosticTestKit?: boolean;
  formulationFromBulkDrugs?: boolean;
}

export interface IndiaGstDeterminationFacts {
  medicine?: IndiaGstMedicineFacts;
  candidateResolutions?: IndiaGstCandidateResolution[];
}

export interface IndiaGstRateDeterminationInput {
  classificationSystem: "HSN" | "SAC";
  classificationCode: string;
  description?: string;
  effectiveOn: string;
  supplyType?: "INTRA_STATE" | "INTER_STATE" | "UNION_TERRITORY";
  reverseCharge?: boolean;
  includeWildcardCandidates?: boolean;
  facts?: IndiaGstDeterminationFacts;
}

export interface IndiaGstRateCandidate extends IndiaGstRateSearchItem {
  matchRank: number;
  matchReason: string;
  classificationSpecificity: number;
  descriptionScore: number;
  unresolvedConditions: boolean;
  unresolvedConditionReasons: string[];
  factResolution?: {
    applicability: "APPLIES" | "DOES_NOT_APPLY" | "UNRESOLVED";
    source: "EXPLICIT_CANDIDATE_RESOLUTION" | "STRUCTURED_FACTS" | "NONE";
    reasons: string[];
    missingFacts: string[];
  };
}

export interface IndiaGstProvisionalRate {
  candidateRecordSequence: number;
  sourceRecordId: string;
  classificationCode: string;
  matchScope: string;
  totalGstRate: number;
  cgstRate: number | null;
  sgstRate: number | null;
  igstRate: number | null;
  utgstRate: number | null;
  cessRate: number | null;
  cessAmount: number | null;
  taxability: string;
  reverseChargeApplicable: boolean;
  scheduleCode: string | null;
  scheduleName: string | null;
  notificationNumber: string;
  notificationDate: string | null;
  notificationSerialNumber: string | null;
  notificationEntryDescription: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  provisional: true;
  unresolvedConditionReasons: string[];
}

export interface IndiaGstRateDeterminationResult {
  status: IndiaGstDeterminationStatus;
  activationId: string | null;
  effectiveOn: string;
  classificationSystem: "HSN" | "SAC";
  classificationCode: string;
  description: string | null;
  selected: IndiaGstRateCandidate | null;
  provisionalRate: IndiaGstProvisionalRate | null;
  candidates: IndiaGstRateCandidate[];
  taxBreakup: {
    totalGstRate: number | null;
    cgstRate: number | null;
    sgstRate: number | null;
    igstRate: number | null;
    utgstRate: number | null;
    cessRate: number | null;
    cessAmount: number | null;
  };
  warnings: string[];
  missingFacts: string[];
  explanation: string;
}


export interface IndiaGstCoverageAuditRecord {
  classificationSystem: string;
  classificationCode: string;
  recordCount: number;
  automaticCandidateCount: number;
  manualReviewCandidateCount: number;
  taxableCandidateCount: number;
  exemptCandidateCount: number;
  distinctRateCount: number;
  rates: number[];
  sourceRecordIds: string[];
  risk:
    | "CLEAR"
    | "ONLY_MANUAL_REVIEW"
    | "NO_AUTOMATIC_FALLBACK"
    | "MULTIPLE_AUTOMATIC_RATES";
  reasons: string[];
}

export interface IndiaGstActivationCompletenessAudit {
  activationId: string;
  effectiveOn: string;
  generatedAt: string;
  summary: {
    classificationScopeCount: number;
    clearScopeCount: number;
    riskScopeCount: number;
    onlyManualReviewCount: number;
    noAutomaticFallbackCount: number;
    multipleAutomaticRatesCount: number;
  };
  scopes: IndiaGstCoverageAuditRecord[];
}


export interface IndiaGstActivationPreflight extends IndiaGstActivationCompletenessAudit {
  passed: boolean;
  blockingScopes: IndiaGstCoverageAuditRecord[];
}


export interface IndiaGstActivationPreflightReportScope {
  classificationSystem: string;
  classificationCode: string;
  decision: "PASS" | "BLOCK";
  risk: IndiaGstCoverageAuditRecord["risk"];
  recordCount: number;
  automaticCandidateCount: number;
  manualReviewCandidateCount: number;
  taxableCandidateCount: number;
  exemptCandidateCount: number;
  rates: number[];
  sourceRecordIds: string[];
  reasons: string[];
  recommendedAction: string;
}

export interface IndiaGstActivationPreflightReport {
  activationId: string;
  effectiveOn: string;
  generatedAt: string;
  decision: "SAFE_TO_ACTIVATE" | "BLOCK_ACTIVATION";
  passed: boolean;
  headline: string;
  summary: IndiaGstActivationPreflight["summary"];
  blockingScopeCount: number;
  blockingScopes: IndiaGstActivationPreflightReportScope[];
  reviewedClearScopes: IndiaGstActivationPreflightReportScope[];
  nextActions: string[];
}
