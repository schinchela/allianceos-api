import { createHash } from "node:crypto";
import type {
  IndiaGstNormalizedImportRecord,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";

function stableJson(value: unknown): string {
  if (
    value === null ||
    typeof value !== "object"
  ) {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value
      .map((item) => stableJson(item))
      .join(",")}]`;
  }

  const entries = Object.entries(
    value as Record<string, unknown>,
  )
    .sort(([left], [right]) =>
      left.localeCompare(right),
    )
    .map(
      ([key, item]) =>
        `${JSON.stringify(key)}:${stableJson(
          item,
        )}`,
    );

  return `{${entries.join(",")}}`;
}

export function buildStagingIdempotencyKey(
  datasetId: string,
  sourceVersion: string,
  lawVersion: string,
  record: IndiaGstNormalizedImportRecord,
): string {
  const payload = {
    datasetId,
    sourceVersion,
    lawVersion,
    sourceRecordId:
      record.metadata.sourceRecordId,
    expansionIndex:
      record.metadata.expansionIndex,
    classificationSystem:
      record.classificationSystem,
    classificationCode:
      record.classificationCode,
    matchScope: record.matchScope,
    scheduleCode:
      record.scheduleCode ?? null,
    notificationNumber:
      record.notificationNumber,
    notificationSerialNumber:
      record.notificationSerialNumber ??
      null,
    effectiveFrom:
      record.effectiveFrom ?? null,
    totalGstRate:
      record.totalGstRate,
    taxability:
      record.taxability,
    rateEntryType:
      record.rateEntryType,
    description:
      record.notificationEntryDescription ??
      null,
  };

  return createHash("sha256")
    .update(stableJson(payload), "utf8")
    .digest("hex");
}

export function buildStagingRecordId(
  idempotencyKey: string,
): string {
  return `gststage_${idempotencyKey.slice(
    0,
    32,
  )}`;
}
