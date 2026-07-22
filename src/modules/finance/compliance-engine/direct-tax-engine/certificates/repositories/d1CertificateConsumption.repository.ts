import type {
  DirectTaxCertificateConsumption,
} from "../entities";

import type {
  CertificateConsumptionRepository,
  CertificateConsumptionSearchFilters,
} from "./certificateConsumption.repository";

function parseMetadata(
  value: string | null,
): Record<string, unknown> | undefined {
  if (!value) {
    return undefined;
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  }
  catch {
    return undefined;
  }
}

function stringifyMetadata(
  value?: Record<string, unknown>,
): string | null {
  return value ? JSON.stringify(value) : null;
}

function mapRowToConsumption(
  row: Record<string, unknown>,
): DirectTaxCertificateConsumption {
  return {
    id: String(row.id),
    certificateId: String(row.certificate_id),

    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),
    financialYearId: String(row.financial_year_id),

    sourceModule: row.source_module as string | undefined,
    sourceDocumentId:
      row.source_document_id as string | undefined,
    sourceDocumentNumber:
      row.source_document_number as string | undefined,
    sourceDocumentDate:
      row.source_document_date as string | undefined,

    partyId: row.party_id as string | undefined,
    partyName: row.party_name as string | undefined,
    pan: row.pan as string | undefined,

    withholdingCode:
      row.withholding_code as string | undefined,
    paymentNatureCode:
      row.payment_nature_code as string | undefined,

    transactionAmount:
      Number(row.transaction_amount ?? 0),
    eligibleAmount:
      Number(row.eligible_amount ?? 0),
    consumedAmount:
      Number(row.consumed_amount ?? 0),

    currencyCode: String(row.currency_code),

    consumptionStatus:
      row.consumption_status as DirectTaxCertificateConsumption["consumptionStatus"],

    reversedAt: row.reversed_at as string | undefined,
    reversalReason:
      row.reversal_reason as string | undefined,

    metadata:
      parseMetadata(row.metadata_json as string | null),

    createdAt: String(row.created_at),
    createdBy: row.created_by as string | undefined,
  };
}

export class D1CertificateConsumptionRepository
  implements CertificateConsumptionRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async create(
    consumption: DirectTaxCertificateConsumption,
  ): Promise<DirectTaxCertificateConsumption> {
    await this.db
      .prepare(
        `
        INSERT INTO finance_direct_tax_certificate_consumptions (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          certificate_id,
          source_module,
          source_document_id,
          source_document_number,
          source_document_date,
          party_id,
          party_name,
          pan,
          withholding_code,
          payment_nature_code,
          transaction_amount,
          eligible_amount,
          consumed_amount,
          currency_code,
          consumption_status,
          reversed_at,
          reversal_reason,
          created_at,
          created_by,
          metadata_json
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?,
          ?, ?, ?,
          ?, ?,
          ?, ?,
          ?, ?,
          ?
        )
        `,
      )
      .bind(
        consumption.id,
        consumption.tenantId,
        consumption.financeTenantId,
        consumption.organizationId,
        consumption.financialYearId,
        consumption.certificateId,
        consumption.sourceModule ?? null,
        consumption.sourceDocumentId ?? null,
        consumption.sourceDocumentNumber ?? null,
        consumption.sourceDocumentDate ?? null,
        consumption.partyId ?? null,
        consumption.partyName ?? null,
        consumption.pan ?? null,
        consumption.withholdingCode ?? null,
        consumption.paymentNatureCode ?? null,
        consumption.transactionAmount,
        consumption.eligibleAmount,
        consumption.consumedAmount,
        consumption.currencyCode,
        consumption.consumptionStatus,
        consumption.reversedAt ?? null,
        consumption.reversalReason ?? null,
        consumption.createdAt,
        consumption.createdBy ?? null,
        stringifyMetadata(consumption.metadata),
      )
      .run();

    return consumption;
  }

  async search(
    filters: CertificateConsumptionSearchFilters,
  ): Promise<DirectTaxCertificateConsumption[]> {
    const conditions: string[] = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
    ];

    const values: unknown[] = [
      filters.tenantId,
      filters.financeTenantId,
    ];

    if (filters.certificateId) {
      conditions.push("certificate_id = ?");
      values.push(filters.certificateId);
    }

    if (filters.sourceModule) {
      conditions.push("source_module = ?");
      values.push(filters.sourceModule);
    }

    if (filters.sourceDocumentId) {
      conditions.push("source_document_id = ?");
      values.push(filters.sourceDocumentId);
    }

    if (filters.partyId) {
      conditions.push("party_id = ?");
      values.push(filters.partyId);
    }

    if (filters.pan) {
      conditions.push("pan = ?");
      values.push(filters.pan);
    }

    if (filters.status) {
      conditions.push("consumption_status = ?");
      values.push(filters.status);
    }

    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_certificate_consumptions
        WHERE ${conditions.join(" AND ")}
        ORDER BY created_at DESC
        `,
      )
      .bind(...values)
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(
      mapRowToConsumption,
    );
  }

  async sumActiveConsumedAmount(
    tenantId: string,
    certificateId: string,
  ): Promise<number> {
    const row = await this.db
      .prepare(
        `
        SELECT COALESCE(SUM(consumed_amount), 0) AS total
        FROM finance_direct_tax_certificate_consumptions
        WHERE tenant_id = ?
          AND certificate_id = ?
          AND consumption_status = 'ACTIVE'
        `,
      )
      .bind(
        tenantId,
        certificateId,
      )
      .first<{ total: number }>();

    return Number(row?.total ?? 0);
  }
}