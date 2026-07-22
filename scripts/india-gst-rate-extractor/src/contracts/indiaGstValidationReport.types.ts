import type { IndiaGstJsonValue } from "./indiaGstStatutorySourceRecord.types.js";

export type IndiaGstValidationSeverity =
  | "ERROR"
  | "WARNING"
  | "INFO";

export interface IndiaGstValidationIssue {
  severity: IndiaGstValidationSeverity;
  code: string;
  message: string;
  sourceRecordId?: string;
  recordIndex?: number;
  field?: string;
  classificationCode?: string;
  metadata?: Record<string, IndiaGstJsonValue>;
}

export interface IndiaGstValidationReport {
  schemaVersion: "1.0.0";
  reportId: string;
  datasetId: string;
  valid: boolean;
  generatedAt: string;
  sourceRecordCount: number;
  normalizedRecordCount?: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  manualReviewCount: number;
  issues: IndiaGstValidationIssue[];
}
