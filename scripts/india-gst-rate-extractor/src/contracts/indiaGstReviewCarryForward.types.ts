import type {
  IndiaGstReviewQueue,
} from "./indiaGstReviewResolution.types.js";

export interface IndiaGstReviewCarryForwardIssue {
  severity: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  priorReviewItemId?: string;
  targetReviewItemId?: string;
  sourceRecordId?: string;
}

export interface IndiaGstReviewCarryForwardResult {
  valid: boolean;
  priorReviewQueueId: string;
  targetReviewQueueId: string;
  priorApprovedCount: number;
  carriedForwardCount: number;
  skippedRejectedCount: number;
  skippedCorrectedRecordCount: number;
  unmatchedPriorApprovalCount: number;
  remainingPendingCount: number;
  errorCount: number;
  warningCount: number;
  issues: IndiaGstReviewCarryForwardIssue[];
  updatedQueue: IndiaGstReviewQueue;
}

export interface IndiaGstReviewCarryForwardOptions {
  correctedSourceRecordIds: string[];
  carriedForwardReviewerId?: string;
  carriedForwardAt?: string;
}
