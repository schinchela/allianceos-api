export const INDIA_GST_STATUTORY_LAYERS = [
  "BASE_GST_RATE",
  "EXEMPTION",
  "COMPENSATION_CESS",
  "REVERSE_CHARGE",
  "SPECIAL_LIABILITY",
  "AMENDMENT",
] as const;

export type IndiaGstStatutoryLayer =
  (typeof INDIA_GST_STATUTORY_LAYERS)[number];

export const INDIA_GST_CLASSIFICATION_SYSTEMS = [
  "HSN",
  "SAC",
] as const;

export type IndiaGstClassificationSystem =
  (typeof INDIA_GST_CLASSIFICATION_SYSTEMS)[number];

export const INDIA_GST_SOURCE_TIERS = [
  "OFFICIAL_GAZETTE",
  "CBIC",
  "PROFESSIONAL_BODY_REPRODUCTION",
  "OTHER_AUTHORISED_REPRODUCTION",
] as const;

export type IndiaGstSourceTier =
  (typeof INDIA_GST_SOURCE_TIERS)[number];

export const INDIA_GST_SOURCE_VERIFICATION_STATUSES = [
  "VERIFIED_OFFICIAL",
  "PENDING_OFFICIAL_GAZETTE_CROSSCHECK",
  "MANUALLY_VERIFIED",
  "UNVERIFIED",
] as const;

export type IndiaGstSourceVerificationStatus =
  (typeof INDIA_GST_SOURCE_VERIFICATION_STATUSES)[number];

export const INDIA_GST_NOTIFICATION_TYPES = [
  "CENTRAL_TAX_RATE",
  "INTEGRATED_TAX_RATE",
  "UNION_TERRITORY_TAX_RATE",
  "COMPENSATION_CESS_RATE",
] as const;

export type IndiaGstNotificationType =
  (typeof INDIA_GST_NOTIFICATION_TYPES)[number];

export const INDIA_GST_CLASSIFICATION_EXPRESSION_TYPES = [
  "SINGLE_CODE",
  "MULTIPLE_CODES",
  "CHAPTER",
  "ANY_CHAPTER",
  "CODE_WITH_EXCEPTIONS",
  "ALTERNATIVE_CODES",
  "DESCRIPTION_ONLY",
  "COMPLEX",
] as const;

export type IndiaGstClassificationExpressionType =
  (typeof INDIA_GST_CLASSIFICATION_EXPRESSION_TYPES)[number];

export const INDIA_GST_RATE_ENTRY_TYPES = [
  "STANDARD",
  "CONCESSIONAL",
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "SPECIAL",
  "CESS_ONLY",
] as const;

export type IndiaGstRateEntryType =
  (typeof INDIA_GST_RATE_ENTRY_TYPES)[number];

export const INDIA_GST_TAXABILITIES = [
  "TAXABLE",
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "OUTSIDE_SCOPE",
] as const;

export type IndiaGstTaxability =
  (typeof INDIA_GST_TAXABILITIES)[number];

export const INDIA_GST_CESS_CALCULATION_BASES = [
  "PERCENTAGE_OF_VALUE",
  "FIXED_PER_UNIT",
  "PERCENTAGE_PLUS_FIXED",
  "OTHER",
] as const;

export type IndiaGstCessCalculationBasis =
  (typeof INDIA_GST_CESS_CALCULATION_BASES)[number];

export const INDIA_GST_EXTRACTION_METHODS = [
  "PDF_TEXT_TABLE",
  "PDF_TEXT_LAYOUT",
  "MANUAL_TRANSCRIPTION",
  "OCR",
] as const;

export type IndiaGstExtractionMethod =
  (typeof INDIA_GST_EXTRACTION_METHODS)[number];

export const INDIA_GST_EXTRACTION_CONFIDENCE_LEVELS = [
  "HIGH",
  "MEDIUM",
  "LOW",
] as const;

export type IndiaGstExtractionConfidence =
  (typeof INDIA_GST_EXTRACTION_CONFIDENCE_LEVELS)[number];

export type IndiaGstJsonPrimitive =
  | string
  | number
  | boolean
  | null;

export type IndiaGstJsonValue =
  | IndiaGstJsonPrimitive
  | IndiaGstJsonValue[]
  | {
      [key: string]: IndiaGstJsonValue;
    };

export interface IndiaGstSourceDocumentReference {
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
  sourceUrl?: string;
  retrievedAt?: string;
}

export interface IndiaGstCorrigendumReference {
  reference: string;
  date?: string;
  effect?: string;
}

export interface IndiaGstNotificationReference {
  notificationNumber: string;
  notificationDate: string;
  notificationType: IndiaGstNotificationType;
  notificationSerialNumber: string;
  notificationEntryDescription: string;
  corrigendumReferences?:
    IndiaGstCorrigendumReference[];
  supersedesReferences?: string[];
  amendmentReferences?: string[];
}

export interface IndiaGstEffectivePeriod {
  effectiveFrom: string;
  effectiveTo?: string | null;
}

export interface IndiaGstScheduleReference {
  scheduleCode?: string;
  scheduleName?: string;
  statutoryRateText?: string;
}

export interface IndiaGstClassificationExpression {
  rawClassificationExpression: string;
  expressionType:
    IndiaGstClassificationExpressionType;
  normalizedClassificationCodes: string[];
  includedCodes: string[];
  excludedCodes: string[];
  descriptionRestriction?: string | null;
  unresolvedExpressionParts?: string[];
}

export interface IndiaGstLegalConditions {
  rawConditionText?: string | null;
  requiredConditions: IndiaGstJsonValue[];
  excludedConditions: IndiaGstJsonValue[];
  conditionExpression?: IndiaGstJsonValue | null;
  machineResolvable: boolean;
}

export interface IndiaGstLegalTreatment {
  rateEntryType: IndiaGstRateEntryType;
  taxability: IndiaGstTaxability;
  totalGstRate?: number | null;
  cgstRate?: number | null;
  sgstRate?: number | null;
  igstRate?: number | null;
  utgstRate?: number | null;
  cessRate?: number | null;
  cessAmount?: number | null;
  cessUnitCode?: string | null;
  cessCalculationBasis?:
    | IndiaGstCessCalculationBasis
    | null;
  reverseChargeApplicable?: boolean;
  reverseChargeCategory?: string | null;
  inputTaxCreditAllowed?: boolean | null;
}

export interface IndiaGstExtractionAudit {
  extractionMethod: IndiaGstExtractionMethod;
  extractionConfidence:
    IndiaGstExtractionConfidence;
  extractedAt: string;
  extractorVersion: string;
  manualReviewRequired: boolean;
  manualReviewReasons: string[];
  extractionNotes?: string[];
}

export interface IndiaGstStatutorySourceRecord {
  sourceRecordId: string;
  jurisdiction: "INDIA";
  taxRegime: "GST";
  statutoryLayer: IndiaGstStatutoryLayer;
  classificationSystem:
    IndiaGstClassificationSystem;
  sourceDocument:
    IndiaGstSourceDocumentReference;
  notification: IndiaGstNotificationReference;
  effectivePeriod: IndiaGstEffectivePeriod;
  schedule?: IndiaGstScheduleReference;
  classificationExpression:
    IndiaGstClassificationExpression;
  legalConditions: IndiaGstLegalConditions;
  legalTreatment: IndiaGstLegalTreatment;
  extraction: IndiaGstExtractionAudit;
  rawSourceText: string;
  metadata?: Record<string, IndiaGstJsonValue>;
}

export interface IndiaGstStatutorySourceDataset {
  schemaVersion: "1.0.0";
  datasetId: string;
  jurisdiction: "INDIA";
  taxRegime: "GST";
  sourceDocumentName: string;
  sourceDocumentChecksumSha256: string;
  generatedAt: string;
  generatorName: string;
  generatorVersion: string;
  records: IndiaGstStatutorySourceRecord[];
  metadata?: Record<string, IndiaGstJsonValue>;
}
