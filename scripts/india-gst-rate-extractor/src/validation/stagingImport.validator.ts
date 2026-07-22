import type {
  IndiaGstStagingImportDataset,
  IndiaGstStagingImportIssue,
} from "../contracts/indiaGstStagingImport.types.js";

export function validateStagingImportDataset(
  dataset: IndiaGstStagingImportDataset,
): IndiaGstStagingImportIssue[] {
  const issues: IndiaGstStagingImportIssue[] =
    [];
  const ids = new Set<string>();
  const keys = new Set<string>();

  dataset.records.forEach(
    (staged, sourceRecordIndex) => {
      if (
        ids.has(staged.stagingRecordId)
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "DUPLICATE_STAGING_RECORD_ID",
          message:
            "Duplicate staging record ID detected.",
          sourceRecordIndex,
          sourceRecordId:
            staged.record.metadata
              .sourceRecordId,
          idempotencyKey:
            staged.idempotencyKey,
        });
      }

      ids.add(staged.stagingRecordId);

      if (keys.has(staged.idempotencyKey)) {
        issues.push({
          severity: "ERROR",
          code:
            "DUPLICATE_STAGING_IDEMPOTENCY_KEY",
          message:
            "Duplicate staging idempotency key detected.",
          sourceRecordIndex,
          sourceRecordId:
            staged.record.metadata
              .sourceRecordId,
          idempotencyKey:
            staged.idempotencyKey,
        });
      }

      keys.add(staged.idempotencyKey);

      const wildcard =
        staged.record
          .classificationCode === "*" ||
        staged.record.matchScope ===
          "ANY_CHAPTER";

      if (
        staged.status ===
          "QUARANTINED" &&
        staged
          .automaticActivationAllowed
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "QUARANTINED_RECORD_ACTIVATION_ALLOWED",
          message:
            "A quarantined staging record cannot allow automatic activation.",
          sourceRecordIndex,
          sourceRecordId:
            staged.record.metadata
              .sourceRecordId,
          idempotencyKey:
            staged.idempotencyKey,
        });
      }

      if (
        staged.status ===
          "READY_FOR_ACTIVATION" &&
        (
          staged.record.metadata
            .manualReviewRequired ||
          !staged.record
            .automaticActivationAllowed ||
          wildcard
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "UNSAFE_RECORD_MARKED_READY",
          message:
            "A review-required, wildcard or activation-prohibited record was marked ready.",
          sourceRecordIndex,
          sourceRecordId:
            staged.record.metadata
              .sourceRecordId,
          idempotencyKey:
            staged.idempotencyKey,
        });
      }

      if (
        wildcard &&
        staged.status !==
          "QUARANTINED"
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "ANY_CHAPTER_NOT_QUARANTINED",
          message:
            "Any Chapter records must remain quarantined.",
          sourceRecordIndex,
          sourceRecordId:
            staged.record.metadata
              .sourceRecordId,
          idempotencyKey:
            staged.idempotencyKey,
        });
      }
    },
  );

  const readyCount =
    dataset.records.filter(
      (record) =>
        record.status ===
        "READY_FOR_ACTIVATION",
    ).length;
  const quarantinedCount =
    dataset.records.filter(
      (record) =>
        record.status ===
        "QUARANTINED",
    ).length;

  if (
    readyCount !==
    dataset.readyForActivationCount
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "READY_COUNT_MISMATCH",
      message:
        "Ready-for-activation summary count does not match staged records.",
    });
  }

  if (
    quarantinedCount !==
    dataset.quarantinedCount
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "QUARANTINE_COUNT_MISMATCH",
      message:
        "Quarantine summary count does not match staged records.",
    });
  }

  if (
    dataset.records.length +
      dataset.duplicateCount +
      dataset.rejectedCount !==
    dataset.normalizedRecordCount
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "STAGING_RECONCILIATION_MISMATCH",
      message:
        "Staged, duplicate and rejected counts do not reconcile to normalized records.",
    });
  }

  if (
    dataset.quarantinedCount > 0 &&
    !dataset.activationBlocked
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "DATASET_ACTIVATION_NOT_BLOCKED",
      message:
        "A staging dataset containing quarantined records must be activation-blocked.",
    });
  }

  return issues;
}
