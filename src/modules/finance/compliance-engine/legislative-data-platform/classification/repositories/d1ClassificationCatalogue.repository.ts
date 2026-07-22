import type {
  CreateLegislativeClassificationInput,
  LegislativeClassification,
  LegislativeClassificationSearchInput,
  LegislativeClassificationSearchResult,
  LegislativeImportBatch,
} from "../classificationCatalogue.types";

import {
  clampClassificationLimit,
  clampClassificationOffset,
  normalizeClassificationCode,
} from "../classificationCatalogue.utils";

import type {
  ClassificationCatalogueRepository,
  LegislativeImportBatchSearchInput,
  LegislativeImportBatchSearchResult,
  UpdateLegislativeImportBatchInput,
} from "./classificationCatalogue.repository";

function parseJsonObject(
  value: string | null,
): Record<string, unknown> | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function parseJsonArray(
  value: string | null,
): string[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);

    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is string =>
            typeof item === "string",
        )
      : [];
  } catch {
    return [];
  }
}

function mapClassification(
  row: any,
): LegislativeClassification {
  return {
    id: row.id,
    importBatchId: row.import_batch_id,
    providerCode: row.provider_code,
    countryCode: row.country_code,
    lawCode: row.law_code,
    lawVersion: row.law_version,
    classificationSystem: row.classification_system,
    code: row.code,
    normalizedCode: row.normalized_code,
    codeLength: Number(row.code_length),
    hierarchyLevel: row.hierarchy_level,
    parentId: row.parent_id ?? null,
    parentCode: row.parent_code ?? null,
    sectionCode: row.section_code ?? null,
    chapterCode: row.chapter_code ?? null,
    headingCode: row.heading_code ?? null,
    subheadingCode: row.subheading_code ?? null,
    tariffItemCode: row.tariff_item_code ?? null,
    shortDescription: row.short_description ?? null,
    description: row.description,
    searchText: row.search_text,
    keywords: parseJsonArray(row.keywords_json),
    unitOfQuantityCode:
      row.unit_of_quantity_code ?? null,
    isLeaf: Boolean(row.is_leaf),
    status: row.status,
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to ?? null,
    sourceAuthority: row.source_authority,
    sourceDocumentReference:
      row.source_document_reference ?? null,
    sourceSerialNumber:
      row.source_serial_number ?? null,
    sourceNote: row.source_note ?? null,
    replacesClassificationId:
      row.replaces_classification_id ?? null,
    replacedByClassificationId:
      row.replaced_by_classification_id ?? null,
    metadata: parseJsonObject(row.metadata_json),
    createdAt: row.created_at,
    createdBy: row.created_by ?? null,
    updatedAt: row.updated_at ?? null,
    updatedBy: row.updated_by ?? null,
  };
}

function mapImportBatch(
  row: any,
): LegislativeImportBatch {
  return {
    id: row.id,
    providerCode: row.provider_code,
    countryCode: row.country_code,
    lawCode: row.law_code,
    lawVersion: row.law_version,
    datasetType: row.dataset_type,
    sourceAuthority: row.source_authority,
    sourceDocumentName:
      row.source_document_name,
    sourceDocumentReference:
      row.source_document_reference ?? null,
    sourceDocumentDate:
      row.source_document_date ?? null,
    sourceVersion: row.source_version,
    sourceUrl: row.source_url ?? null,
    checksumSha256: row.checksum_sha256 ?? null,
    importedRecordCount: Number(
      row.imported_record_count ?? 0,
    ),
    rejectedRecordCount: Number(
      row.rejected_record_count ?? 0,
    ),
    validationStatus: row.validation_status,
    validationReport: parseJsonObject(
      row.validation_report_json,
    ),
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to ?? null,
    activatedAt: row.activated_at ?? null,
    supersededByBatchId:
      row.superseded_by_batch_id ?? null,
    metadata: parseJsonObject(row.metadata_json),
    createdAt: row.created_at,
    createdBy: row.created_by ?? null,
    updatedAt: row.updated_at ?? null,
    updatedBy: row.updated_by ?? null,
  };
}

export class D1ClassificationCatalogueRepository
  implements ClassificationCatalogueRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async createImportBatch(
    batch: LegislativeImportBatch,
  ): Promise<void> {
    await this.db
      .prepare(`
        INSERT INTO finance_legislative_import_batches (
          id,
          provider_code,
          country_code,
          law_code,
          law_version,
          dataset_type,
          source_authority,
          source_document_name,
          source_document_reference,
          source_document_date,
          source_version,
          source_url,
          checksum_sha256,
          imported_record_count,
          rejected_record_count,
          validation_status,
          validation_report_json,
          effective_from,
          effective_to,
          activated_at,
          superseded_by_batch_id,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `)
      .bind(
        batch.id,
        batch.providerCode,
        batch.countryCode,
        batch.lawCode,
        batch.lawVersion,
        batch.datasetType,
        batch.sourceAuthority,
        batch.sourceDocumentName,
        batch.sourceDocumentReference,
        batch.sourceDocumentDate,
        batch.sourceVersion,
        batch.sourceUrl,
        batch.checksumSha256,
        batch.importedRecordCount,
        batch.rejectedRecordCount,
        batch.validationStatus,
        batch.validationReport
          ? JSON.stringify(batch.validationReport)
          : null,
        batch.effectiveFrom,
        batch.effectiveTo,
        batch.activatedAt,
        batch.supersededByBatchId,
        batch.metadata
          ? JSON.stringify(batch.metadata)
          : null,
        batch.createdAt,
        batch.createdBy,
        batch.updatedAt,
        batch.updatedBy,
      )
      .run();
  }

  async updateImportBatch(
    id: string,
    input: UpdateLegislativeImportBatchInput,
  ): Promise<void> {
    const assignments: string[] = [];
    const values: unknown[] = [];

    if (
      input.importedRecordCount !== undefined
    ) {
      assignments.push(
        "imported_record_count = ?",
      );
      values.push(input.importedRecordCount);
    }

    if (
      input.rejectedRecordCount !== undefined
    ) {
      assignments.push(
        "rejected_record_count = ?",
      );
      values.push(input.rejectedRecordCount);
    }

    if (input.validationStatus !== undefined) {
      assignments.push("validation_status = ?");
      values.push(input.validationStatus);
    }

    if (input.validationReport !== undefined) {
      assignments.push(
        "validation_report_json = ?",
      );
      values.push(
        input.validationReport
          ? JSON.stringify(
              input.validationReport,
            )
          : null,
      );
    }

    if (input.activatedAt !== undefined) {
      assignments.push("activated_at = ?");
      values.push(input.activatedAt);
    }

    if (
      input.supersededByBatchId !== undefined
    ) {
      assignments.push(
        "superseded_by_batch_id = ?",
      );
      values.push(input.supersededByBatchId);
    }

    assignments.push("updated_at = ?");
    values.push(input.updatedAt);

    assignments.push("updated_by = ?");
    values.push(input.updatedBy ?? null);

    values.push(id);

    await this.db
      .prepare(`
        UPDATE finance_legislative_import_batches
        SET ${assignments.join(", ")}
        WHERE id = ?
      `)
      .bind(...values)
      .run();
  }

  async getImportBatchById(
    id: string,
  ): Promise<LegislativeImportBatch | null> {
    const row = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_import_batches
        WHERE id = ?
        LIMIT 1
      `)
      .bind(id)
      .first();

    return row ? mapImportBatch(row) : null;
  }

  async searchImportBatches(
    input: LegislativeImportBatchSearchInput,
  ): Promise<LegislativeImportBatchSearchResult> {
    const limit = Math.max(
      1,
      Math.min(
        250,
        Number.isFinite(input.limit)
          ? Math.trunc(input.limit as number)
          : 50,
      ),
    );

    const offset = Math.max(
      0,
      Number.isFinite(input.offset)
        ? Math.trunc(input.offset as number)
        : 0,
    );

    const clauses: string[] = [];
    const values: unknown[] = [];

    if (input.providerCode) {
      clauses.push("provider_code = ?");
      values.push(input.providerCode);
    }

    if (input.countryCode) {
      clauses.push("country_code = ?");
      values.push(input.countryCode);
    }

    if (input.lawCode) {
      clauses.push("law_code = ?");
      values.push(input.lawCode);
    }

    if (input.lawVersion) {
      clauses.push("law_version = ?");
      values.push(input.lawVersion);
    }

    if (input.datasetType) {
      clauses.push("dataset_type = ?");
      values.push(input.datasetType);
    }

    if (input.validationStatus) {
      clauses.push("validation_status = ?");
      values.push(input.validationStatus);
    }

    const whereClause =
      clauses.length > 0
        ? `WHERE ${clauses.join(" AND ")}`
        : "";

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM finance_legislative_import_batches
        ${whereClause}
      `)
      .bind(...values)
      .first<{ total: number }>();

    const result = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_import_batches
        ${whereClause}
        ORDER BY
          created_at DESC,
          id DESC
        LIMIT ?
        OFFSET ?
      `)
      .bind(
        ...values,
        limit,
        offset,
      )
      .all();

    return {
      items: (result.results ?? []).map(
        mapImportBatch,
      ),
      total: Number(countRow?.total ?? 0),
      limit,
      offset,
    };
  }

  async activateImportBatch(
    input: {
      batchId: string;
      activatedAt: string;
      activatedBy?: string | null;
      supersedeBatchId?: string | null;
    },
  ): Promise<void> {
    const batch = await this.getImportBatchById(
      input.batchId,
    );

    if (!batch) {
      throw new Error(
        "Legislative import batch not found.",
      );
    }

    if (
      batch.validationStatus !== "VALID" &&
      batch.validationStatus !==
        "VALID_WITH_WARNINGS"
    ) {
      throw new Error(
        "Only a validated legislative import batch can be activated.",
      );
    }

    if (batch.importedRecordCount <= 0) {
      throw new Error(
        "An empty legislative import batch cannot be activated.",
      );
    }

    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(`
          UPDATE finance_legislative_classifications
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
          input.batchId,
        ),
      this.db
        .prepare(`
          UPDATE finance_legislative_import_batches
          SET
            activated_at = ?,
            updated_at = ?,
            updated_by = ?
          WHERE id = ?
        `)
        .bind(
          input.activatedAt,
          input.activatedAt,
          input.activatedBy ?? null,
          input.batchId,
        ),
    ];

    if (
      input.supersedeBatchId &&
      input.supersedeBatchId !== input.batchId
    ) {
      const supersededBatch =
        await this.getImportBatchById(
          input.supersedeBatchId,
        );

      if (!supersededBatch) {
        throw new Error(
          "The batch selected for supersession was not found.",
        );
      }

      if (
        supersededBatch.providerCode !==
          batch.providerCode ||
        supersededBatch.countryCode !==
          batch.countryCode ||
        supersededBatch.lawCode !==
          batch.lawCode ||
        supersededBatch.datasetType !==
          batch.datasetType
      ) {
        throw new Error(
          "Only a batch from the same provider, law and dataset type can be superseded.",
        );
      }

      statements.push(
        this.db
          .prepare(`
            UPDATE finance_legislative_classifications
            SET
              status = 'SUPERSEDED',
              effective_to = CASE
                WHEN effective_to IS NULL
                  OR effective_to >= ?
                THEN date(?, '-1 day')
                ELSE effective_to
              END,
              replaced_by_classification_id =
                replaced_by_classification_id,
              updated_at = ?,
              updated_by = ?
            WHERE import_batch_id = ?
              AND status = 'ACTIVE'
          `)
          .bind(
            batch.effectiveFrom,
            batch.effectiveFrom,
            input.activatedAt,
            input.activatedBy ?? null,
            input.supersedeBatchId,
          ),
      );

      statements.push(
        this.db
          .prepare(`
            UPDATE finance_legislative_import_batches
            SET
              validation_status = 'SUPERSEDED',
              superseded_by_batch_id = ?,
              updated_at = ?,
              updated_by = ?
            WHERE id = ?
          `)
          .bind(
            input.batchId,
            input.activatedAt,
            input.activatedBy ?? null,
            input.supersedeBatchId,
          ),
      );
    }

    await this.db.batch(statements);
  }

  async createClassification(
    input: CreateLegislativeClassificationInput,
  ): Promise<void> {
    await this.insertClassification(input);
  }

  async createClassifications(
    inputs: CreateLegislativeClassificationInput[],
  ): Promise<void> {
    if (inputs.length === 0) {
      return;
    }

    const statements = inputs.map(
      (input) =>
        this.buildInsertStatement(input),
    );

    await this.db.batch(statements);
  }

  async getClassificationById(
    id: string,
  ): Promise<LegislativeClassification | null> {
    const row = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_classifications
        WHERE id = ?
        LIMIT 1
      `)
      .bind(id)
      .first();

    return row ? mapClassification(row) : null;
  }

  async findEffectiveByCode(
    input: {
      providerCode: string;
      countryCode: string;
      lawCode: string;
      lawVersion?: string;
      classificationSystem:
        LegislativeClassification["classificationSystem"];
      code: string;
      transactionDate: string;
    },
  ): Promise<LegislativeClassification | null> {
    const clauses = [
      "provider_code = ?",
      "country_code = ?",
      "law_code = ?",
      "classification_system = ?",
      "normalized_code = ?",
      "status = 'ACTIVE'",
      "effective_from <= ?",
      "(effective_to IS NULL OR effective_to >= ?)",
    ];

    const values: unknown[] = [
      input.providerCode,
      input.countryCode,
      input.lawCode,
      input.classificationSystem,
      normalizeClassificationCode(input.code),
      input.transactionDate,
      input.transactionDate,
    ];

    if (input.lawVersion) {
      clauses.push("law_version = ?");
      values.push(input.lawVersion);
    }

    const row = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_classifications
        WHERE ${clauses.join("\n          AND ")}
        ORDER BY
          effective_from DESC,
          created_at DESC
        LIMIT 1
      `)
      .bind(...values)
      .first();

    return row ? mapClassification(row) : null;
  }

  async search(
    input: LegislativeClassificationSearchInput,
  ): Promise<LegislativeClassificationSearchResult> {
    const limit = clampClassificationLimit(
      input.limit,
    );
    const offset = clampClassificationOffset(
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
      clauses.push("classification_system = ?");
      values.push(input.classificationSystem);
    }

    if (input.parentId) {
      clauses.push("parent_id = ?");
      values.push(input.parentId);
    }

    if (input.parentCode) {
      clauses.push("parent_code = ?");
      values.push(
        normalizeClassificationCode(
          input.parentCode,
        ),
      );
    }

    if (input.hierarchyLevel) {
      clauses.push("hierarchy_level = ?");
      values.push(input.hierarchyLevel);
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

    if (input.leafOnly) {
      clauses.push("is_leaf = 1");
    }

    if (input.codePrefix?.trim()) {
      clauses.push("normalized_code LIKE ?");
      values.push(
        `${normalizeClassificationCode(
          input.codePrefix,
        )}%`,
      );
    }

    if (input.query?.trim()) {
      const rawQuery = input.query.trim();
      const normalizedCode =
        normalizeClassificationCode(rawQuery);
      const normalizedText =
        rawQuery.toLowerCase().replace(/\s+/g, " ");

      clauses.push(`(
        normalized_code LIKE ?
        OR search_text LIKE ?
      )`);
      values.push(
        `${normalizedCode}%`,
        `%${normalizedText}%`,
      );
    }

    const whereClause = clauses.join(
      "\n          AND ",
    );

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM finance_legislative_classifications
        WHERE ${whereClause}
      `)
      .bind(...values)
      .first<{ total: number }>();

    const result = await this.db
      .prepare(`
        SELECT *
        FROM finance_legislative_classifications
        WHERE ${whereClause}
        ORDER BY
          CASE
            WHEN normalized_code = ? THEN 0
            WHEN normalized_code LIKE ? THEN 1
            ELSE 2
          END,
          code_length ASC,
          normalized_code ASC,
          effective_from DESC
        LIMIT ?
        OFFSET ?
      `)
      .bind(
        ...values,
        input.query
          ? normalizeClassificationCode(
              input.query,
            )
          : "",
        input.query
          ? `${normalizeClassificationCode(
              input.query,
            )}%`
          : "",
        limit,
        offset,
      )
      .all();

    return {
      items: (result.results ?? []).map(
        mapClassification,
      ),
      total: Number(countRow?.total ?? 0),
      limit,
      offset,
    };
  }

  private async insertClassification(
    input: CreateLegislativeClassificationInput,
  ): Promise<void> {
    await this.buildInsertStatement(input).run();
  }

  private buildInsertStatement(
    input: CreateLegislativeClassificationInput,
  ): D1PreparedStatement {
    const normalizedCode =
      normalizeClassificationCode(input.code);

    const searchText = [
      input.code,
      normalizedCode,
      input.shortDescription,
      input.description,
      ...(input.keywords ?? []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

    return this.db
      .prepare(`
        INSERT INTO finance_legislative_classifications (
          id,
          import_batch_id,
          provider_code,
          country_code,
          law_code,
          law_version,
          classification_system,
          code,
          normalized_code,
          code_length,
          hierarchy_level,
          parent_id,
          parent_code,
          section_code,
          chapter_code,
          heading_code,
          subheading_code,
          tariff_item_code,
          short_description,
          description,
          search_text,
          keywords_json,
          unit_of_quantity_code,
          is_leaf,
          status,
          effective_from,
          effective_to,
          source_authority,
          source_document_reference,
          source_serial_number,
          source_note,
          replaces_classification_id,
          replaced_by_classification_id,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `)
      .bind(
        input.id,
        input.importBatchId,
        input.providerCode,
        input.countryCode,
        input.lawCode,
        input.lawVersion,
        input.classificationSystem,
        input.code,
        normalizedCode,
        normalizedCode.length,
        input.hierarchyLevel,
        input.parentId ?? null,
        input.parentCode
          ? normalizeClassificationCode(
              input.parentCode,
            )
          : null,
        input.sectionCode ?? null,
        input.chapterCode ?? null,
        input.headingCode ?? null,
        input.subheadingCode ?? null,
        input.tariffItemCode ?? null,
        input.shortDescription ?? null,
        input.description,
        searchText,
        input.keywords
          ? JSON.stringify(input.keywords)
          : null,
        input.unitOfQuantityCode ?? null,
        input.isLeaf ? 1 : 0,
        input.status ?? "ACTIVE",
        input.effectiveFrom,
        input.effectiveTo ?? null,
        input.sourceAuthority,
        input.sourceDocumentReference ?? null,
        input.sourceSerialNumber ?? null,
        input.sourceNote ?? null,
        input.replacesClassificationId ?? null,
        input.replacedByClassificationId ?? null,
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
