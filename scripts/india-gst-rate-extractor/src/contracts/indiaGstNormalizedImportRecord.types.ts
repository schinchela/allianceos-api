import type {
  IndiaGstCessCalculationBasis,
  IndiaGstClassificationSystem,
  IndiaGstJsonValue,
  IndiaGstRateEntryType,
  IndiaGstSourceTier,
  IndiaGstSourceVerificationStatus,
  IndiaGstStatutoryLayer,
  IndiaGstTaxability,
} from "./indiaGstStatutorySourceRecord.types.js";

export const INDIA_GST_NORMALIZED_MATCH_SCOPES = [
  "EXACT",
  "ANY_CHAPTER",
  "PREFIX",
  "CHAPTER",
  "HEADING",
  "SUBHEADING",
  "TARIFF_ITEM",
  "GROUP",
  "CLASS",
  "CODE",
] as const;

export type IndiaGstNormalizedMatchScope =
  (typeof INDIA_GST_NORMALIZED_MATCH_SCOPES)[number];

export interface IndiaGstNormalizedRecordMetadata {
  sourceRecordId: string;
  sourceFile: string;
  sourceFileChecksumSha256: string;
  sourcePage: number;
  sourcePageEnd?: number;
  sourceTable?: string;
  sourceRowSequence?: number;

  sourceAuthority: string;
  sourceTier: IndiaGstSourceTier;
  verificationStatus:
    IndiaGstSourceVerificationStatus;

  notificationType: string;
  statutoryLayer: IndiaGstStatutoryLayer;

  rawClassificationExpression: string;
  normalizedClassificationCodes: string[];
  includedCodes: string[];
  excludedCodes: string[];
  descriptionRestriction?: string | null;
  unresolvedExpressionParts?: string[];

  extractionMethod: string;
  extractionConfidence: string;
  extractorVersion: string;

  manualReviewRequired: boolean;
  manualReviewReasons: string[];
  automaticActivationAllowed: boolean;
  extractionNotes?: string[];

  expansionIndex: number;
  expansionCount: number;

  canonicalSourceFile: string;
  canonicalSourceRecordIndex: number;

  sourceUrl?: string;
  retrievedAt?: string;

  corrigendumReferences?: Array<{
    reference: string;
    date?: string;
    effect?: string;
  }>;

  supersedesReferences?: string[];
  amendmentReferences?: string[];

  [key: string]: unknown;
}

export interface IndiaGstNormalizedImportRecord {
  classificationSystem:
    IndiaGstClassificationSystem;
  classificationCode: string;
  classificationId?: string;

  matchScope: IndiaGstNormalizedMatchScope;

  /**
   * False means this record must never be activated without
   * an explicit legal-review decision.
   */
  automaticActivationAllowed: boolean;

  rateEntryType: IndiaGstRateEntryType;
  taxability: IndiaGstTaxability;

  totalGstRate: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  utgstRate?: number;

  cessRate?: number;
  cessAmount?: number;
  cessUnitCode?: string;
  cessCalculationBasis?:
    IndiaGstCessCalculationBasis;

  reverseChargeApplicable: boolean;
  reverseChargeCategory?: string;
  inputTaxCreditAllowed?: boolean;

  scheduleCode?: string;
  scheduleName?: string;

  notificationNumber: string;
  notificationDate?: string;
  notificationSerialNumber?: string;
  notificationEntryDescription?: string;

  conditionExpression?: IndiaGstJsonValue;
  requiredConditions?: IndiaGstJsonValue[];
  excludedConditions?: IndiaGstJsonValue[];

  explanation?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  sourceNote?: string;

  metadata: IndiaGstNormalizedRecordMetadata;
}

export interface IndiaGstNormalizedImportDatasetMetadata {
  schemaVersion: "1.0.0";
  canonicalDatasetId: string;
  canonicalSourceFile: string;
  canonicalSourceChecksumSha256: string;
  normalizedAt: string;
  normalizerName: string;
  normalizerVersion: string;
  sourceRecordCount: number;
  normalizedRecordCount: number;
  manualReviewRecordCount: number;
  sourceTier?: IndiaGstSourceTier;
  verificationStatus?:
    IndiaGstSourceVerificationStatus;

  [key: string]: IndiaGstJsonValue | undefined;
}

export interface IndiaGstNormalizedImportDataset {
  datasetId: string;
  sourceAuthority: string;
  sourceDocumentName: string;
  sourceDocumentReference: string;
  sourceDocumentDate: string;
  sourceVersion: string;
  sourceUrl: string;
  checksumSha256: string;
  lawVersion: string;
  effectiveFrom: string;
  records: IndiaGstNormalizedImportRecord[];
  metadata: IndiaGstNormalizedImportDatasetMetadata;
}

export interface IndiaGstBackendImportRequest {
  activate: false;
  chunkSize: number;
  dataset: IndiaGstNormalizedImportDataset;
}

export interface IndiaGstNormalizedRecordExpansion {
  sourceRecordId: string;
  sourceRecordIndex: number;
  expansionIndex: number;
  expansionCount: number;
  classificationSystem:
    IndiaGstClassificationSystem;
  classificationCode: string;
  matchScope: IndiaGstNormalizedMatchScope;
  record: IndiaGstNormalizedImportRecord;
}

export interface IndiaGstNormalizationIssue {
  severity: "ERROR" | "WARNING";
  code: string;
  message: string;
  sourceRecordId?: string;
  sourceRecordIndex?: number;
  field?: string;
  classificationCode?: string;
  metadata?: Record<string, IndiaGstJsonValue>;
}

export interface IndiaGstNormalizationResult {
  valid: boolean;
  sourceRecordCount: number;
  normalizedRecordCount: number;
  rejectedSourceRecordCount: number;
  warningCount: number;
  records: IndiaGstNormalizedImportRecord[];
  issues: IndiaGstNormalizationIssue[];
}
