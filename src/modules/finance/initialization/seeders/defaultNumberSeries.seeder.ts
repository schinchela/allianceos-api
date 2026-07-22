import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  FinanceSeeder,
  FinanceSeederContext,
  FinanceSeederResult,
} from "./financeSeeder.types";
import { emptySeederResult } from "./financeSeeder.types";

interface VoucherTypeForSeries {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  voucherCode: string;
  voucherName: string;

  allowManualNumbering: boolean;
  autoNumberingEnabled: boolean;

  sequenceNumber: number;
}

interface ExistingNumberSeries {
  id: string;
  seriesCode: string;
  documentType: string;
}

class DefaultNumberSeriesSeederRepository extends BaseFinanceRepository {
  constructor(db: D1Database) {
    super(db);
  }

  async listVoucherTypes(
    financeTenantId: string,
    organizationId: string,
  ): Promise<VoucherTypeForSeries[]> {
    const rows = await this.all<{
      id: string;

      tenant_id: string;
      finance_tenant_id: string;
      organization_id: string;

      voucher_code: string;
      voucher_name: string;

      allow_manual_numbering: number;
      auto_numbering_enabled: number;

      sequence_number: number;
    }>(
      `
      SELECT
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        voucher_code,
        voucher_name,
        allow_manual_numbering,
        auto_numbering_enabled,
        sequence_number
      FROM finance_voucher_types
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND status = 'ACTIVE'
        AND is_active = 1
        AND auto_numbering_enabled = 1
      ORDER BY sequence_number ASC, voucher_name ASC
      `,
      [
        financeTenantId,
        organizationId,
      ],
    );

    return rows.map((row) => ({
      id: row.id,

      tenantId: row.tenant_id,
      financeTenantId:
        row.finance_tenant_id,
      organizationId:
        row.organization_id,

      voucherCode:
        this.normalizeCode(
          row.voucher_code,
        ),

      voucherName:
        row.voucher_name.trim(),

      allowManualNumbering:
        this.intToBool(
          row.allow_manual_numbering,
        ),

      autoNumberingEnabled:
        this.intToBool(
          row.auto_numbering_enabled,
        ),

      sequenceNumber: Number(
        row.sequence_number || 0,
      ),
    }));
  }

  async findNumberSeries(
    financeTenantId: string,
    organizationId: string,
    seriesCode: string,
  ): Promise<ExistingNumberSeries | null> {
    const row = await this.first<{
      id: string;
      series_code: string;
      document_type: string;
    }>(
      `
      SELECT
        id,
        series_code,
        document_type
      FROM finance_number_series
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND series_code = ?
      LIMIT 1
      `,
      [
        financeTenantId,
        organizationId,
        this.normalizeCode(seriesCode),
      ],
    );

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      seriesCode: row.series_code,
      documentType:
        row.document_type,
    };
  }

  async createNumberSeries(
    context: FinanceSeederContext,
    voucherType: VoucherTypeForSeries,
  ): Promise<void> {
    const seriesCode =
      this.normalizeCode(
        `${voucherType.voucherCode}_DEFAULT`,
      );

    const seriesName =
      `${voucherType.voucherName} Default Series`;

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
        ?, NULL, '-',
        1, 1, 1, 6,
        'FINANCIAL_YEAR', NULL,
        ?, 1, 1,
        'ACTIVE', ?,
        ?, ?, ?, ?
      )
      `,
      [
        FinanceId.create("fnum"),

        voucherType.tenantId,
        voucherType.financeTenantId,
        voucherType.organizationId,

        seriesCode,
        seriesName,
        voucherType.voucherCode,

        voucherType.voucherCode,

        this.boolToInt(
          voucherType.allowManualNumbering,
        ),

        voucherType.sequenceNumber,

        context.now,
        context.userId,
        context.now,
        context.userId,
      ],
    );
  }
}

export class DefaultNumberSeriesSeeder
  implements FinanceSeeder
{
  readonly seederCode =
    "DEFAULT_NUMBER_SERIES";

  constructor(
    private readonly repository:
      DefaultNumberSeriesSeederRepository,
  ) {}

  static create(
    db: D1Database,
  ): DefaultNumberSeriesSeeder {
    return new DefaultNumberSeriesSeeder(
      new DefaultNumberSeriesSeederRepository(
        db,
      ),
    );
  }

  async seed(
    context: FinanceSeederContext,
  ): Promise<FinanceSeederResult> {
    const result = emptySeederResult(
      this.seederCode,
    );

    const voucherTypes =
      await this.repository.listVoucherTypes(
        context.financeTenantId,
        context.organizationId,
      );

    if (voucherTypes.length === 0) {
      result.warnings.push(
        "No active auto-numbered voucher types were found. Default number series were not seeded.",
      );

      return result;
    }

    for (const voucherType of voucherTypes) {
      if (
        !voucherType.autoNumberingEnabled
      ) {
        result.skipped += 1;
        continue;
      }

      const seriesCode =
        `${voucherType.voucherCode}_DEFAULT`;

      const existing =
        await this.repository.findNumberSeries(
          context.financeTenantId,
          context.organizationId,
          seriesCode,
        );

      if (existing) {
        result.skipped += 1;

        if (context.force) {
          result.warnings.push(
            `Number series ${seriesCode} already exists and was preserved.`,
          );
        }

        continue;
      }

      await this.repository.createNumberSeries(
        context,
        voucherType,
      );

      result.created += 1;
    }

    return result;
  }
}