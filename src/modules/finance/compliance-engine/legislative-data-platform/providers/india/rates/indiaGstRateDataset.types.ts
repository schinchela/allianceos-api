import type {
  ClassificationSystem,
} from "../../../classification";

import type {
  LegislativeCessCalculationBasis,
  LegislativeRateEntryType,
  LegislativeRateMatchScope,
  LegislativeTaxability,
} from "../../../rates";

export interface IndiaGstRateSourceRecord {
  classificationSystem:
    | Extract<
        ClassificationSystem,
        "HSN" | "SAC"
      >;
  classificationCode: string;
  classificationId?: string | null;
  matchScope?: LegislativeRateMatchScope;

  rateEntryType: LegislativeRateEntryType;
  taxability: LegislativeTaxability;

  totalGstRate?: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  utgstRate?: number;

  cessRate?: number | null;
  cessAmount?: number | null;
  cessUnitCode?: string | null;
  cessCalculationBasis?:
    | LegislativeCessCalculationBasis
    | null;

  reverseChargeApplicable?: boolean;
  reverseChargeCategory?: string | null;
  inputTaxCreditAllowed?: boolean | null;

  scheduleCode?: string | null;
  scheduleName?: string | null;
  notificationNumber: string;
  notificationDate?: string | null;
  notificationSerialNumber?: string | null;
  notificationEntryDescription?: string | null;

  conditionExpression?:
    | Record<string, unknown>
    | null;
  requiredConditions?:
    | Record<string, unknown>
    | null;
  excludedConditions?:
    | Record<string, unknown>
    | null;
  explanation?: string | null;

  effectiveFrom?: string | null;
  effectiveTo?: string | null;

  sourceNote?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface IndiaGstRateDataset {
  datasetId: string;
  sourceAuthority: string;
  sourceDocumentName: string;
  sourceDocumentReference?: string | null;
  sourceDocumentDate?: string | null;
  sourceVersion: string;
  sourceUrl?: string | null;
  checksumSha256?: string | null;
  lawVersion: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  records: IndiaGstRateSourceRecord[];
  metadata?: Record<string, unknown> | null;
}

export interface IndiaGstRateValidationIssue {
  severity: "ERROR" | "WARNING";
  code: string;
  message: string;
  recordIndex?: number;
  classificationCode?: string;
  field?: string;
}

export interface IndiaGstRateValidationResult {
  valid: boolean;
  sourceRecordCount: number;
  acceptedRecordCount: number;
  rejectedRecordCount: number;
  warningCount: number;
  issues: IndiaGstRateValidationIssue[];
  records: IndiaGstRateSourceRecord[];
}

export interface IndiaGstRateImportInput {
  dataset: IndiaGstRateDataset;
  importedBy?: string | null;
  activate?: boolean;
  chunkSize?: number;
}

export interface IndiaGstRateImportResult {
  batchId: string;
  validationStatus:
    | "VALID"
    | "VALID_WITH_WARNINGS"
    | "INVALID";
  sourceRecordCount: number;
  importedRecordCount: number;
  rejectedRecordCount: number;
  warningCount: number;
  activated: boolean;
  issues: IndiaGstRateValidationIssue[];
}
