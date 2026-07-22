import {
  createHash,
} from "node:crypto";
import type {
  IndiaGstActivationCandidate,
} from "../contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstStagingRecord,
} from "../contracts/indiaGstStagingImport.types.js";

function stableValue(
  value: unknown,
): unknown {
  if (Array.isArray(value)) {
    return value.map(stableValue);
  }

  if (
    value !== null &&
    typeof value === "object"
  ) {
    return Object.fromEntries(
      Object.entries(
        value as Record<
          string,
          unknown
        >,
      )
        .sort(([left], [right]) =>
          left.localeCompare(right),
        )
        .map(([key, item]) => [
          key,
          stableValue(item),
        ]),
    );
  }

  return value;
}

export function stableJson(
  value: unknown,
): string {
  return JSON.stringify(
    stableValue(value),
  );
}

export function sha256(
  value: unknown,
): string {
  return createHash("sha256")
    .update(
      stableJson(value),
      "utf8",
    )
    .digest("hex");
}

export function recordsChecksum(
  records: IndiaGstStagingRecord[],
): string {
  return sha256(
    [...records].sort(
      (left, right) =>
        left.idempotencyKey.localeCompare(
          right.idempotencyKey,
        ),
    ),
  );
}

export function candidateChecksum(
  candidate:
    IndiaGstActivationCandidate,
): string {
  return sha256({
    activationCandidateId:
      candidate.activationCandidateId,
    sourceReviewQueueId:
      candidate.sourceReviewQueueId,
    sourceStagingDatasetId:
      candidate.sourceStagingDatasetId,
    sourceDatasetId:
      candidate.sourceDatasetId,
    sourceVersion:
      candidate.sourceVersion,
    lawVersion: candidate.lawVersion,
    effectiveFrom:
      candidate.effectiveFrom,
    includedRecordCount:
      candidate.includedRecordCount,
    automaticallyReadyCount:
      candidate.automaticallyReadyCount,
    manuallyApprovedCount:
      candidate.manuallyApprovedCount,
    recordsChecksum:
      recordsChecksum(
        candidate.records,
      ),
  });
}
