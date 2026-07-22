import { createHash } from "node:crypto";
import type {
  IndiaGstActivationCandidate,
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstStagingImportDataset,
} from "../contracts/indiaGstStagingImport.types.js";

export function buildActivationCandidate(
  staging:
    IndiaGstStagingImportDataset,
  reviewQueue: IndiaGstReviewQueue,
  createdAt = new Date().toISOString(),
): IndiaGstActivationCandidate {
  if (
    reviewQueue
      .sourceStagingDatasetId !==
    staging.stagingDatasetId
  ) {
    throw new Error(
      "Review queue does not belong to the supplied staging dataset.",
    );
  }

  const readyRecords =
    staging.records.filter(
      (record) =>
        record.status ===
        "READY_FOR_ACTIVATION",
    );

  const approvedItems =
    reviewQueue.items.filter(
      (item) =>
        item.status === "APPROVED",
    );

  const rejectedItems =
    reviewQueue.items.filter(
      (item) =>
        item.status === "REJECTED",
    );

  const blockedItems =
    reviewQueue.items.filter(
      (item) =>
        item.status ===
          "PENDING_REVIEW" ||
        item.status ===
          "NEEDS_CORRECTION",
    );

  const activationBlockReasons: string[] =
    [];

  if (
    reviewQueue.pendingReviewCount > 0
  ) {
    activationBlockReasons.push(
      `${reviewQueue.pendingReviewCount} review items remain pending.`,
    );
  }

  if (
    reviewQueue
      .needsCorrectionCount > 0
  ) {
    activationBlockReasons.push(
      `${reviewQueue.needsCorrectionCount} review items require correction.`,
    );
  }

  if (
    reviewQueue.rejectedCount > 0
  ) {
    activationBlockReasons.push(
      `${reviewQueue.rejectedCount} statutory records were rejected and require dataset correction before activation.`,
    );
  }

  const activationBlocked =
    activationBlockReasons.length > 0;

  const records = [
    ...readyRecords,
    ...approvedItems.map(
      (item) => ({
        ...item.stagedRecord,
        automaticActivationAllowed:
          false,
      }),
    ),
  ];

  const idSource = [
    staging.stagingDatasetId,
    reviewQueue.reviewQueueId,
    records
      .map(
        (record) =>
          record.idempotencyKey,
      )
      .sort()
      .join("|"),
  ].join("|");

  return {
    activationCandidateId:
      `gstcandidate_${createHash(
        "sha256",
      )
        .update(idSource, "utf8")
        .digest("hex")
        .slice(0, 32)}`,
    candidateStatus:
      activationBlocked
        ? "BLOCKED"
        : "ELIGIBLE_FOR_MANUAL_ACTIVATION",
    createdAt,
    sourceReviewQueueId:
      reviewQueue.reviewQueueId,
    sourceStagingDatasetId:
      staging.stagingDatasetId,
    sourceDatasetId:
      staging.sourceDatasetId,
    sourceVersion:
      staging.sourceVersion,
    lawVersion: staging.lawVersion,
    effectiveFrom:
      staging.effectiveFrom,
    includedRecordCount:
      records.length,
    automaticallyReadyCount:
      readyRecords.length,
    manuallyApprovedCount:
      approvedItems.length,
    excludedRecordCount:
      rejectedItems.length,
    blockedRecordCount:
      blockedItems.length,
    activationBlocked,
    activationBlockReasons,
    records,
    excludedReviewItems:
      rejectedItems,
  };
}
