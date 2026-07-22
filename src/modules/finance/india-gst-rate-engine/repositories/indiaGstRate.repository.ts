import type {
  IndiaGstActivationManifest,
  IndiaGstActivationSummary,
  IndiaGstRateSearchItem,
  IndiaGstRateSearchQuery,
  IndiaGstRollbackRequest,
  IndiaGstCoverageAuditRecord,
} from "../types/indiaGstRate.types";

type ActivationRow = {
  activation_id: string;
  activation_status: IndiaGstActivationSummary["activationStatus"];
  activated_at: string;
  activated_by_operator_id: string;
  activated_by_operator_name: string | null;
  activation_reason: string;
  activation_reference: string | null;
  source_activation_candidate_id: string;
  source_review_queue_id: string;
  source_staging_dataset_id: string;
  source_dataset_id: string;
  source_version: string;
  law_version: string;
  effective_from: string;
  record_count: number;
  automatically_ready_count: number;
  manually_approved_count: number;
  records_checksum_sha256: string;
  candidate_checksum_sha256: string;
  supersedes_activation_id: string | null;
  superseded_by_activation_id: string | null;
  superseded_at: string | null;
  rolled_back_at: string | null;
  rollback_reason: string | null;
  created_at: string;
  updated_at: string;
};

type RateRow = {
  activation_id: string;
  record_sequence: number;
  idempotency_key: string;
  source_record_id: string;
  classification_system: string;
  classification_code: string;
  classification_id: string | null;
  match_scope: string;
  rate_entry_type: string;
  taxability: string;
  total_gst_rate: number;
  cgst_rate: number | null;
  sgst_rate: number | null;
  igst_rate: number | null;
  utgst_rate: number | null;
  cess_rate: number | null;
  cess_amount: number | null;
  cess_unit_code: string | null;
  reverse_charge_applicable: number;
  reverse_charge_category: string | null;
  input_tax_credit_allowed: number | null;
  schedule_code: string | null;
  schedule_name: string | null;
  notification_number: string;
  notification_date: string | null;
  notification_serial_number: string | null;
  notification_entry_description: string | null;
  effective_from: string | null;
  effective_to: string | null;
  automatic_activation_allowed: number;
  metadata_json: string;
};

function mapActivation(row: ActivationRow): IndiaGstActivationSummary {
  return {
    activationId: row.activation_id,
    activationStatus: row.activation_status,
    activatedAt: row.activated_at,
    activatedByOperatorId: row.activated_by_operator_id,
    activatedByOperatorName: row.activated_by_operator_name,
    activationReason: row.activation_reason,
    activationReference: row.activation_reference,
    sourceActivationCandidateId: row.source_activation_candidate_id,
    sourceReviewQueueId: row.source_review_queue_id,
    sourceStagingDatasetId: row.source_staging_dataset_id,
    sourceDatasetId: row.source_dataset_id,
    sourceVersion: row.source_version,
    lawVersion: row.law_version,
    effectiveFrom: row.effective_from,
    recordCount: row.record_count,
    automaticallyReadyCount: row.automatically_ready_count,
    manuallyApprovedCount: row.manually_approved_count,
    recordsChecksumSha256: row.records_checksum_sha256,
    candidateChecksumSha256: row.candidate_checksum_sha256,
    supersedesActivationId: row.supersedes_activation_id,
    supersededByActivationId: row.superseded_by_activation_id,
    supersededAt: row.superseded_at,
    rolledBackAt: row.rolled_back_at,
    rollbackReason: row.rollback_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRate(row: RateRow): IndiaGstRateSearchItem {
  return {
    activationId: row.activation_id,
    recordSequence: row.record_sequence,
    idempotencyKey: row.idempotency_key,
    sourceRecordId: row.source_record_id,
    classificationSystem: row.classification_system,
    classificationCode: row.classification_code,
    classificationId: row.classification_id,
    matchScope: row.match_scope,
    rateEntryType: row.rate_entry_type,
    taxability: row.taxability,
    totalGstRate: row.total_gst_rate,
    cgstRate: row.cgst_rate,
    sgstRate: row.sgst_rate,
    igstRate: row.igst_rate,
    utgstRate: row.utgst_rate,
    cessRate: row.cess_rate,
    cessAmount: row.cess_amount,
    cessUnitCode: row.cess_unit_code,
    reverseChargeApplicable: row.reverse_charge_applicable === 1,
    reverseChargeCategory: row.reverse_charge_category,
    inputTaxCreditAllowed: row.input_tax_credit_allowed === null ? null : row.input_tax_credit_allowed === 1,
    scheduleCode: row.schedule_code,
    scheduleName: row.schedule_name,
    notificationNumber: row.notification_number,
    notificationDate: row.notification_date,
    notificationSerialNumber: row.notification_serial_number,
    notificationEntryDescription: row.notification_entry_description,
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to,
    automaticActivationAllowed: row.automatic_activation_allowed === 1,
    metadata: JSON.parse(row.metadata_json),
  };
}

function nullable(value: unknown): unknown {
  return value === undefined ? null : value;
}

export class IndiaGstRateRepository {
  constructor(private readonly db: D1Database) {}

  async findActive(): Promise<IndiaGstActivationSummary | null> {
    const row = await this.db.prepare(`
      SELECT a.*
      FROM finance_india_gst_rate_active_version p
      INNER JOIN finance_india_gst_rate_activations a
        ON a.activation_id = p.activation_id
      WHERE p.singleton_id = 1
      LIMIT 1
    `).first<ActivationRow>();
    return row ? mapActivation(row) : null;
  }

  async listActivations(limit = 50, offset = 0): Promise<IndiaGstActivationSummary[]> {
    const result = await this.db.prepare(`
      SELECT *
      FROM finance_india_gst_rate_activations
      ORDER BY activated_at DESC
      LIMIT ? OFFSET ?
    `).bind(limit, offset).all<ActivationRow>();
    return result.results.map(mapActivation);
  }

  async findActivationById(id: string): Promise<IndiaGstActivationSummary | null> {
    const row = await this.db.prepare(`
      SELECT * FROM finance_india_gst_rate_activations
      WHERE activation_id = ? LIMIT 1
    `).bind(id).first<ActivationRow>();
    return row ? mapActivation(row) : null;
  }

  async findByCandidateId(candidateId: string): Promise<IndiaGstActivationSummary | null> {
    const row = await this.db.prepare(`
      SELECT * FROM finance_india_gst_rate_activations
      WHERE source_activation_candidate_id = ? LIMIT 1
    `).bind(candidateId).first<ActivationRow>();
    return row ? mapActivation(row) : null;
  }

  async beginImport(manifest: IndiaGstActivationManifest): Promise<string | null> {
    const current = await this.findActive();
    await this.db.batch([
      this.db.prepare(`
        INSERT INTO finance_india_gst_rate_activations (
          activation_id, activation_status, activated_at,
          activated_by_operator_id, activated_by_operator_name,
          activation_reason, activation_reference,
          source_activation_candidate_id, source_review_queue_id,
          source_staging_dataset_id, source_dataset_id,
          source_version, law_version, effective_from,
          record_count, automatically_ready_count,
          manually_approved_count, records_checksum_sha256,
          candidate_checksum_sha256, supersedes_activation_id,
          created_at, updated_at
        ) VALUES (
          ?, 'IMPORTING', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `).bind(
        manifest.activationId,
        manifest.activatedAt,
        manifest.activatedBy.operatorId,
        nullable(manifest.activatedBy.operatorName),
        manifest.activatedBy.reason,
        nullable(manifest.activatedBy.reference),
        manifest.sourceActivationCandidateId,
        manifest.sourceReviewQueueId,
        manifest.sourceStagingDatasetId,
        manifest.sourceDatasetId,
        manifest.sourceVersion,
        manifest.lawVersion,
        manifest.effectiveFrom,
        manifest.recordCount,
        manifest.automaticallyReadyCount,
        manifest.manuallyApprovedCount,
        manifest.recordsChecksumSha256,
        manifest.candidateChecksumSha256,
        current?.activationId ?? manifest.supersedesActivationId ?? null,
        manifest.activatedAt,
        manifest.activatedAt,
      ),
      this.db.prepare(`
        DELETE FROM finance_india_gst_rate_records
        WHERE activation_id = ?
      `).bind(manifest.activationId),
    ]);
    return current?.activationId ?? null;
  }

  async insertRecordChunk(manifest: IndiaGstActivationManifest, start: number, end: number): Promise<void> {
    const rows = manifest.records.slice(start, end).map((item, localIndex) => {
      const r = item.record;
      return {
        activationId: manifest.activationId,
        recordSequence: start + localIndex + 1,
        stagingRecordId: item.stagingRecordId,
        idempotencyKey: item.idempotencyKey,
        sourceRecordId: r.metadata.sourceRecordId,
        sourceDatasetId: item.sourceDatasetId,
        sourceVersion: item.sourceVersion,
        lawVersion: item.lawVersion,
        classificationSystem: r.classificationSystem,
        classificationCode: r.classificationCode,
        classificationId: r.classificationId ?? null,
        matchScope: r.matchScope,
        rateEntryType: r.rateEntryType,
        taxability: r.taxability,
        totalGstRate: r.totalGstRate,
        cgstRate: r.cgstRate ?? null,
        sgstRate: r.sgstRate ?? null,
        igstRate: r.igstRate ?? null,
        utgstRate: r.utgstRate ?? null,
        cessRate: r.cessRate ?? null,
        cessAmount: r.cessAmount ?? null,
        cessUnitCode: r.cessUnitCode ?? null,
        cessCalculationBasis: r.cessCalculationBasis ?? null,
        reverseChargeApplicable: r.reverseChargeApplicable ? 1 : 0,
        reverseChargeCategory: r.reverseChargeCategory ?? null,
        inputTaxCreditAllowed: r.inputTaxCreditAllowed === undefined ? null : r.inputTaxCreditAllowed ? 1 : 0,
        scheduleCode: r.scheduleCode ?? null,
        scheduleName: r.scheduleName ?? null,
        notificationNumber: r.notificationNumber,
        notificationDate: r.notificationDate ?? null,
        notificationSerialNumber: r.notificationSerialNumber ?? null,
        notificationEntryDescription: r.notificationEntryDescription ?? null,
        conditionExpressionJson: r.conditionExpression === undefined ? null : JSON.stringify(r.conditionExpression),
        requiredConditionsJson: r.requiredConditions === undefined ? null : JSON.stringify(r.requiredConditions),
        excludedConditionsJson: r.excludedConditions === undefined ? null : JSON.stringify(r.excludedConditions),
        explanation: r.explanation ?? null,
        effectiveFrom: r.effectiveFrom ?? null,
        effectiveTo: r.effectiveTo ?? null,
        sourceNote: r.sourceNote ?? null,
        automaticActivationAllowed: item.automaticActivationAllowed ? 1 : 0,
        originalStagingStatus: item.status,
        quarantineReasonsJson: JSON.stringify(item.quarantineReasons),
        metadataJson: JSON.stringify(r.metadata),
        recordJson: JSON.stringify(r),
        createdAt: manifest.activatedAt,
      };
    });

    await this.db.prepare(`
      INSERT OR REPLACE INTO finance_india_gst_rate_records (
        activation_id, record_sequence, staging_record_id, idempotency_key,
        source_record_id, source_dataset_id, source_version, law_version,
        classification_system, classification_code, classification_id, match_scope,
        rate_entry_type, taxability, total_gst_rate, cgst_rate, sgst_rate,
        igst_rate, utgst_rate, cess_rate, cess_amount, cess_unit_code,
        cess_calculation_basis, reverse_charge_applicable, reverse_charge_category,
        input_tax_credit_allowed, schedule_code, schedule_name, notification_number,
        notification_date, notification_serial_number, notification_entry_description,
        condition_expression_json, required_conditions_json, excluded_conditions_json,
        explanation, effective_from, effective_to, source_note,
        automatic_activation_allowed, original_staging_status,
        quarantine_reasons_json, metadata_json, record_json, created_at
      )
      SELECT
        json_extract(value, '$.activationId'), json_extract(value, '$.recordSequence'),
        json_extract(value, '$.stagingRecordId'), json_extract(value, '$.idempotencyKey'),
        json_extract(value, '$.sourceRecordId'), json_extract(value, '$.sourceDatasetId'),
        json_extract(value, '$.sourceVersion'), json_extract(value, '$.lawVersion'),
        json_extract(value, '$.classificationSystem'), json_extract(value, '$.classificationCode'),
        json_extract(value, '$.classificationId'), json_extract(value, '$.matchScope'),
        json_extract(value, '$.rateEntryType'), json_extract(value, '$.taxability'),
        json_extract(value, '$.totalGstRate'), json_extract(value, '$.cgstRate'),
        json_extract(value, '$.sgstRate'), json_extract(value, '$.igstRate'),
        json_extract(value, '$.utgstRate'), json_extract(value, '$.cessRate'),
        json_extract(value, '$.cessAmount'), json_extract(value, '$.cessUnitCode'),
        json_extract(value, '$.cessCalculationBasis'), json_extract(value, '$.reverseChargeApplicable'),
        json_extract(value, '$.reverseChargeCategory'), json_extract(value, '$.inputTaxCreditAllowed'),
        json_extract(value, '$.scheduleCode'), json_extract(value, '$.scheduleName'),
        json_extract(value, '$.notificationNumber'), json_extract(value, '$.notificationDate'),
        json_extract(value, '$.notificationSerialNumber'), json_extract(value, '$.notificationEntryDescription'),
        json_extract(value, '$.conditionExpressionJson'), json_extract(value, '$.requiredConditionsJson'),
        json_extract(value, '$.excludedConditionsJson'), json_extract(value, '$.explanation'),
        json_extract(value, '$.effectiveFrom'), json_extract(value, '$.effectiveTo'),
        json_extract(value, '$.sourceNote'), json_extract(value, '$.automaticActivationAllowed'),
        json_extract(value, '$.originalStagingStatus'), json_extract(value, '$.quarantineReasonsJson'),
        json_extract(value, '$.metadataJson'), json_extract(value, '$.recordJson'),
        json_extract(value, '$.createdAt')
      FROM json_each(?)
    `).bind(JSON.stringify(rows)).run();
  }

  async countRecords(activationId: string): Promise<number> {
    const row = await this.db.prepare(`
      SELECT COUNT(*) AS count
      FROM finance_india_gst_rate_records
      WHERE activation_id = ?
    `).bind(activationId).first<{ count: number }>();
    return row?.count ?? 0;
  }

  async finalizeImport(manifest: IndiaGstActivationManifest, priorActivationId: string | null): Promise<void> {
    const statements: D1PreparedStatement[] = [];
    if (priorActivationId) {
      statements.push(this.db.prepare(`
        UPDATE finance_india_gst_rate_activations
        SET activation_status = 'SUPERSEDED',
            superseded_by_activation_id = ?,
            superseded_at = ?, updated_at = ?
        WHERE activation_id = ? AND activation_status = 'ACTIVE'
      `).bind(manifest.activationId, manifest.activatedAt, manifest.activatedAt, priorActivationId));
    }
    statements.push(
      this.db.prepare(`
        UPDATE finance_india_gst_rate_activations
        SET activation_status = 'ACTIVE', updated_at = ?
        WHERE activation_id = ? AND activation_status = 'IMPORTING'
      `).bind(manifest.activatedAt, manifest.activationId),
      this.db.prepare(`
        INSERT INTO finance_india_gst_rate_active_version (
          singleton_id, activation_id, activated_at, updated_at
        ) VALUES (1, ?, ?, ?)
        ON CONFLICT(singleton_id) DO UPDATE SET
          activation_id = excluded.activation_id,
          activated_at = excluded.activated_at,
          updated_at = excluded.updated_at
      `).bind(manifest.activationId, manifest.activatedAt, manifest.activatedAt),
      this.db.prepare(`
        INSERT INTO finance_india_gst_rate_activation_audit (
          audit_id, activation_id, event_type, event_at, operator_id,
          operator_name, reason, reference, related_activation_id, details_json
        ) VALUES (?, ?, 'ACTIVATED', ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        `gstaudit_${crypto.randomUUID().replaceAll('-', '')}`,
        manifest.activationId,
        manifest.activatedAt,
        manifest.activatedBy.operatorId,
        manifest.activatedBy.operatorName ?? null,
        manifest.activatedBy.reason,
        manifest.activatedBy.reference ?? null,
        priorActivationId,
        JSON.stringify({ recordCount: manifest.recordCount, recordsChecksumSha256: manifest.recordsChecksumSha256 }),
      ),
    );
    await this.db.batch(statements);
  }

  async markImportFailed(activationId: string, message: string): Promise<void> {
    await this.db.prepare(`
      UPDATE finance_india_gst_rate_activations
      SET activation_status = 'FAILED', rollback_reason = ?, updated_at = ?
      WHERE activation_id = ? AND activation_status = 'IMPORTING'
    `).bind(message, new Date().toISOString(), activationId).run();
  }

  async searchRates(query: IndiaGstRateSearchQuery): Promise<{ items: IndiaGstRateSearchItem[]; total: number }> {
    const clauses = ["r.activation_id = p.activation_id"];
    const bindings: unknown[] = [];
    if (query.classificationSystem) { clauses.push("r.classification_system = ?"); bindings.push(query.classificationSystem); }
    if (query.classificationCode) { clauses.push("(r.classification_code = ? OR (? LIKE r.classification_code || '%' AND r.match_scope IN ('PREFIX','CHAPTER','HEADING','SUBHEADING','TARIFF_ITEM','CODE')) OR r.classification_code = '*')"); bindings.push(query.classificationCode, query.classificationCode); }
    if (query.notificationNumber) { clauses.push("r.notification_number = ?"); bindings.push(query.notificationNumber); }
    if (query.scheduleCode) { clauses.push("r.schedule_code = ?"); bindings.push(query.scheduleCode); }
    if (query.taxability) { clauses.push("r.taxability = ?"); bindings.push(query.taxability); }
    if (query.effectiveOn) { clauses.push("(r.effective_from IS NULL OR r.effective_from <= ?) AND (r.effective_to IS NULL OR r.effective_to >= ?)"); bindings.push(query.effectiveOn, query.effectiveOn); }
    if (query.search) { clauses.push("(r.notification_entry_description LIKE ? OR r.classification_code LIKE ?)"); const term=`%${query.search}%`; bindings.push(term, term); }
    const where = clauses.join(" AND ");
    const count = await this.db.prepare(`SELECT COUNT(*) AS count FROM finance_india_gst_rate_records r INNER JOIN finance_india_gst_rate_active_version p ON p.singleton_id = 1 WHERE ${where}`).bind(...bindings).first<{count:number}>();
    const result = await this.db.prepare(`SELECT r.* FROM finance_india_gst_rate_records r INNER JOIN finance_india_gst_rate_active_version p ON p.singleton_id = 1 WHERE ${where} ORDER BY LENGTH(r.classification_code) DESC, r.record_sequence ASC LIMIT ? OFFSET ?`).bind(...bindings, query.limit, query.offset).all<RateRow>();
    return { items: result.results.map(mapRate), total: count?.count ?? 0 };
  }

  async findDeterminationCandidates(
    classificationSystem: string,
    classificationCode: string,
    effectiveOn: string,
    includeWildcardCandidates: boolean,
  ): Promise<IndiaGstRateSearchItem[]> {
    const wildcardClause = includeWildcardCandidates
      ? "OR r.classification_code = '*'"
      : "";
    const result = await this.db.prepare(`
      SELECT r.*
      FROM finance_india_gst_rate_records r
      INNER JOIN finance_india_gst_rate_active_version p
        ON p.singleton_id = 1
       AND p.activation_id = r.activation_id
      WHERE r.classification_system = ?
        AND (
          r.classification_code = ?
          OR (
            ? LIKE r.classification_code || '%'
            AND r.match_scope IN (
              'PREFIX', 'CHAPTER', 'HEADING', 'SUBHEADING',
              'TARIFF_ITEM', 'CODE', 'EXACT'
            )
          )
          ${wildcardClause}
        )
        AND (r.effective_from IS NULL OR r.effective_from <= ?)
        AND (r.effective_to IS NULL OR r.effective_to >= ?)
      ORDER BY
        CASE WHEN r.classification_code = ? THEN 0
             WHEN r.classification_code = '*' THEN 2
             ELSE 1 END,
        LENGTH(r.classification_code) DESC,
        r.record_sequence ASC
      LIMIT 250
    `).bind(
      classificationSystem,
      classificationCode,
      classificationCode,
      effectiveOn,
      effectiveOn,
      classificationCode,
    ).all<RateRow>();
    return result.results.map(mapRate);
  }


  async auditActiveCoverage(
    effectiveOn: string,
  ): Promise<{
    activationId: string | null;
    scopes: IndiaGstCoverageAuditRecord[];
  }> {
    const active =
      await this.findActive();

    if (!active) {
      return {
        activationId: null,
        scopes: [],
      };
    }

    const result = await this.db.prepare(`
      SELECT
        r.classification_system,
        r.classification_code,
        r.source_record_id,
        r.total_gst_rate,
        r.taxability,
        r.automatic_activation_allowed,
        r.metadata_json
      FROM
        finance_india_gst_rate_records r
      WHERE
        r.activation_id = ?
        AND (
          r.effective_from IS NULL
          OR r.effective_from <= ?
        )
        AND (
          r.effective_to IS NULL
          OR r.effective_to >= ?
        )
      ORDER BY
        r.classification_system,
        r.classification_code,
        r.record_sequence
    `).bind(
      active.activationId,
      effectiveOn,
      effectiveOn,
    ).all<{
      classification_system: string;
      classification_code: string;
      source_record_id: string;
      total_gst_rate: number;
      taxability: string;
      automatic_activation_allowed: number;
      metadata_json: string;
    }>();

    const groups =
      new Map<
        string,
        {
          classificationSystem: string;
          classificationCode: string;
          records: Array<{
            sourceRecordId: string;
            totalGstRate: number;
            taxability: string;
            automaticActivationAllowed:
              boolean;
            manualReviewRequired:
              boolean;
          }>;
        }
      >();

    for (const row of result.results) {
      const key =
        `${row.classification_system}::${row.classification_code}`;

      const metadata =
        JSON.parse(
          row.metadata_json || "{}",
        ) as Record<
          string,
          unknown
        >;

      const group =
        groups.get(key) ?? {
          classificationSystem:
            row.classification_system,
          classificationCode:
            row.classification_code,
          records: [],
        };

      group.records.push({
        sourceRecordId:
          row.source_record_id,
        totalGstRate:
          row.total_gst_rate,
        taxability:
          row.taxability,
        automaticActivationAllowed:
          row.automatic_activation_allowed ===
          1,
        manualReviewRequired:
          metadata.manualReviewRequired ===
          true,
      });

      groups.set(key, group);
    }

    const scopes =
      [...groups.values()].map(
        (group):
          IndiaGstCoverageAuditRecord => {
          const automatic =
            group.records.filter(
              (record) =>
                record
                  .automaticActivationAllowed,
            );

          const manualReview =
            group.records.filter(
              (record) =>
                record
                  .manualReviewRequired,
            );

          const automaticRates =
            [
              ...new Set(
                automatic.map(
                  (record) =>
                    record.totalGstRate,
                ),
              ),
            ].sort(
              (left, right) =>
                left - right,
            );

          let risk:
            IndiaGstCoverageAuditRecord["risk"] =
              "CLEAR";
          const reasons: string[] = [];

          if (
            manualReview.length ===
              group.records.length &&
            group.records.length > 0
          ) {
            risk =
              "ONLY_MANUAL_REVIEW";
            reasons.push(
              "Every effective record at this classification scope requires manual review.",
            );
          } else if (
            automatic.length === 0
          ) {
            risk =
              "NO_AUTOMATIC_FALLBACK";
            reasons.push(
              "No effective record at this classification scope is eligible for automatic determination.",
            );
          } else if (
            automaticRates.length > 1
          ) {
            risk =
              "MULTIPLE_AUTOMATIC_RATES";
            reasons.push(
              "Multiple automatically applicable rates exist at the same classification scope.",
            );
          }

          return {
            classificationSystem:
              group.classificationSystem,
            classificationCode:
              group.classificationCode,
            recordCount:
              group.records.length,
            automaticCandidateCount:
              automatic.length,
            manualReviewCandidateCount:
              manualReview.length,
            taxableCandidateCount:
              group.records.filter(
                (record) =>
                  record.taxability ===
                  "TAXABLE",
              ).length,
            exemptCandidateCount:
              group.records.filter(
                (record) =>
                  record.taxability ===
                  "EXEMPT",
              ).length,
            distinctRateCount:
              new Set(
                group.records.map(
                  (record) =>
                    record.totalGstRate,
                ),
              ).size,
            rates: [
              ...new Set(
                group.records.map(
                  (record) =>
                    record.totalGstRate,
                ),
              ),
            ].sort(
              (left, right) =>
                left - right,
            ),
            sourceRecordIds:
              group.records.map(
                (record) =>
                  record.sourceRecordId,
              ),
            risk,
            reasons,
          };
        },
      );

    scopes.sort(
      (left, right) => {
        if (
          left.risk === "CLEAR" &&
          right.risk !== "CLEAR"
        ) {
          return 1;
        }

        if (
          left.risk !== "CLEAR" &&
          right.risk === "CLEAR"
        ) {
          return -1;
        }

        return (
          left.classificationSystem.localeCompare(
            right.classificationSystem,
          ) ||
          left.classificationCode.localeCompare(
            right.classificationCode,
          )
        );
      },
    );

    return {
      activationId:
        active.activationId,
      scopes,
    };
  }

  async rollbackActivation(activationId: string, input: IndiaGstRollbackRequest): Promise<string | null> {
    const target = await this.findActivationById(activationId);
    const active = await this.findActive();
    if (!target || target.activationStatus !== "ACTIVE" || active?.activationId !== activationId) throw new Error("Only the currently active activation can be rolled back.");
    const priorId = target.supersedesActivationId;
    const now = new Date().toISOString();
    const statements: D1PreparedStatement[] = [
      this.db.prepare(`UPDATE finance_india_gst_rate_activations SET activation_status='ROLLED_BACK', rolled_back_at=?, rolled_back_by_operator_id=?, rolled_back_by_operator_name=?, rollback_reason=?, updated_at=? WHERE activation_id=? AND activation_status='ACTIVE'`).bind(now,input.operatorId,input.operatorName??null,input.reason,now,activationId),
      this.db.prepare(`INSERT INTO finance_india_gst_rate_activation_audit (audit_id,activation_id,event_type,event_at,operator_id,operator_name,reason,reference,related_activation_id,details_json) VALUES (?,?,'ROLLED_BACK',?,?,?,?,?,?,?)`).bind(`gstaudit_${crypto.randomUUID().replaceAll('-','')}`,activationId,now,input.operatorId,input.operatorName??null,input.reason,input.reference??null,priorId,JSON.stringify({restoredActivationId:priorId})),
    ];
    if (priorId) {
      statements.push(
        this.db.prepare(`UPDATE finance_india_gst_rate_activations SET activation_status='ACTIVE', superseded_by_activation_id=NULL, superseded_at=NULL, updated_at=? WHERE activation_id=? AND activation_status='SUPERSEDED'`).bind(now,priorId),
        this.db.prepare(`UPDATE finance_india_gst_rate_active_version SET activation_id=?, activated_at=?, updated_at=? WHERE singleton_id=1`).bind(priorId,now,now),
      );
    } else {
      statements.push(this.db.prepare(`DELETE FROM finance_india_gst_rate_active_version WHERE singleton_id=1`));
    }
    await this.db.batch(statements);
    return priorId;
  }
}
