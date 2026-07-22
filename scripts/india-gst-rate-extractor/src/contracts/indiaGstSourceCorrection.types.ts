import type {
  IndiaGstJsonValue,
  IndiaGstStatutorySourceDataset,
  IndiaGstStatutorySourceRecord,
} from "./indiaGstStatutorySourceRecord.types.js";

export interface IndiaGstSourceCorrectionSelector {
  scheduleCode: string;
  notificationSerialNumber: string;
  sourceRecordId?: string;
}

export interface IndiaGstSourceCorrectionExpectation {
  rawClassificationExpression?: string;
  descriptionContains?: string;
  sourcePage?: number;
}

export interface IndiaGstSourceCorrectionPatch {
  notificationEntryDescription?: string;
  rawSourceText?: string;
  sourcePageEnd?: number | null;
  extractionMethod?: "MANUAL_TRANSCRIPTION";
  extractionConfidence?: "HIGH" | "MEDIUM" | "LOW";
  verificationStatus?: "MANUALLY_VERIFIED";
  manualReviewRequired?: boolean;
  manualReviewReasons?: string[];
  extractionNotes?: string[];
  metadata?: Record<string, IndiaGstJsonValue>;
}

export interface IndiaGstSourceCorrection {
  correctionId: string;
  selector: IndiaGstSourceCorrectionSelector;
  expectation: IndiaGstSourceCorrectionExpectation;
  patch: IndiaGstSourceCorrectionPatch;
  authority: string;
  authorityReference: string;
  reason: string;
}

export interface IndiaGstSourceCorrectionIssue {
  severity: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  correctionId?: string;
  sourceRecordId?: string;
}

export interface IndiaGstAppliedSourceCorrection {
  correctionId: string;
  sourceRecordId: string;
  scheduleCode: string;
  notificationSerialNumber: string;
  before: {
    notificationEntryDescription: string;
    rawSourceText: string;
    sourcePageEnd?: number;
  };
  after: {
    notificationEntryDescription: string;
    rawSourceText: string;
    sourcePageEnd?: number;
  };
}

export interface IndiaGstSourceCorrectionResult {
  valid: boolean;
  sourceDatasetId: string;
  correctedDatasetId: string;
  sourceRecordCount: number;
  appliedCorrectionCount: number;
  unchangedRecordCount: number;
  errorCount: number;
  warningCount: number;
  issues: IndiaGstSourceCorrectionIssue[];
  appliedCorrections: IndiaGstAppliedSourceCorrection[];
  correctedDataset: IndiaGstStatutorySourceDataset;
}
