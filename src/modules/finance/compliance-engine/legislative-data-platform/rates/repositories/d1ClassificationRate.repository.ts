import type {
  CreateLegislativeClassificationRateInput,
  LegislativeClassificationRate,
  LegislativeClassificationRateResolutionInput,
  LegislativeClassificationRateResolutionResult,
  LegislativeClassificationRateSearchInput,
  LegislativeClassificationRateSearchResult,
} from "../classificationRate.types";

import {
  clampRateSearchLimit,
  clampRateSearchOffset,
  normalizeRateClassificationCode,
  validateRateComponents,
} from "../classificationRate.utils";

import type {
  ClassificationRateRepository,
} from "./classificationRate.repository";

function parseJsonObject(
  value: string | null,
): Record<string, unknown> | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

function mapRate(
  row: any,
): LegislativeClassificationRate {
  return {
    id: row.id,
    importBatchId: row.import_batch_id,
    providerCode: row.provider_code,
    countryCode: row.country_code,
    lawCode: row.law_code,
    lawVersion: row.law_version,
    classificationId:
      row.classification_id ?? null,
    classificationSystem:
      row.classification_system,
    classificationCode:
      row.classification_code,
    normalizedClassificationCode:
      row.normalized_classification_code,
    matchScope: row.match_scope,
    rateEntryType: row.rate_entry_type,
    taxability: row.taxability,
    totalGstRate: Number(
      row.total_gst_rate ?? 0,
    ),
    cgstRate: Number(row.cgst_rate ?? 0),
    sgstRate: Number(row.sgst_rate ?? 0),
    igstRate: Number(row.igst_rate ?? 0),
    utgstRate: Number(row.utgst_rate ?? 0),
    cessRate:
      row.cess_rate === null ||
      row.cess_rate === undefined
        ? null
        : Number(row.cess_rate),
    cessAmount:
      row.cess_amount === null ||
      row.cess_amount === undefined
        ? null
        : Number(row.cess_amount),
    cessUnitCode:
      row.cess_unit_code ?? null,
    cessCalculationBasis:
      row.cess_calculation_basis ?? null,
    reverseChargeApplicable:
      Boolean(
        row.reverse_charge_applicable,
      ),
    reverseChargeCategory:
      row.reverse_charge_category ?? null,
    inputTaxCreditAllowed:
      row.input_tax_credit_allowed ===
        null ||
      row.input_tax_credit_allowed ===
        undefined
        ? null
        : Boolean(
            row.input_tax_credit_allowed,
          ),
    scheduleCode:
      row.schedule_code ?? null,
    scheduleName:
      row.schedule_name ?? null,
    notificationNumber:
      row.notification_number,
    notificationDate:
      row.notification_date ?? null,
    notificationSerialNumber:
      row.notification_serial_number ??
      null,
    notificationEntryDescription:
      row.notification_entry_description ??
      null,
    conditionExpression:
      parseJsonObject(
        row.condition_expression_json,
      ),
    requiredConditions:
      parseJsonObject(
        row.required_conditions_json,
      ),
    excludedConditions:
      parseJsonObject(
        row.excluded_conditions_json,
      ),
    explanation: row.explanation ?? null,
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to ?? null,
    status: row.status,
    amendsRateId:
      row.amends_rate_id ?? null,
    supersedesRateId:
      row.supersedes_rate_id ?? null,
    supersededByRateId:
      row.superseded_by_rate_id ?? null,
    sourceAuthority:
      row.source_authority,
    sourceDocumentReference:
      row.source_document_reference ??
      null,
    sourceNote: row.source_note ?? null,
    metadata: parseJsonObject(
      row.metadata_json,
    ),
    createdAt: row.created_at,
    createdBy: row.created_by ?? null,
    updatedAt: row.updated_at ?? null,
    updatedBy: row.updated_by ?? null,
  };
}

export class D1ClassificationRateRepository
  implements ClassificationRateRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async createRate(
    input: CreateLegislativeClassificationRateInput,
  ): Promise<void> {
    await this.buildInsertStatement(input).run();
  }

  async createRates(
    inputs: CreateLegislativeClassificationRateInput[],
  ): Promise<void> {
    if (inputs.length === 0) {
      return;
    }

    await this.db.batch(
      inputs.map((input) =>
        this.buildInsertStatement(input),
      ),
    );
  }

  async getRateById(
    id: string,
  ): Promise<LegislativeClassificationRate | null> {
    const row = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_classification_rates
        WHERE id = ?
        LIMIT 1
      `)
      .bind(id)
      .first();

    return row ? mapRate(row) : null;
  }

  async search(
    input: LegislativeClassificationRateSearchInput,
  ): Promise<LegislativeClassificationRateSearchResult> {
    const limit = clampRateSearchLimit(
      input.limit,
    );
    const offset = clampRateSearchOffset(
      input.offset,
    );
    const transactionDate =
      input.transactionDate ??
      new Date().toISOString().slice(0, 10);

    const clauses = [
      "country_code = ?",
      "law_code = ?",
    ];
    const values: unknown[] = [
      input.countryCode,
      input.lawCode,
    ];

    if (input.providerCode) {
      clauses.push("provider_code = ?");
      values.push(input.providerCode);
    }

    if (input.lawVersion) {
      clauses.push("law_version = ?");
      values.push(input.lawVersion);
    }

    if (input.classificationSystem) {
      clauses.push(
        "classification_system = ?",
      );
      values.push(
        input.classificationSystem,
      );
    }

    if (input.classificationCode) {
      clauses.push(
        "normalized_classification_code = ?",
      );
      values.push(
        normalizeRateClassificationCode(
          input.classificationCode,
        ),
      );
    }

    if (input.taxability) {
      clauses.push("taxability = ?");
      values.push(input.taxability);
    }

    if (input.rateEntryType) {
      clauses.push("rate_entry_type = ?");
      values.push(input.rateEntryType);
    }

    if (
      input.reverseChargeApplicable !==
      undefined
    ) {
      clauses.push(
        "reverse_charge_applicable = ?",
      );
      values.push(
        input.reverseChargeApplicable
          ? 1
          : 0,
      );
    }

    if (input.importBatchId) {
      clauses.push("import_batch_id = ?");
      values.push(input.importBatchId);
    }

    if (input.status) {
      clauses.push("status = ?");
      values.push(input.status);
    }

    if (input.activeOnly !== false) {
      clauses.push("status = 'ACTIVE'");
      clauses.push("effective_from <= ?");
      clauses.push(
        "(effective_to IS NULL OR effective_to >= ?)",
      );
      values.push(
        transactionDate,
        transactionDate,
      );
    }

    const whereClause = clauses.join(
      "\n          AND ",
    );

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM finance_legislative_classification_rates
        WHERE ${whereClause}
      `)
      .bind(...values)
      .first<{ total: number }>();

    const result = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_classification_rates
        WHERE ${whereClause}
        ORDER BY
          effective_from DESC,
          notification_number ASC,
          notification_serial_number ASC
        LIMIT ?
        OFFSET ?
      `)
      .bind(...values, limit, offset)
      .all();

    return {
      items: (result.results ?? []).map(
        mapRate,
      ),
      total: Number(countRow?.total ?? 0),
      limit,
      offset,
    };
  }

  async resolve(
    input: LegislativeClassificationRateResolutionInput,
  ): Promise<LegislativeClassificationRateResolutionResult> {
    const normalizedCode =
      normalizeRateClassificationCode(
        input.classificationCode,
      );

    const clauses = [
      "provider_code = ?",
      "country_code = ?",
      "law_code = ?",
      "classification_system = ?",
      "status = 'ACTIVE'",
      "effective_from <= ?",
      "(effective_to IS NULL OR effective_to >= ?)",
      "(? LIKE normalized_classification_code || '%')",
    ];

    const values: unknown[] = [
      input.providerCode,
      input.countryCode,
      input.lawCode,
      input.classificationSystem,
      input.transactionDate,
      input.transactionDate,
      normalizedCode,
    ];

    if (input.lawVersion) {
      clauses.push("law_version = ?");
      values.push(input.lawVersion);
    }

    if (!input.includeConditional) {
      clauses.push(
        "condition_expression_json IS NULL",
      );
      clauses.push(
        "required_conditions_json IS NULL",
      );
      clauses.push(
        "excluded_conditions_json IS NULL",
      );
    }

    const result = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_classification_rates
        WHERE ${clauses.join(
          "\n          AND ",
        )}
        ORDER BY
          LENGTH(
            normalized_classification_code
          ) DESC,
          CASE
            WHEN normalized_classification_code = ?
              THEN 0
            ELSE 1
          END,
          effective_from DESC
      `)
      .bind(...values, normalizedCode)
      .all();

    const allMatches = (
      result.results ?? []
    ).map(mapRate);

    const exactMatches = allMatches.filter(
      (rate) =>
        rate.normalizedClassificationCode ===
        normalizedCode,
    );

    const inheritedMatches =
      allMatches.filter(
        (rate) =>
          rate.normalizedClassificationCode !==
          normalizedCode,
      );

    return {
      matched: allMatches.length > 0,
      exactMatches,
      inheritedMatches,
      allMatches,
    };
  }

  async activateBatch(
    input: {
      importBatchId: string;
      activatedAt: string;
      activatedBy?: string | null;
      supersedeBatchId?: string | null;
      newEffectiveFrom: string;
    },
  ): Promise<void> {
    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(`
          UPDATE finance_legislative_classification_rates
          SET
            status = 'ACTIVE',
            updated_at = ?,
            updated_by = ?
          WHERE import_batch_id = ?
            AND status = 'DRAFT'
        `)
        .bind(
          input.activatedAt,
          input.activatedBy ?? null,
          input.importBatchId,
        ),
    ];

    if (
      input.supersedeBatchId &&
      input.supersedeBatchId !==
        input.importBatchId
    ) {
      statements.push(
        this.db
          .prepare(`
            UPDATE finance_legislative_classification_rates
            SET
              status = 'SUPERSEDED',
              effective_to = CASE
                WHEN effective_to IS NULL
                  OR effective_to >= ?
                THEN date(?, '-1 day')
                ELSE effective_to
              END,
              superseded_by_rate_id =
                superseded_by_rate_id,
              updated_at = ?,
              updated_by = ?
            WHERE import_batch_id = ?
              AND status = 'ACTIVE'
          `)
          .bind(
            input.newEffectiveFrom,
            input.newEffectiveFrom,
            input.activatedAt,
            input.activatedBy ?? null,
            input.supersedeBatchId,
          ),
      );
    }

    await this.db.batch(statements);
  }

  private buildInsertStatement(
    input: CreateLegislativeClassificationRateInput,
  ): D1PreparedStatement {
    const totalGstRate =
      input.totalGstRate ?? 0;
    const cgstRate = input.cgstRate ?? 0;
    const sgstRate = input.sgstRate ?? 0;
    const igstRate = input.igstRate ?? 0;
    const utgstRate = input.utgstRate ?? 0;

    validateRateComponents({
      totalGstRate,
      cgstRate,
      sgstRate,
      igstRate,
      utgstRate,
    });

    const normalizedCode =
      normalizeRateClassificationCode(
        input.classificationCode,
      );

    return this.db
      .prepare(`
        INSERT INTO finance_legislative_classification_rates (
          id,
          import_batch_id,
          provider_code,
          country_code,
          law_code,
          law_version,
          classification_id,
          classification_system,
          classification_code,
          normalized_classification_code,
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
          notification_serial_key,
          notification_entry_description,
          condition_expression_json,
          required_conditions_json,
          excluded_conditions_json,
          explanation,
          effective_from,
          effective_to,
          status,
          amends_rate_id,
          supersedes_rate_id,
          superseded_by_rate_id,
          source_authority,
          source_document_reference,
          source_note,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        input.id,
        input.importBatchId,
        input.providerCode,
        input.countryCode,
        input.lawCode,
        input.lawVersion,
        input.classificationId ?? null,
        input.classificationSystem,
        input.classificationCode,
        normalizedCode,
        input.matchScope ?? "EXACT",
        input.rateEntryType,
        input.taxability,
        totalGstRate,
        cgstRate,
        sgstRate,
        igstRate,
        utgstRate,
        input.cessRate ?? null,
        input.cessAmount ?? null,
        input.cessUnitCode ?? null,
        input.cessCalculationBasis ?? null,
        input.reverseChargeApplicable
          ? 1
          : 0,
        input.reverseChargeCategory ?? null,
        input.inputTaxCreditAllowed ===
          null ||
        input.inputTaxCreditAllowed ===
          undefined
          ? null
          : input.inputTaxCreditAllowed
            ? 1
            : 0,
        input.scheduleCode ?? null,
        input.scheduleName ?? null,
        input.notificationNumber,
        input.notificationDate ?? null,
        input.notificationSerialNumber ??
          null,
        (
          input.notificationSerialNumber ??
          ""
        )
          .trim()
          .toUpperCase(),
        input.notificationEntryDescription ??
          null,
        input.conditionExpression
          ? JSON.stringify(
              input.conditionExpression,
            )
          : null,
        input.requiredConditions
          ? JSON.stringify(
              input.requiredConditions,
            )
          : null,
        input.excludedConditions
          ? JSON.stringify(
              input.excludedConditions,
            )
          : null,
        input.explanation ?? null,
        input.effectiveFrom,
        input.effectiveTo ?? null,
        input.status ?? "DRAFT",
        input.amendsRateId ?? null,
        input.supersedesRateId ?? null,
        input.supersededByRateId ?? null,
        input.sourceAuthority,
        input.sourceDocumentReference ??
          null,
        input.sourceNote ?? null,
        input.metadata
          ? JSON.stringify(input.metadata)
          : null,
        input.createdAt,
        input.createdBy ?? null,
        input.updatedAt ?? null,
        input.updatedBy ?? null,
      );
  }
}
