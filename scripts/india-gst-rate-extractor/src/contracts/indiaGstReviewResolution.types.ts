import type {
  IndiaGstStagingImportDataset,
  IndiaGstStagingRecord,
} from "./indiaGstStagingImport.types.js";

export const INDIA_GST_REVIEW_STATUSES = [
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED",
  "NEEDS_CORRECTION",
] as const;

export type IndiaGstReviewStatus =
  (typeof INDIA_GST_REVIEW_STATUSES)[number];

export interface IndiaGstReviewAuditEvent {
  eventId: string;
  previousStatus: IndiaGstReviewStatus;
  nextStatus: IndiaGstReviewStatus;
  reviewerId: string;
  reviewedAt: string;
  reason: string;
  legalNote?: string;
  decisionReference?: string;
}

export interface IndiaGstReviewItem {
  reviewItemId: string;
  stagingRecordId: string;
  idempotencyKey: string;
  sourceRecordId: string;
  status: IndiaGstReviewStatus;
  reviewRequiredReasons: string[];
  anyChapterRule: boolean;
  stagedRecord: IndiaGstStagingRecord;
  auditHistory: IndiaGstReviewAuditEvent[];
}

export interface IndiaGstReviewQueue {
  reviewQueueId: string;
  reviewStatus: "OPEN" | "COMPLETE";
  createdAt: string;
  sourceStagingDatasetId: string;
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  totalReviewItemCount: number;
  pendingReviewCount: number;
  approvedCount: number;
  rejectedCount: number;
  needsCorrectionCount: number;
  items: IndiaGstReviewItem[];
  sourceStagingDataset: Omit<
    IndiaGstStagingImportDataset,
    "records"
  >;
}

export interface IndiaGstReviewDecisionInput {
  reviewItemId: string;
  decision:
    | "APPROVED"
    | "REJECTED"
    | "NEEDS_CORRECTION";
  reviewerId: string;
  reviewedAt: string;
  reason: string;
  legalNote?: string;
  decisionReference?: string;
}

export interface IndiaGstReviewIssue {
  severity: "ERROR" | "WARNING" | "INFO";
  code: string;
  message: string;
  reviewItemId?: string;
  stagingRecordId?: string;
}

export interface IndiaGstActivationCandidate {
  activationCandidateId: string;
  candidateStatus:
    | "ELIGIBLE_FOR_MANUAL_ACTIVATION"
    | "BLOCKED";
  createdAt: string;
  sourceReviewQueueId: string;
  sourceStagingDatasetId: string;
  sourceDatasetId: string;
  sourceVersion: string;
  lawVersion: string;
  effectiveFrom: string;
  includedRecordCount: number;
  automaticallyReadyCount: number;
  manuallyApprovedCount: number;
  excludedRecordCount: number;
  blockedRecordCount: number;
  activationBlocked: boolean;
  activationBlockReasons: string[];
  records: IndiaGstStagingRecord[];
  excludedReviewItems: IndiaGstReviewItem[];
}
