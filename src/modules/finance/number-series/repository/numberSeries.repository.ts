import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";

import type {
  CreateNumberSeriesDto,
  UpdateNumberSeriesDto,
} from "../dto/numberSeries.dto";

import {
  mapNumberSeriesRow,
  type NumberSeriesEntity,
  type NumberSeriesRow,
  type NumberSeriesStatus,
} from "../entities/numberSeries.entity";

interface NumberSeriesScope {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
}

interface NumberSeriesRecordScope
  extends NumberSeriesScope {
  id: string;
}

export class NumberSeriesRepository extends BaseFinanceRepository {
  constructor(db: D1Database) {
    super(db);
  }

  async list(
    scope: NumberSeriesScope & {
      status?: string;
    },
  ): Promise<NumberSeriesEntity[]> {
    const bindings: Array<
      string | number | null
    > = [
      scope.tenantId,
      scope.financeTenantId,
      scope.organizationId,
    ];

    let sql = `
      SELECT *
      FROM finance_number_series
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
    `;

    if (
      scope.status &&
      scope.status !== "ALL"
    ) {
      sql += `
        AND status = ?
      `;

      bindings.push(scope.status);
    }

    sql += `
      ORDER BY
        sequence_number ASC,
        series_code ASC
    `;

    const rows =
      await this.all<NumberSeriesRow>(
        sql,
        bindings,
      );

    return rows.map(mapNumberSeriesRow);
  }

  async findById(
    scope: NumberSeriesRecordScope,
  ): Promise<NumberSeriesEntity | null> {
    const row =
      await this.first<NumberSeriesRow>(
        `
        SELECT *
        FROM finance_number_series
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
        [
          scope.tenantId,
          scope.financeTenantId,
          scope.organizationId,
          scope.id,
        ],
      );

    return row
      ? mapNumberSeriesRow(row)
      : null;
  }

  async findByCode(
    scope: NumberSeriesScope & {
      seriesCode: string;
      excludeId?: string;
    },
  ): Promise<NumberSeriesEntity | null> {
    const normalizedSeriesCode =
      this.normalizeCode(
        scope.seriesCode,
      );

    const bindings: Array<
      string | number | null
    > = [
      scope.tenantId,
      scope.financeTenantId,
      scope.organizationId,
      normalizedSeriesCode,
    ];

    let sql = `
      SELECT *
      FROM finance_number_series
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND series_code = ?
    `;

    if (scope.excludeId) {
      sql += `
        AND id <> ?
      `;

      bindings.push(scope.excludeId);
    }

    sql += `
      LIMIT 1
    `;

    const row =
      await this.first<NumberSeriesRow>(
        sql,
        bindings,
      );

    return row
      ? mapNumberSeriesRow(row)
      : null;
  }

  async findDefaultForDocumentType(
    scope: NumberSeriesScope & {
      documentType: string;
      excludeId?: string;
    },
  ): Promise<NumberSeriesEntity | null> {
    const bindings: Array<
      string | number | null
    > = [
      scope.tenantId,
      scope.financeTenantId,
      scope.organizationId,
      this.normalizeCode(
        scope.documentType,
      ),
    ];

    let sql = `
      SELECT *
      FROM finance_number_series
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND document_type = ?
        AND is_default = 1
    `;

    if (scope.excludeId) {
      sql += `
        AND id <> ?
      `;

      bindings.push(scope.excludeId);
    }

    sql += `
      LIMIT 1
    `;

    const row =
      await this.first<NumberSeriesRow>(
        sql,
        bindings,
      );

    return row
      ? mapNumberSeriesRow(row)
      : null;
  }

  async create(record: {
    id: string;

    tenantId: string;
    financeTenantId: string;
    organizationId: string;

    dto: CreateNumberSeriesDto;

    userId: string | null;
    now: string;
  }): Promise<NumberSeriesEntity> {
    const startingNumber =
      record.dto.startingNumber ?? 1;

    const currentNumber =
      record.dto.currentNumber ??
      startingNumber;

    await this.run(
      `
      INSERT INTO finance_number_series (
        id,

        tenant_id,
        finance_tenant_id,
        organization_id,

        series_code,
        series_name,
        document_type,

        prefix,
        suffix,
        separator,

        starting_number,
        current_number,
        increment_by,
        padding_length,

        reset_policy,
        financial_year_id,

        allow_manual_override,
        is_default,
        is_system,

        status,
        sequence_number,

        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (
        ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?,
        ?, ?, ?, ?
      )
      `,
      [
        record.id,

        record.tenantId,
        record.financeTenantId,
        record.organizationId,

        this.normalizeCode(
          record.dto.seriesCode,
        ),

        record.dto.seriesName.trim(),

        this.normalizeCode(
          record.dto.documentType,
        ),

        record.dto.prefix ?? null,
        record.dto.suffix ?? null,
        record.dto.separator ?? "-",

        startingNumber,
        currentNumber,
        record.dto.incrementBy ?? 1,
        record.dto.paddingLength ?? 6,

        record.dto.resetPolicy ??
          "FINANCIAL_YEAR",

        record.dto.financialYearId ??
          null,

        record.dto.allowManualOverride
          ? 1
          : 0,

        record.dto.isDefault
          ? 1
          : 0,

        record.dto.isSystem
          ? 1
          : 0,

        record.dto.status ?? "ACTIVE",
        record.dto.sequenceNumber ?? 0,

        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created =
      await this.findById({
        tenantId: record.tenantId,
        financeTenantId:
          record.financeTenantId,
        organizationId:
          record.organizationId,
        id: record.id,
      });

    return this.ensureFound(
      created,
      "Unable to read created number series.",
    );
  }

  async update(record: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;

    id: string;

    dto: UpdateNumberSeriesDto;

    userId: string | null;
    now: string;
  }): Promise<NumberSeriesEntity> {
    const existing =
      await this.findById({
        tenantId: record.tenantId,
        financeTenantId:
          record.financeTenantId,
        organizationId:
          record.organizationId,
        id: record.id,
      });

    const current = this.ensureFound(
      existing,
      "Number series not found.",
    );

    await this.run(
      `
      UPDATE finance_number_series
      SET
        series_code = ?,
        series_name = ?,
        document_type = ?,

        prefix = ?,
        suffix = ?,
        separator = ?,

        starting_number = ?,
        current_number = ?,
        increment_by = ?,
        padding_length = ?,

        reset_policy = ?,
        financial_year_id = ?,

        allow_manual_override = ?,
        is_default = ?,
        is_system = ?,

        status = ?,
        sequence_number = ?,

        updated_at = ?,
        updated_by = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        record.dto.seriesCode !==
        undefined
          ? this.normalizeCode(
              record.dto.seriesCode,
            )
          : current.seriesCode,

        record.dto.seriesName !==
        undefined
          ? record.dto.seriesName.trim()
          : current.seriesName,

        record.dto.documentType !==
        undefined
          ? this.normalizeCode(
              record.dto.documentType,
            )
          : current.documentType,

        record.dto.prefix !== undefined
          ? record.dto.prefix
          : current.prefix,

        record.dto.suffix !== undefined
          ? record.dto.suffix
          : current.suffix,

        record.dto.separator !==
        undefined
          ? record.dto.separator
          : current.separator,

        record.dto.startingNumber !==
        undefined
          ? record.dto.startingNumber
          : current.startingNumber,

        record.dto.currentNumber !==
        undefined
          ? record.dto.currentNumber
          : current.currentNumber,

        record.dto.incrementBy !==
        undefined
          ? record.dto.incrementBy
          : current.incrementBy,

        record.dto.paddingLength !==
        undefined
          ? record.dto.paddingLength
          : current.paddingLength,

        record.dto.resetPolicy !==
        undefined
          ? record.dto.resetPolicy
          : current.resetPolicy,

        record.dto.financialYearId !==
        undefined
          ? record.dto.financialYearId
          : current.financialYearId,

        record.dto.allowManualOverride !==
        undefined
          ? record.dto.allowManualOverride
            ? 1
            : 0
          : current.allowManualOverride
            ? 1
            : 0,

        record.dto.isDefault !== undefined
          ? record.dto.isDefault
            ? 1
            : 0
          : current.isDefault
            ? 1
            : 0,

        record.dto.isSystem !== undefined
          ? record.dto.isSystem
            ? 1
            : 0
          : current.isSystem
            ? 1
            : 0,

        record.dto.status ??
          current.status,

        record.dto.sequenceNumber !==
        undefined
          ? record.dto.sequenceNumber
          : current.sequenceNumber,

        record.now,
        record.userId,

        record.tenantId,
        record.financeTenantId,
        record.organizationId,
        record.id,
      ],
    );

    const updated =
      await this.findById({
        tenantId: record.tenantId,
        financeTenantId:
          record.financeTenantId,
        organizationId:
          record.organizationId,
        id: record.id,
      });

    return this.ensureFound(
      updated,
      "Unable to read updated number series.",
    );
  }

  async compareAndSwapCurrentNumber(record: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  id: string;

  expectedCurrentNumber: number;
  nextNumber: number;

  userId: string | null;
  now: string;
}): Promise<boolean> {
  const result = await this.run(
    `
    UPDATE finance_number_series
    SET
      current_number = ?,
      updated_at = ?,
      updated_by = ?
    WHERE tenant_id = ?
      AND finance_tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND status = 'ACTIVE'
      AND current_number = ?
    `,
    [
      record.nextNumber,
      record.now,
      record.userId,

      record.tenantId,
      record.financeTenantId,
      record.organizationId,
      record.id,

      record.expectedCurrentNumber,
    ],
  );

  return result.meta.changes === 1;
}

  async setStatus(record: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;

    id: string;
    status: NumberSeriesStatus;

    userId: string | null;
    now: string;
  }): Promise<NumberSeriesEntity> {
    await this.run(
      `
      UPDATE finance_number_series
      SET
        status = ?,
        updated_at = ?,
        updated_by = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        record.status,
        record.now,
        record.userId,

        record.tenantId,
        record.financeTenantId,
        record.organizationId,
        record.id,
      ],
    );

    const updated =
      await this.findById({
        tenantId: record.tenantId,
        financeTenantId:
          record.financeTenantId,
        organizationId:
          record.organizationId,
        id: record.id,
      });

    return this.ensureFound(
      updated,
      "Unable to read updated number series.",
    );
  }

  async delete(
    scope: NumberSeriesRecordScope,
  ): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_number_series
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        scope.tenantId,
        scope.financeTenantId,
        scope.organizationId,
        scope.id,
      ],
    );
  }
}