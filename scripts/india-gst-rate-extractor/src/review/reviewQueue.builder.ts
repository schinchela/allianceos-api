import { createHash } from "node:crypto";
import type {
  IndiaGstReviewItem,
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstStagingImportDataset,
} from "../contracts/indiaGstStagingImport.types.js";

function hashId(
  prefix: string,
  value: string,
): string {
  return `${prefix}_${createHash("sha256")
    .update(value, "utf8")
    .digest("hex")
    .slice(0, 32)}`;
}

function buildReviewItem(
  stagingDatasetId: string,
  stagedRecord: IndiaGstStagingImportDataset["records"][number],
): IndiaGstReviewItem {
  return {
    reviewItemId: hashId(
      "gstreview",
      `${stagingDatasetId}|${stagedRecord.stagingRecordId}`,
    ),
    stagingRecordId:
      stagedRecord.stagingRecordId,
    idempotencyKey:
      stagedRecord.idempotencyKey,
    sourceRecordId:
      stagedRecord.record.metadata
        .sourceRecordId,
    status: "PENDING_REVIEW",
    reviewRequiredReasons:
      stagedRecord.quarantineReasons,
    anyChapterRule:
      stagedRecord.record
        .classificationCode === "*" ||
      stagedRecord.record.matchScope ===
        "ANY_CHAPTER",
    stagedRecord,
    auditHistory: [],
  };
}

export function recalculateReviewQueue(
  queue: IndiaGstReviewQueue,
): IndiaGstReviewQueue {
  const pendingReviewCount =
    queue.items.filter(
      (item) =>
        item.status ===
        "PENDING_REVIEW",
    ).length;
  const approvedCount =
    queue.items.filter(
      (item) =>
        item.status === "APPROVED",
    ).length;
  const rejectedCount =
    queue.items.filter(
      (item) =>
        item.status === "REJECTED",
    ).length;
  const needsCorrectionCount =
    queue.items.filter(
      (item) =>
        item.status ===
        "NEEDS_CORRECTION",
    ).length;

  return {
    ...queue,
    reviewStatus:
      pendingReviewCount === 0 &&
      needsCorrectionCount === 0
        ? "COMPLETE"
        : "OPEN",
    totalReviewItemCount:
      queue.items.length,
    pendingReviewCount,
    approvedCount,
    rejectedCount,
    needsCorrectionCount,
  };
}

export function buildReviewQueue(
  staging:
    IndiaGstStagingImportDataset,
  createdAt = new Date().toISOString(),
): IndiaGstReviewQueue {
  const items = staging.records
    .filter(
      (record) =>
        record.status ===
        "QUARANTINED",
    )
    .map((record) =>
      buildReviewItem(
        staging.stagingDatasetId,
        record,
      ),
    );

  const {
    records: _records,
    ...sourceStagingDataset
  } = staging;

  return recalculateReviewQueue({
    reviewQueueId: hashId(
      "gstreviewqueue",
      `${staging.stagingDatasetId}|${staging.sourceVersion}|${staging.lawVersion}`,
    ),
    reviewStatus: "OPEN",
    createdAt,
    sourceStagingDatasetId:
      staging.stagingDatasetId,
    sourceDatasetId:
      staging.sourceDatasetId,
    sourceVersion:
      staging.sourceVersion,
    lawVersion: staging.lawVersion,
    totalReviewItemCount:
      items.length,
    pendingReviewCount:
      items.length,
    approvedCount: 0,
    rejectedCount: 0,
    needsCorrectionCount: 0,
    items,
    sourceStagingDataset,
  });
}
