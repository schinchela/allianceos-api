import type {
  IndiaGstNormalizedImportDataset,
  IndiaGstNormalizedImportRecord,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstStagingImportIssue,
  IndiaGstStagingImportResult,
  IndiaGstStagingRecord,
} from "../contracts/indiaGstStagingImport.types.js";
import {
  buildStagingIdempotencyKey,
  buildStagingRecordId,
} from "./stagingRecordKey.builder.js";

function uniqueStrings(
  values: Array<string | undefined>,
): string[] {
  return [
    ...new Set(
      values.filter(
        (
          value,
        ): value is string =>
          typeof value === "string" &&
          value.trim().length > 0,
      ),
    ),
  ];
}

function quarantineReasons(
  record: IndiaGstNormalizedImportRecord,
): string[] {
  const wildcard =
    record.classificationCode === "*" ||
    record.matchScope === "ANY_CHAPTER";

  return uniqueStrings([
    ...record.metadata.manualReviewReasons,
    record.metadata.manualReviewRequired
      ? "Manual legal review is required."
      : undefined,
    !record.automaticActivationAllowed
      ? "Automatic activation is prohibited."
      : undefined,
    wildcard
      ? "Any Chapter wildcard rules can never be automatically activated."
      : undefined,
  ]);
}

function shouldQuarantine(
  record: IndiaGstNormalizedImportRecord,
): boolean {
  return (
    record.metadata.manualReviewRequired ||
    !record.automaticActivationAllowed ||
    record.classificationCode === "*" ||
    record.matchScope === "ANY_CHAPTER"
  );
}

export function buildGuardedStagingImport(
  dataset: IndiaGstNormalizedImportDataset,
  preparedAt = new Date().toISOString(),
): IndiaGstStagingImportResult {
  const issues: IndiaGstStagingImportIssue[] =
    [];
  const seen = new Set<string>();
  const records: IndiaGstStagingRecord[] =
    [];
  let duplicateCount = 0;
  let rejectedCount = 0;

  dataset.records.forEach(
    (record, sourceRecordIndex) => {
      const idempotencyKey =
        buildStagingIdempotencyKey(
          dataset.datasetId,
          dataset.sourceVersion,
          dataset.lawVersion,
          record,
        );

      if (seen.has(idempotencyKey)) {
        duplicateCount += 1;
        issues.push({
          severity: "INFO",
          code:
            "IDEMPOTENT_DUPLICATE_SKIPPED",
          message:
            "An identical staging record was already prepared and was skipped.",
          sourceRecordIndex,
          sourceRecordId:
            record.metadata.sourceRecordId,
          idempotencyKey,
        });
        return;
      }

      seen.add(idempotencyKey);

      if (
        !record.metadata.sourceRecordId ||
        !record.notificationNumber ||
        !record.classificationCode
      ) {
        rejectedCount += 1;
        issues.push({
          severity: "ERROR",
          code:
            "STAGING_RECORD_REQUIRED_DATA_MISSING",
          message:
            "Record cannot be staged because required provenance or legal fields are missing.",
          sourceRecordIndex,
          sourceRecordId:
            record.metadata.sourceRecordId,
          idempotencyKey,
        });
        return;
      }

      const quarantined =
        shouldQuarantine(record);
      const reasons = quarantined
        ? quarantineReasons(record)
        : [];

      records.push({
        stagingRecordId:
          buildStagingRecordId(
            idempotencyKey,
          ),
        idempotencyKey,
        status: quarantined
          ? "QUARANTINED"
          : "READY_FOR_ACTIVATION",
        automaticActivationAllowed:
          !quarantined &&
          record
            .automaticActivationAllowed,
        quarantineReasons: reasons,
        sourceDatasetId:
          dataset.datasetId,
        sourceVersion:
          dataset.sourceVersion,
        lawVersion: dataset.lawVersion,
        record,
      });
    },
  );

  const readyForActivationCount =
    records.filter(
      (record) =>
        record.status ===
        "READY_FOR_ACTIVATION",
    ).length;

  const quarantinedCount =
    records.filter(
      (record) =>
        record.status ===
        "QUARANTINED",
    ).length;

  const activationBlockReasons =
    uniqueStrings([
      quarantinedCount > 0
        ? `${quarantinedCount} staged records remain quarantined.`
        : undefined,
      rejectedCount > 0
        ? `${rejectedCount} normalized records were rejected during staging.`
        : undefined,
      "The staging CLI never writes or activates a live GST rate version.",
    ]);

  const {
    records: _sourceRecords,
    ...sourceDataset
  } = dataset;

  const stagingDatasetId =
    `gststaging_${dataset.datasetId}_${dataset.sourceVersion}`
      .replace(
        /[^A-Za-z0-9_-]+/gu,
        "_",
      );

  return {
    valid:
      !issues.some(
        (issue) =>
          issue.severity === "ERROR",
      ),
    stagingDataset: {
      stagingDatasetId,
      stagingStatus: "PREPARED",
      preparedAt,
      sourceDatasetId:
        dataset.datasetId,
      sourceVersion:
        dataset.sourceVersion,
      lawVersion: dataset.lawVersion,
      effectiveFrom:
        dataset.effectiveFrom,
      sourceChecksumSha256:
        dataset.checksumSha256,
      normalizedRecordCount:
        dataset.records.length,
      readyForActivationCount,
      quarantinedCount,
      duplicateCount,
      rejectedCount,
      activationBlocked:
        quarantinedCount > 0 ||
        rejectedCount > 0,
      activationBlockReasons,
      records,
      sourceDataset,
    },
    issues,
  };
}
