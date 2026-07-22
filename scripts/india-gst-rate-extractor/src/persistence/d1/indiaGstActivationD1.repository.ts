import {
  createHash,
} from "node:crypto";
import type {
  IndiaGstActivationManifest,
} from "../../contracts/indiaGstActivation.types.js";
import type {
  D1DatabaseLike,
  D1PreparedStatementLike,
  IndiaGstD1ActivationRepository,
  IndiaGstD1PersistenceIssue,
  IndiaGstD1PersistenceResult,
  IndiaGstD1RollbackInput,
  IndiaGstD1RollbackResult,
  IndiaGstD1VerificationResult,
} from "../../contracts/indiaGstD1Persistence.types.js";
import {
  recordsChecksum,
  stableJson,
} from "../../activation/activationChecksum.service.js";

const RECORD_CHUNK_SIZE = 75;

interface ActiveVersionRow {
  activation_id: string;
}

interface ActivationHeaderRow {
  activation_id: string;
  activation_status: string;
  record_count: number;
  records_checksum_sha256: string;
}

interface CountRow {
  record_count: number;
}

function boolValue(
  value: boolean | undefined,
): number | null {
  if (value === undefined) {
    return null;
  }

  return value ? 1 : 0;
}

function nullable(
  value:
    | string
    | number
    | null
    | undefined,
): string | number | null {
  return value ?? null;
}

function auditId(
  activationId: string,
  eventType: string,
  eventAt: string,
): string {
  return `gstaudit_${createHash(
    "sha256",
  )
    .update(
      `${activationId}|${eventType}|${eventAt}`,
      "utf8",
    )
    .digest("hex")
    .slice(0, 32)}`;
}

function errorCount(
  issues:
    IndiaGstD1PersistenceIssue[],
): number {
  return issues.filter(
    (issue) =>
      issue.severity === "ERROR",
  ).length;
}

function warningCount(
  issues:
    IndiaGstD1PersistenceIssue[],
): number {
  return issues.filter(
    (issue) =>
      issue.severity ===
      "WARNING",
  ).length;
}

function recordInsertSql(
  rowCount: number,
): string {
  const columns = 44;
  const row =
    `(${Array.from(
      { length: columns },
      () => "?",
    ).join(", ")})`;

  return `
    INSERT INTO finance_india_gst_rate_records (
      activation_id,
      record_sequence,
      staging_record_id,
      idempotency_key,
      source_record_id,
      source_dataset_id,
      source_version,
      law_version,
      classification_system,
      classification_code,
      classification_id,
      match_scope,
      rate_entry_type,
      taxability,
      total_gst_rate,
      cgst_rate,
      sgst_rate,
      igst_rate,
      utgst_rate,
      cess_rate,
      cess_amount,
      cess_unit_code,
      cess_calculation_basis,
      reverse_charge_applicable,
      reverse_charge_category,
      input_tax_credit_allowed,
      schedule_code,
      schedule_name,
      notification_number,
      notification_date,
      notification_serial_number,
      notification_entry_description,
      condition_expression_json,
      required_conditions_json,
      excluded_conditions_json,
      explanation,
      effective_from,
      effective_to,
      source_note,
      automatic_activation_allowed,
      original_staging_status,
      quarantine_reasons_json,
      metadata_json,
      record_json,
      created_at
    )
    VALUES
    ${Array.from(
      { length: rowCount },
      () => row,
    ).join(",\n")}
  `;
}

function recordValues(
  manifest:
    IndiaGstActivationManifest,
  start: number,
  end: number,
): unknown[] {
  const values: unknown[] = [];

  manifest.records
    .slice(start, end)
    .forEach(
      (
        stagingRecord,
        localIndex,
      ) => {
        const record =
          stagingRecord.record;
        const sequence =
          start + localIndex + 1;

        values.push(
          manifest.activationId,
          sequence,
          stagingRecord.stagingRecordId,
          stagingRecord.idempotencyKey,
          record.metadata.sourceRecordId,
          stagingRecord.sourceDatasetId,
          stagingRecord.sourceVersion,
          stagingRecord.lawVersion,
          record.classificationSystem,
          record.classificationCode,
          nullable(
            record.classificationId,
          ),
          record.matchScope,
          record.rateEntryType,
          record.taxability,
          record.totalGstRate,
          nullable(record.cgstRate),
          nullable(record.sgstRate),
          nullable(record.igstRate),
          nullable(record.utgstRate),
          nullable(record.cessRate),
          nullable(record.cessAmount),
          nullable(
            record.cessUnitCode,
          ),
          nullable(
            record.cessCalculationBasis,
          ),
          boolValue(
            record.reverseChargeApplicable,
          ),
          nullable(
            record.reverseChargeCategory,
          ),
          boolValue(
            record.inputTaxCreditAllowed,
          ),
          nullable(
            record.scheduleCode,
          ),
          nullable(
            record.scheduleName,
          ),
          record.notificationNumber,
          nullable(
            record.notificationDate,
          ),
          nullable(
            record
              .notificationSerialNumber,
          ),
          nullable(
            record
              .notificationEntryDescription,
          ),
          record.conditionExpression ===
          undefined
            ? null
            : stableJson(
                record
                  .conditionExpression,
              ),
          record.requiredConditions ===
          undefined
            ? null
            : stableJson(
                record
                  .requiredConditions,
              ),
          record.excludedConditions ===
          undefined
            ? null
            : stableJson(
                record
                  .excludedConditions,
              ),
          nullable(record.explanation),
          nullable(record.effectiveFrom),
          nullable(record.effectiveTo),
          nullable(record.sourceNote),
          boolValue(
            stagingRecord
              .automaticActivationAllowed,
          ),
          stagingRecord.status,
          stableJson(
            stagingRecord
              .quarantineReasons,
          ),
          stableJson(record.metadata),
          stableJson(record),
          manifest.activatedAt,
        );
      },
    );

  return values;
}

export class IndiaGstActivationD1Repository
implements IndiaGstD1ActivationRepository {
  constructor(
    private readonly db:
      D1DatabaseLike,
  ) {}

  async persistActivation(
    manifest:
      IndiaGstActivationManifest,
  ): Promise<IndiaGstD1PersistenceResult> {
    const issues:
      IndiaGstD1PersistenceIssue[] =
        [];

    if (
      manifest.activationStatus !==
      "ACTIVE"
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ACTIVATION_MANIFEST_NOT_ACTIVE",
        message:
          "Only an ACTIVE activation manifest can be persisted.",
        activationId:
          manifest.activationId,
      });
    }

    if (
      manifest.recordCount !==
      manifest.records.length
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ACTIVATION_RECORD_COUNT_MISMATCH",
        message:
          "Manifest record count does not match its records.",
        activationId:
          manifest.activationId,
      });
    }

    if (
      recordsChecksum(
        manifest.records,
      ) !==
      manifest.recordsChecksumSha256
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ACTIVATION_CHECKSUM_MISMATCH",
        message:
          "Manifest records do not match the immutable checksum.",
        activationId:
          manifest.activationId,
      });
    }

    const duplicate =
      await this.db
        .prepare(
          `
            SELECT activation_id
            FROM finance_india_gst_rate_activations
            WHERE activation_id = ?
               OR source_activation_candidate_id = ?
            LIMIT 1
          `,
        )
        .bind(
          manifest.activationId,
          manifest
            .sourceActivationCandidateId,
        )
        .first<ActivationHeaderRow>();

    if (duplicate) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ACTIVATION_ALREADY_PERSISTED",
        message:
          "This activation or source candidate already exists in D1.",
        activationId:
          duplicate.activation_id,
      });
    }

    const current =
      await this.db
        .prepare(
          `
            SELECT activation_id
            FROM finance_india_gst_rate_active_version
            WHERE singleton_id = 1
          `,
        )
        .first<ActiveVersionRow>();

    if (
      errorCount(issues) > 0
    ) {
      return {
        valid: false,
        persisted: false,
        activationId:
          manifest.activationId,
        insertedRecordCount: 0,
        ...(current
          ? {
              activeActivationId:
                current.activation_id,
            }
          : {}),
        errorCount:
          errorCount(issues),
        warningCount:
          warningCount(issues),
        issues,
      };
    }

    const statements:
      D1PreparedStatementLike[] =
        [];

    if (current) {
      statements.push(
        this.db
          .prepare(
            `
              UPDATE finance_india_gst_rate_activations
              SET
                activation_status = 'SUPERSEDED',
                superseded_by_activation_id = ?,
                superseded_at = ?,
                updated_at = ?
              WHERE activation_id = ?
                AND activation_status = 'ACTIVE'
            `,
          )
          .bind(
            manifest.activationId,
            manifest.activatedAt,
            manifest.activatedAt,
            current.activation_id,
          ),
      );
    }

    statements.push(
      this.db
        .prepare(
          `
            INSERT INTO finance_india_gst_rate_activations (
              activation_id,
              activation_status,
              activated_at,
              activated_by_operator_id,
              activated_by_operator_name,
              activation_reason,
              activation_reference,
              source_activation_candidate_id,
              source_review_queue_id,
              source_staging_dataset_id,
              source_dataset_id,
              source_version,
              law_version,
              effective_from,
              record_count,
              automatically_ready_count,
              manually_approved_count,
              records_checksum_sha256,
              candidate_checksum_sha256,
              supersedes_activation_id,
              created_at,
              updated_at
            )
            VALUES (
              ?, 'ACTIVE', ?, ?, ?, ?, ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
          `,
        )
        .bind(
          manifest.activationId,
          manifest.activatedAt,
          manifest
            .activatedBy.operatorId,
          nullable(
            manifest
              .activatedBy.operatorName,
          ),
          manifest
            .activatedBy.reason,
          nullable(
            manifest
              .activatedBy.reference,
          ),
          manifest
            .sourceActivationCandidateId,
          manifest.sourceReviewQueueId,
          manifest
            .sourceStagingDatasetId,
          manifest.sourceDatasetId,
          manifest.sourceVersion,
          manifest.lawVersion,
          manifest.effectiveFrom,
          manifest.recordCount,
          manifest
            .automaticallyReadyCount,
          manifest
            .manuallyApprovedCount,
          manifest
            .recordsChecksumSha256,
          manifest
            .candidateChecksumSha256,
          current
            ? current.activation_id
            : nullable(
                manifest
                  .supersedesActivationId,
              ),
          manifest.activatedAt,
          manifest.activatedAt,
        ),
    );

    for (
      let start = 0;
      start < manifest.records.length;
      start += RECORD_CHUNK_SIZE
    ) {
      const end = Math.min(
        start + RECORD_CHUNK_SIZE,
        manifest.records.length,
      );
      const count = end - start;

      statements.push(
        this.db
          .prepare(
            recordInsertSql(count),
          )
          .bind(
            ...recordValues(
              manifest,
              start,
              end,
            ),
          ),
      );
    }

    statements.push(
      this.db
        .prepare(
          `
            INSERT INTO finance_india_gst_rate_active_version (
              singleton_id,
              activation_id,
              activated_at,
              updated_at
            )
            VALUES (1, ?, ?, ?)
            ON CONFLICT(singleton_id)
            DO UPDATE SET
              activation_id = excluded.activation_id,
              activated_at = excluded.activated_at,
              updated_at = excluded.updated_at
          `,
        )
        .bind(
          manifest.activationId,
          manifest.activatedAt,
          manifest.activatedAt,
        ),
    );

    statements.push(
      this.db
        .prepare(
          `
            INSERT INTO finance_india_gst_rate_activation_audit (
              audit_id,
              activation_id,
              event_type,
              event_at,
              operator_id,
              operator_name,
              reason,
              reference,
              related_activation_id,
              details_json
            )
            VALUES (
              ?, ?, 'ACTIVATED', ?, ?, ?, ?, ?, ?, ?
            )
          `,
        )
        .bind(
          auditId(
            manifest.activationId,
            "ACTIVATED",
            manifest.activatedAt,
          ),
          manifest.activationId,
          manifest.activatedAt,
          manifest
            .activatedBy.operatorId,
          nullable(
            manifest
              .activatedBy.operatorName,
          ),
          manifest
            .activatedBy.reason,
          nullable(
            manifest
              .activatedBy.reference,
          ),
          current
            ? current.activation_id
            : null,
          stableJson({
            recordCount:
              manifest.recordCount,
            recordsChecksumSha256:
              manifest
                .recordsChecksumSha256,
            sourceActivationCandidateId:
              manifest
                .sourceActivationCandidateId,
          }),
        ),
    );

    const results =
      await this.db.batch(
        statements,
      );

    const failed =
      results.find(
        (result) =>
          !result.success,
      );

    if (failed) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ACTIVATION_BATCH_FAILED",
        message:
          failed.error ??
          "The transactional D1 activation batch failed.",
        activationId:
          manifest.activationId,
      });

      return {
        valid: false,
        persisted: false,
        activationId:
          manifest.activationId,
        insertedRecordCount: 0,
        ...(current
          ? {
              activeActivationId:
                current.activation_id,
            }
          : {}),
        errorCount:
          errorCount(issues),
        warningCount:
          warningCount(issues),
        issues,
      };
    }

    const verification =
      await this.verifyActivation(
        manifest,
      );

    if (!verification.valid) {
      return {
        valid: false,
        persisted: true,
        activationId:
          manifest.activationId,
        insertedRecordCount:
          verification
            .persistedRecordCount,
        activeActivationId:
          manifest.activationId,
        ...(current
          ? {
              supersededActivationId:
                current.activation_id,
            }
          : {}),
        errorCount:
          verification.errorCount,
        warningCount:
          warningCount(issues),
        issues: verification.issues,
      };
    }

    return {
      valid: true,
      persisted: true,
      activationId:
        manifest.activationId,
      insertedRecordCount:
        verification
          .persistedRecordCount,
      activeActivationId:
        manifest.activationId,
      ...(current
        ? {
            supersededActivationId:
              current.activation_id,
          }
        : {}),
      errorCount: 0,
      warningCount:
        warningCount(issues),
      issues,
    };
  }

  async verifyActivation(
    manifest:
      IndiaGstActivationManifest,
  ): Promise<IndiaGstD1VerificationResult> {
    const issues:
      IndiaGstD1PersistenceIssue[] =
        [];

    const header =
      await this.db
        .prepare(
          `
            SELECT
              activation_id,
              activation_status,
              record_count,
              records_checksum_sha256
            FROM finance_india_gst_rate_activations
            WHERE activation_id = ?
            LIMIT 1
          `,
        )
        .bind(
          manifest.activationId,
        )
        .first<ActivationHeaderRow>();

    const active =
      await this.db
        .prepare(
          `
            SELECT activation_id
            FROM finance_india_gst_rate_active_version
            WHERE singleton_id = 1
          `,
        )
        .first<ActiveVersionRow>();

    const count =
      await this.db
        .prepare(
          `
            SELECT COUNT(*) AS record_count
            FROM finance_india_gst_rate_records
            WHERE activation_id = ?
          `,
        )
        .bind(
          manifest.activationId,
        )
        .first<CountRow>();

    const persistedRecordCount =
      count?.record_count ?? 0;
    const headerFound =
      header !== null;
    const activePointerMatches =
      active?.activation_id ===
      manifest.activationId;
    const checksumMatches =
      header?.records_checksum_sha256 ===
      manifest.recordsChecksumSha256;

    if (!headerFound) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ACTIVATION_HEADER_MISSING",
        message:
          "Activation header was not found after persistence.",
        activationId:
          manifest.activationId,
      });
    }

    if (!activePointerMatches) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ACTIVE_POINTER_MISMATCH",
        message:
          "The active-version pointer does not reference the activation.",
        activationId:
          manifest.activationId,
      });
    }

    if (
      persistedRecordCount !==
      manifest.recordCount
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_PERSISTED_RECORD_COUNT_MISMATCH",
        message:
          `Expected ${manifest.recordCount} records but found ${persistedRecordCount}.`,
        activationId:
          manifest.activationId,
      });
    }

    if (!checksumMatches) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_PERSISTED_CHECKSUM_MISMATCH",
        message:
          "The stored activation checksum does not match the manifest.",
        activationId:
          manifest.activationId,
      });
    }

    return {
      valid:
        errorCount(issues) === 0,
      activationId:
        manifest.activationId,
      headerFound,
      activePointerMatches,
      expectedRecordCount:
        manifest.recordCount,
      persistedRecordCount,
      checksumMatches,
      errorCount:
        errorCount(issues),
      issues,
    };
  }

  async rollbackActivation(
    input:
      IndiaGstD1RollbackInput,
  ): Promise<IndiaGstD1RollbackResult> {
    const issues:
      IndiaGstD1PersistenceIssue[] =
        [];
    const rolledBackAt =
      input.rolledBackAt ??
      new Date().toISOString();

    const target =
      await this.db
        .prepare(
          `
            SELECT
              activation_id,
              activation_status,
              supersedes_activation_id
            FROM finance_india_gst_rate_activations
            WHERE activation_id = ?
            LIMIT 1
          `,
        )
        .bind(input.activationId)
        .first<{
          activation_id: string;
          activation_status: string;
          supersedes_activation_id:
            | string
            | null;
        }>();

    const current =
      await this.db
        .prepare(
          `
            SELECT activation_id
            FROM finance_india_gst_rate_active_version
            WHERE singleton_id = 1
          `,
        )
        .first<ActiveVersionRow>();

    if (!target) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ROLLBACK_ACTIVATION_NOT_FOUND",
        message:
          "The requested activation does not exist.",
        activationId:
          input.activationId,
      });
    } else if (
      target.activation_status !==
        "ACTIVE" ||
      current?.activation_id !==
        target.activation_id
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ROLLBACK_TARGET_NOT_ACTIVE",
        message:
          "Only the currently active D1 activation can be rolled back.",
        activationId:
          input.activationId,
      });
    }

    if (
      !input.operator.operatorId.trim()
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ROLLBACK_OPERATOR_REQUIRED",
        message:
          "Rollback operator ID is required.",
        activationId:
          input.activationId,
      });
    }

    if (
      !input.operator.reason.trim()
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ROLLBACK_REASON_REQUIRED",
        message:
          "Rollback reason is required.",
        activationId:
          input.activationId,
      });
    }

    if (
      errorCount(issues) > 0 ||
      !target
    ) {
      return {
        valid: false,
        rolledBack: false,
        rolledBackActivationId:
          input.activationId,
        ...(current
          ? {
              activeActivationId:
                current.activation_id,
            }
          : {}),
        errorCount:
          errorCount(issues),
        warningCount:
          warningCount(issues),
        issues,
      };
    }

    const priorId =
      target
        .supersedes_activation_id;
    const statements:
      D1PreparedStatementLike[] =
        [
          this.db
            .prepare(
              `
                UPDATE finance_india_gst_rate_activations
                SET
                  activation_status = 'ROLLED_BACK',
                  rolled_back_at = ?,
                  rolled_back_by_operator_id = ?,
                  rolled_back_by_operator_name = ?,
                  rollback_reason = ?,
                  updated_at = ?
                WHERE activation_id = ?
                  AND activation_status = 'ACTIVE'
              `,
            )
            .bind(
              rolledBackAt,
              input.operator.operatorId,
              nullable(
                input.operator
                  .operatorName,
              ),
              input.operator.reason,
              rolledBackAt,
              target.activation_id,
            ),
        ];

    if (priorId) {
      statements.push(
        this.db
          .prepare(
            `
              UPDATE finance_india_gst_rate_activations
              SET
                activation_status = 'ACTIVE',
                superseded_by_activation_id = NULL,
                superseded_at = NULL,
                updated_at = ?
              WHERE activation_id = ?
                AND activation_status = 'SUPERSEDED'
            `,
          )
          .bind(
            rolledBackAt,
            priorId,
          ),
      );

      statements.push(
        this.db
          .prepare(
            `
              UPDATE finance_india_gst_rate_active_version
              SET
                activation_id = ?,
                activated_at = ?,
                updated_at = ?
              WHERE singleton_id = 1
            `,
          )
          .bind(
            priorId,
            rolledBackAt,
            rolledBackAt,
          ),
      );
    } else {
      statements.push(
        this.db
          .prepare(
            `
              DELETE FROM finance_india_gst_rate_active_version
              WHERE singleton_id = 1
            `,
          ),
      );
    }

    statements.push(
      this.db
        .prepare(
          `
            INSERT INTO finance_india_gst_rate_activation_audit (
              audit_id,
              activation_id,
              event_type,
              event_at,
              operator_id,
              operator_name,
              reason,
              reference,
              related_activation_id,
              details_json
            )
            VALUES (
              ?, ?, 'ROLLED_BACK', ?, ?, ?, ?, ?, ?, ?
            )
          `,
        )
        .bind(
          auditId(
            target.activation_id,
            "ROLLED_BACK",
            rolledBackAt,
          ),
          target.activation_id,
          rolledBackAt,
          input.operator.operatorId,
          nullable(
            input.operator
              .operatorName,
          ),
          input.operator.reason,
          nullable(
            input.operator.reference,
          ),
          priorId,
          stableJson({
            restoredActivationId:
              priorId,
          }),
        ),
    );

    const results =
      await this.db.batch(
        statements,
      );
    const failed =
      results.find(
        (result) =>
          !result.success,
      );

    if (failed) {
      issues.push({
        severity: "ERROR",
        code:
          "D1_ROLLBACK_BATCH_FAILED",
        message:
          failed.error ??
          "The transactional D1 rollback batch failed.",
        activationId:
          input.activationId,
      });

      return {
        valid: false,
        rolledBack: false,
        rolledBackActivationId:
          input.activationId,
        activeActivationId:
          target.activation_id,
        errorCount:
          errorCount(issues),
        warningCount:
          warningCount(issues),
        issues,
      };
    }

    return {
      valid: true,
      rolledBack: true,
      rolledBackActivationId:
        target.activation_id,
      ...(priorId
        ? {
            restoredActivationId:
              priorId,
            activeActivationId:
              priorId,
          }
        : {}),
      errorCount: 0,
      warningCount:
        warningCount(issues),
      issues,
    };
  }
}
