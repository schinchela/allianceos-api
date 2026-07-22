import type {
  DirectTaxChallan,
  DirectTaxChallanLine,
  DirectTaxChallanListFilter,
  DirectTaxChallanStatus,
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

function mapLineRow(
  row: Record<string, unknown>,
): DirectTaxChallanLine {
  return {
    id: String(row.id),
    challanId: String(row.challan_id),
    lineNumber: Number(row.line_number),
    sourceType: row.source_type as DirectTaxChallanLine["sourceType"],
    sourceDocumentId: row.source_document_id as string | null,
    sourceLineId: row.source_line_id as string | null,
    partyId: row.party_id as string | null,
    partyName: row.party_name as string | null,
    pan: row.pan as string | null,
    paymentNatureCode: String(row.payment_nature_code),
    withholdingCode: String(row.withholding_code),
    challanCode: String(row.challan_code),
    sectionReference: String(row.section_reference),
    legacySectionReference: row.legacy_section_reference as string | null,
    taxableAmount: Number(row.taxable_amount ?? 0),
    taxAmount: Number(row.tax_amount ?? 0),
    surchargeAmount: Number(row.surcharge_amount ?? 0),
    cessAmount: Number(row.cess_amount ?? 0),
    interestAmount: Number(row.interest_amount ?? 0),
    penaltyAmount: Number(row.penalty_amount ?? 0),
    feeAmount: Number(row.fee_amount ?? 0),
    totalAmount: Number(row.total_amount ?? 0),
    metadata: parseMetadata(row.metadata_json as string | null),
    createdAt: String(row.created_at),
    createdBy: row.created_by as string | null,
  };
}

function mapChallanRow(
  row: Record<string, unknown>,
  lines: DirectTaxChallanLine[],
): DirectTaxChallan {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),
    financialYearId: String(row.financial_year_id),
    challanNumber: String(row.challan_number),
    challanCode: String(row.challan_code),
    sectionReference: String(row.section_reference),
    legacySectionReference: row.legacy_section_reference as string | null,
    assessmentYear: row.assessment_year as string | null,
    taxPeriodFrom: String(row.tax_period_from),
    taxPeriodTo: String(row.tax_period_to),
    dueDate: row.due_date as string | null,
    paymentDate: row.payment_date as string | null,
    cin: row.cin as string | null,
    bsrCode: row.bsr_code as string | null,
    bankReferenceNumber: row.bank_reference_number as string | null,
    status: row.status as DirectTaxChallanStatus,
    totalTaxableAmount: Number(row.total_taxable_amount ?? 0),
    totalTaxAmount: Number(row.total_tax_amount ?? 0),
    totalSurchargeAmount: Number(row.total_surcharge_amount ?? 0),
    totalCessAmount: Number(row.total_cess_amount ?? 0),
    totalInterestAmount: Number(row.total_interest_amount ?? 0),
    totalPenaltyAmount: Number(row.total_penalty_amount ?? 0),
    totalFeeAmount: Number(row.total_fee_amount ?? 0),
    totalAmount: Number(row.total_amount ?? 0),
    remarks: row.remarks as string | null,
    metadata: parseMetadata(row.metadata_json as string | null),
    lines,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    createdBy: row.created_by as string | null,
    updatedBy: row.updated_by as string | null,
  };
}

export class DirectTaxChallanRepository {
  constructor(
    private readonly db: D1Database,
  ) {}

  async create(
    challan: DirectTaxChallan,
  ): Promise<DirectTaxChallan> {
    const batch = [
      this.db
        .prepare(
          `
          INSERT INTO finance_direct_tax_challans (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            financial_year_id,
            challan_number,
            challan_code,
            section_reference,
            legacy_section_reference,
            assessment_year,
            tax_period_from,
            tax_period_to,
            due_date,
            payment_date,
            cin,
            bsr_code,
            bank_reference_number,
            status,
            total_taxable_amount,
            total_tax_amount,
            total_surcharge_amount,
            total_cess_amount,
            total_interest_amount,
            total_penalty_amount,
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
            ?, ?
          )
          `,
        )
        .bind(
          challan.id,
          challan.tenantId,
          challan.financeTenantId,
          challan.organizationId,
          challan.financialYearId,
          challan.challanNumber,
          challan.challanCode,
          challan.sectionReference,
          challan.legacySectionReference ?? null,
          challan.assessmentYear ?? null,
          challan.taxPeriodFrom,
          challan.taxPeriodTo,
          challan.dueDate ?? null,
          challan.paymentDate ?? null,
          challan.cin ?? null,
          challan.bsrCode ?? null,
          challan.bankReferenceNumber ?? null,
          challan.status,
          challan.totalTaxableAmount,
          challan.totalTaxAmount,
          challan.totalSurchargeAmount,
          challan.totalCessAmount,
          challan.totalInterestAmount,
          challan.totalPenaltyAmount,
          challan.totalFeeAmount,
          challan.totalAmount,
          challan.remarks ?? null,
          stringifyMetadata(challan.metadata),
          challan.createdAt,
          challan.updatedAt,
          challan.createdBy ?? null,
          challan.updatedBy ?? null,
        ),
      ...challan.lines.map((line) =>
        this.db
          .prepare(
            `
            INSERT INTO finance_direct_tax_challan_lines (
              id,
              challan_id,
              line_number,
              source_type,
              source_document_id,
              source_line_id,
              party_id,
              party_name,
              pan,
              payment_nature_code,
              withholding_code,
              challan_code,
              section_reference,
              legacy_section_reference,
              taxable_amount,
              tax_amount,
              surcharge_amount,
              cess_amount,
              interest_amount,
              penalty_amount,
              fee_amount,
              total_amount,
              metadata_json,
              created_at,
              created_by
            )
            VALUES (
              ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?
            )
            `,
          )
          .bind(
            line.id,
            line.challanId,
            line.lineNumber,
            line.sourceType,
            line.sourceDocumentId ?? null,
            line.sourceLineId ?? null,
            line.partyId ?? null,
            line.partyName ?? null,
            line.pan ?? null,
            line.paymentNatureCode,
            line.withholdingCode,
            line.challanCode,
            line.sectionReference,
            line.legacySectionReference ?? null,
            line.taxableAmount,
            line.taxAmount,
            line.surchargeAmount,
            line.cessAmount,
            line.interestAmount,
            line.penaltyAmount,
            line.feeAmount,
            line.totalAmount,
            stringifyMetadata(line.metadata),
            line.createdAt,
            line.createdBy ?? null,
          ),
      ),
    ];

    await this.db.batch(batch);

    return challan;
  }

  async findById(
    tenantId: string,
    financeTenantId: string,
    id: string,
  ): Promise<DirectTaxChallan | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_challans
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(
        tenantId,
        financeTenantId,
        id,
      )
      .first<Record<string, unknown>>();

    if (!row) {
      return null;
    }

    const lines = await this.listLines(id);

    return mapChallanRow(row, lines);
  }

  async list(
    filters: DirectTaxChallanListFilter,
  ): Promise<DirectTaxChallan[]> {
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

    if (filters.challanCode) {
      conditions.push("challan_code = ?");
      bindings.push(filters.challanCode);
    }

    if (filters.sectionReference) {
      conditions.push("section_reference = ?");
      bindings.push(filters.sectionReference);
    }

    if (filters.status) {
      conditions.push("status = ?");
      bindings.push(filters.status);
    }

    if (filters.fromDate) {
      conditions.push("tax_period_from >= ?");
      bindings.push(filters.fromDate);
    }

    if (filters.toDate) {
      conditions.push("tax_period_to <= ?");
      bindings.push(filters.toDate);
    }

    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_challans
        WHERE ${conditions.join(" AND ")}
        ORDER BY tax_period_from DESC, challan_number DESC
        `,
      )
      .bind(...bindings)
      .all<Record<string, unknown>>();

    const rows = result.results ?? [];

    return Promise.all(
      rows.map(async (row) =>
        mapChallanRow(
          row,
          await this.listLines(String(row.id)),
        ),
      ),
    );
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    status: DirectTaxChallanStatus;
    paymentDate?: string | null;
    cin?: string | null;
    bsrCode?: string | null;
    bankReferenceNumber?: string | null;
    remarks?: string | null;
    updatedBy?: string | null;
    updatedAt: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_direct_tax_challans
        SET status = ?,
            payment_date = COALESCE(?, payment_date),
            cin = COALESCE(?, cin),
            bsr_code = COALESCE(?, bsr_code),
            bank_reference_number = COALESCE(?, bank_reference_number),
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
        params.paymentDate ?? null,
        params.cin ?? null,
        params.bsrCode ?? null,
        params.bankReferenceNumber ?? null,
        params.remarks ?? null,
        params.updatedBy ?? null,
        params.updatedAt,
        params.tenantId,
        params.financeTenantId,
        params.id,
      )
      .run();
  }

  private async listLines(
    challanId: string,
  ): Promise<DirectTaxChallanLine[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_challan_lines
        WHERE challan_id = ?
        ORDER BY line_number ASC
        `,
      )
      .bind(challanId)
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(mapLineRow);
  }
}