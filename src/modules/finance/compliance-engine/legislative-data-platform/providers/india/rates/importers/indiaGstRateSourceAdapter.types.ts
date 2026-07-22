import type {
  IndiaGstRateDataset,
  IndiaGstRateSourceRecord,
} from "../indiaGstRateDataset.types";

export type IndiaGstRateSourceFormat =
  | "CSV"
  | "JSON";

export interface IndiaGstRateColumnMapping {
  classificationSystem: string;
  classificationCode: string;
  classificationId?: string;
  matchScope?: string;

  rateEntryType?: string;
  taxability?: string;

  totalGstRate?: string;
  cgstRate?: string;
  sgstRate?: string;
  igstRate?: string;
  utgstRate?: string;

  cessRate?: string;
  cessAmount?: string;
  cessUnitCode?: string;
  cessCalculationBasis?: string;

  reverseChargeApplicable?: string;
  reverseChargeCategory?: string;
  inputTaxCreditAllowed?: string;

  scheduleCode?: string;
  scheduleName?: string;
  notificationNumber: string;
  notificationDate?: string;
  notificationSerialNumber?: string;
  notificationEntryDescription?: string;

  conditionExpressionJson?: string;
  requiredConditionsJson?: string;
  excludedConditionsJson?: string;
  explanation?: string;

  effectiveFrom?: string;
  effectiveTo?: string;
  sourceNote?: string;
}

export interface IndiaGstRateSourceContext {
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
  metadata?: Record<string, unknown> | null;
}

export interface IndiaGstRateSourceParseInput {
  content: string;
  context: IndiaGstRateSourceContext;
  mapping?: IndiaGstRateColumnMapping;
}

export interface IndiaGstRateSourceParseIssue {
  severity: "ERROR" | "WARNING";
  code: string;
  message: string;
  rowNumber?: number;
  field?: string;
  rawValue?: string;
}

export interface IndiaGstRateSourceParseResult {
  valid: boolean;
  sourceRowCount: number;
  acceptedRowCount: number;
  rejectedRowCount: number;
  issues: IndiaGstRateSourceParseIssue[];
  dataset: IndiaGstRateDataset | null;
  rejectedRecords: Array<{
    rowNumber: number;
    raw: Record<string, unknown>;
    issues: IndiaGstRateSourceParseIssue[];
  }>;
}

export interface IndiaGstRateSourceAdapter {
  readonly format: IndiaGstRateSourceFormat;

  parse(
    input: IndiaGstRateSourceParseInput,
  ): IndiaGstRateSourceParseResult;
}

export interface IndiaGstRateJsonEnvelope {
  records:
    | IndiaGstRateSourceRecord[]
    | Record<string, unknown>[];
  metadata?: Record<string, unknown> | null;
}
