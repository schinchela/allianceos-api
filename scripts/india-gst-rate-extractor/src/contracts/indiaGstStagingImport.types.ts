import type {
  IndiaGstNormalizedImportDataset,
  IndiaGstNormalizedImportRecord,
} from "./indiaGstNormalizedImportRecord.types.js";

export const INDIA_GST_STAGING_RECORD_STATUSES = [
  "READY_FOR_ACTIVATION",
  "QUARANTINED",
] as const;

export type IndiaGstStagingRecordStatus =
  (typeof INDIA_GST_STAGING_RECORD_STATUSES)[number];

export interface IndiaGstStagingRecord {
  stagingRecordId: string;
  idempotencyKey: string;
  status: IndiaGstStagingRecordStatus;
  automaticActivationAllowed: boolean;
  quarantineReasons: string[];
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  record: IndiaGstNormalizedImportRecord;
}

export interface IndiaGstStagingImportDataset {
  stagingDatasetId: string;
  stagingStatus: "PREPARED";
  preparedAt: string;
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  effectiveFrom: string;
  sourceChecksumSha256: string;
  normalizedRecordCount: number;
  readyForActivationCount: number;
  quarantinedCount: number;
  duplicateCount: number;
  rejectedCount: number;
  activationBlocked: boolean;
  activationBlockReasons: string[];
  records: IndiaGstStagingRecord[];
  sourceDataset: Omit<
    IndiaGstNormalizedImportDataset,
    "records"
  >;
}

export interface IndiaGstStagingImportIssue {
  severity: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  sourceRecordIndex?: number;
  sourceRecordId?: string;
  idempotencyKey?: string;
}

export interface IndiaGstStagingImportResult {
  valid: boolean;
  stagingDataset: IndiaGstStagingImportDataset;
  issues: IndiaGstStagingImportIssue[];
}

export interface IndiaGstStagingImportReport {
  valid: boolean;
  stagingDatasetId: string;
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  normalizedRecordCount: number;
  stagedRecordCount: number;
  readyForActivationCount: number;
  quarantinedCount: number;
  duplicateCount: number;
  rejectedCount: number;
  activationBlocked: boolean;
  activationBlockReasons: string[];
  errorCount: number;
  warningCount: number;
  infoCount: number;
  issues: IndiaGstStagingImportIssue[];
}
