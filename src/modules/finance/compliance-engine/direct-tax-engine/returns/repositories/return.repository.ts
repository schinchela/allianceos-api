import type {
  DirectTaxReturn,
  DirectTaxReturnChallan,
  DirectTaxReturnListFilter,
  DirectTaxReturnStatus,
} from "../entities";

function parseMetadata(
  value: string | null | undefined,
): Record<string, unknown> | undefined {
  if (!value) {
    return undefined;
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

function stringifyMetadata(
  value?: Record<string, unknown>,
): string | null {
  return value ? JSON.stringify(value) : null;
}

function mapReturnChallanRow(
  row: Record<string, unknown>,
): DirectTaxReturnChallan {
  return {
    id: String(row.id),
    returnId: String(row.return_id),
    challanId: String(row.challan_id),
    challanNumber: String(row.challan_number),
    challanCode: String(row.challan_code),
    sectionReference: String(row.section_reference),
    legacySectionReference:
      row.legacy_section_reference as string | null,
    totalAmount: Number(row.total_amount ?? 0),
    createdAt: String(row.created_at),
    createdBy: row.created_by as string | null,
  };
}

function mapReturnRow(
  row: Record<string, unknown>,
  challans: DirectTaxReturnChallan[],
): DirectTaxReturn {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),
    financialYearId: String(row.financial_year_id),
    returnNumber: String(row.return_number),
    returnType: String(row.return_type),
    formCode: String(row.form_code),
    sectionReference: String(row.section_reference),
    legacySectionReference:
      row.legacy_section_reference as string | null,
    assessmentYear: row.assessment_year as string | null,
    quarter: row.quarter as string | null,
    periodFrom: String(row.period_from),
    periodTo: String(row.period_to),
    status: row.status as DirectTaxReturnStatus,
    filedAt: row.filed_at as string | null,
    acknowledgementNumber:
      row.acknowledgement_number as string | null,
    filingReferenceNumber:
      row.filing_reference_number as string | null,
    totalChallans: Number(row.total_challans ?? 0),
    totalDeductees: Number(row.total_deductees ?? 0),
    totalTaxableAmount:
      Number(row.total_taxable_amount ?? 0),
    totalTaxAmount: Number(row.total_tax_amount ?? 0),
    totalSurchargeAmount:
      Number(row.total_surcharge_amount ?? 0),
    totalCessAmount: Number(row.total_cess_amount ?? 0),
    totalInterestAmount:
      Number(row.total_interest_amount ?? 0),
    totalFeeAmount: Number(row.total_fee_amount ?? 0),
    totalAmount: Number(row.total_amount ?? 0),
    remarks: row.remarks as string | null,
    metadata: parseMetadata(row.metadata_json as string | null),
    challans,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    createdBy: row.created_by as string | null,
    updatedBy: row.updated_by as string | null,
  };
}

export class DirectTaxReturnRepository {
  constructor(
    private readonly db: D1Database,
  ) {}

  async create(
    returnRecord: DirectTaxReturn,
  ): Promise<DirectTaxReturn> {
    await this.db
      .prepare(
        `
        INSERT INTO finance_direct_tax_returns (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          return_number,
          return_type,
          form_code,
          section_reference,
          legacy_section_reference,
          assessment_year,
          quarter,
          period_from,
          period_to,
          status,
          filed_at,
          acknowledgement_number,
          filing_reference_number,
          total_challans,
          total_deductees,
          total_taxable_amount,
          total_tax_amount,
          total_surcharge_amount,
          total_cess_amount,
          total_interest_amount,
          total_fee_amount,
          total_amount,
          remarks,
          metadata_json,
          created_at,
          updated_at,
          created_by,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?
        )
        `,
      )
      .bind(
        returnRecord.id,
        returnRecord.tenantId,
        returnRecord.financeTenantId,
        returnRecord.organizationId,
        returnRecord.financialYearId,
        returnRecord.returnNumber,
        returnRecord.returnType,
        returnRecord.formCode,
        returnRecord.sectionReference,
        returnRecord.legacySectionReference ?? null,
        returnRecord.assessmentYear ?? null,
        returnRecord.quarter ?? null,
        returnRecord.periodFrom,
        returnRecord.periodTo,
        returnRecord.status,
        returnRecord.filedAt ?? null,
        returnRecord.acknowledgementNumber ?? null,
        returnRecord.filingReferenceNumber ?? null,
        returnRecord.totalChallans,
        returnRecord.totalDeductees,
        returnRecord.totalTaxableAmount,
        returnRecord.totalTaxAmount,
        returnRecord.totalSurchargeAmount,
        returnRecord.totalCessAmount,
        returnRecord.totalInterestAmount,
        returnRecord.totalFeeAmount,
        returnRecord.totalAmount,
        returnRecord.remarks ?? null,
        stringifyMetadata(returnRecord.metadata),
        returnRecord.createdAt,
        returnRecord.updatedAt,
        returnRecord.createdBy ?? null,
        returnRecord.updatedBy ?? null,
      )
      .run();

    if (returnRecord.challans.length > 0) {
      await this.attachChallans(
        returnRecord.id,
        returnRecord.challans,
      );
    }

    return returnRecord;
  }

  async attachChallans(
    returnId: string,
    challans: DirectTaxReturnChallan[],
  ): Promise<void> {
    if (challans.length === 0) {
      return;
    }

    await this.db.batch(
      challans.map((challan) =>
        this.db
          .prepare(
            `
            INSERT INTO finance_direct_tax_return_challans (
              id,
              return_id,
              challan_id,
              challan_number,
              challan_code,
              section_reference,
              legacy_section_reference,
              total_amount,
              created_at,
              created_by
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
          )
          .bind(
            challan.id,
            returnId,
            challan.challanId,
            challan.challanNumber,
            challan.challanCode,
            challan.sectionReference,
            challan.legacySectionReference ?? null,
            challan.totalAmount,
            challan.createdAt,
            challan.createdBy ?? null,
          ),
      ),
    );
  }

  async list(
    filters: DirectTaxReturnListFilter,
  ): Promise<DirectTaxReturn[]> {
    const conditions = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
    ];

    const bindings: unknown[] = [
      filters.tenantId,
      filters.financeTenantId,
      filters.organizationId,
    ];

    if (filters.financialYearId) {
      conditions.push("financial_year_id = ?");
      bindings.push(filters.financialYearId);
    }

    if (filters.returnType) {
      conditions.push("return_type = ?");
      bindings.push(filters.returnType);
    }

    if (filters.formCode) {
      conditions.push("form_code = ?");
      bindings.push(filters.formCode);
    }

    if (filters.status) {
      conditions.push("status = ?");
      bindings.push(filters.status);
    }

    if (filters.fromDate) {
      conditions.push("period_from >= ?");
      bindings.push(filters.fromDate);
    }

    if (filters.toDate) {
      conditions.push("period_to <= ?");
      bindings.push(filters.toDate);
    }

    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_returns
        WHERE ${conditions.join(" AND ")}
        ORDER BY period_from DESC, return_number DESC
        `,
      )
      .bind(...bindings)
      .all<Record<string, unknown>>();

    return Promise.all(
      (result.results ?? []).map(async (row) =>
        mapReturnRow(
          row,
          await this.listChallans(String(row.id)),
        ),
      ),
    );
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
  }): Promise<DirectTaxReturn | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_returns
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.id,
      )
      .first<Record<string, unknown>>();

    if (!row) {
      return null;
    }

    return mapReturnRow(
      row,
      await this.listChallans(params.id),
    );
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    status: DirectTaxReturnStatus;
    filedAt?: string | null;
    acknowledgementNumber?: string | null;
    filingReferenceNumber?: string | null;
    remarks?: string | null;
    updatedBy?: string | null;
    updatedAt: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_direct_tax_returns
        SET status = ?,
            filed_at = COALESCE(?, filed_at),
            acknowledgement_number = COALESCE(?, acknowledgement_number),
            filing_reference_number = COALESCE(?, filing_reference_number),
            remarks = COALESCE(?, remarks),
            updated_by = ?,
            updated_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.status,
        params.filedAt ?? null,
        params.acknowledgementNumber ?? null,
        params.filingReferenceNumber ?? null,
        params.remarks ?? null,
        params.updatedBy ?? null,
        params.updatedAt,
        params.tenantId,
        params.financeTenantId,
        params.id,
      )
      .run();
  }

  private async listChallans(
    returnId: string,
  ): Promise<DirectTaxReturnChallan[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_return_challans
        WHERE return_id = ?
        ORDER BY challan_number ASC
        `,
      )
      .bind(returnId)
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(
      mapReturnChallanRow,
    );
  }
}