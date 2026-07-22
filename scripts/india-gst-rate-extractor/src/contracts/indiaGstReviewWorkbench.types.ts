import type {
  IndiaGstReviewDecisionInput,
  IndiaGstReviewQueue,
} from "./indiaGstReviewResolution.types.js";

export const INDIA_GST_WORKBENCH_DECISIONS = [
  "APPROVED",
  "REJECTED",
  "NEEDS_CORRECTION",
] as const;

export type IndiaGstWorkbenchDecision =
  (typeof INDIA_GST_WORKBENCH_DECISIONS)[number];

export interface IndiaGstReviewWorkbenchRow {
  reviewItemId: string;
  currentStatus: string;
  scheduleCode: string;
  scheduleName: string;
  notificationSerialNumber: string;
  classificationExpression: string;
  normalizedClassificationCode: string;
  matchScope: string;
  statutoryDescription: string;
  totalGstRate: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  sourcePage: number;
  sourcePageEnd?: number;
  sourceRecordId: string;
  rawSourceText: string;
  reviewReasons: string;
  anyChapterRule: boolean;
  proposedDecision: string;
  reviewerId: string;
  reviewedAt: string;
  decisionReason: string;
  legalNote: string;
  decisionReference: string;
}

export interface IndiaGstReviewWorkbookImportIssue {
  severity: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  rowNumber?: number;
  reviewItemId?: string;
}

export interface IndiaGstReviewWorkbookImportResult {
  valid: boolean;
  originalPendingCount: number;
  decisionRowCount: number;
  appliedDecisionCount: number;
  skippedBlankDecisionCount: number;
  errorCount: number;
  warningCount: number;
  issues: IndiaGstReviewWorkbookImportIssue[];
  updatedQueue: IndiaGstReviewQueue;
}

export interface ParsedReviewWorkbookDecisions {
  decisions: Array<{
    rowNumber: number;
    decision: IndiaGstReviewDecisionInput;
  }>;
  skippedBlankDecisionCount: number;
  issues: IndiaGstReviewWorkbookImportIssue[];
}
