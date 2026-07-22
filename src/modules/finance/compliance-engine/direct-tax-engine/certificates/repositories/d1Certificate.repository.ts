import type {
  DirectTaxCertificate,
} from "../entities";

import type {
  CertificateRepository,
  CertificateSearchFilters,
} from "./certificate.repository";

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
  return value
    ? JSON.stringify(value)
    : null;
}

function mapRowToCertificate(
  row: Record<string, unknown>,
): DirectTaxCertificate {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),
    financialYearId: String(row.financial_year_id),

    certificateNumber: String(row.certificate_number),
    certificateType: row.certificate_type as DirectTaxCertificate["certificateType"],

    authorityName: row.authority_name as string | undefined,
    authorityReference: row.authority_reference as string | undefined,
    authorityOrderNumber: row.authority_order_number as string | undefined,

    partyId: row.party_id as string | undefined,
    partyCode: row.party_code as string | undefined,
    partyName: String(row.party_name),
    pan: row.pan as string | undefined,
    tan: row.tan as string | undefined,
    residency: row.residency as string | undefined,

    withholdingCode: String(row.withholding_code),
    paymentNatureCode: String(row.payment_nature_code),
    sectionReference: row.section_reference as string | undefined,
    taxMechanism: String(row.tax_mechanism),

    issueDate: row.issue_date as string | undefined,
    effectiveFrom: String(row.effective_from),
    effectiveTo: String(row.effective_to),

    approvedRatePercent:
      row.approved_rate_percent === null ||
      row.approved_rate_percent === undefined
        ? undefined
        : Number(row.approved_rate_percent),

    approvedAmountLimit:
      row.approved_amount_limit === null ||
      row.approved_amount_limit === undefined
        ? undefined
        : Number(row.approved_amount_limit),

    currencyCode: String(row.currency_code),

    status: row.status as DirectTaxCertificate["status"],

    cancelledAt: row.cancelled_at as string | undefined,
    expiredAt: row.expired_at as string | undefined,
    remarks: row.remarks as string | undefined,

    certificateDocumentId:
      row.certificate_document_id as string | undefined,

    certificateDocumentName:
      row.certificate_document_name as string | undefined,

    metadata:
      parseMetadata(row.metadata_json as string | null),

    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    createdBy: row.created_by as string | undefined,
    updatedBy: row.updated_by as string | undefined,
  };
}

export class D1CertificateRepository
  implements CertificateRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async create(
    certificate: DirectTaxCertificate,
  ): Promise<DirectTaxCertificate> {
    await this.db
      .prepare(
        `
        INSERT INTO finance_direct_tax_certificates (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          certificate_number,
          certificate_type,
          authority_name,
          authority_reference,
          authority_order_number,
          party_id,
          party_code,
          party_name,
          pan,
          tan,
          residency,
          withholding_code,
          payment_nature_code,
          section_reference,
          tax_mechanism,
          issue_date,
          effective_from,
          effective_to,
          approved_rate_percent,
          approved_amount_limit,
          consumed_amount,
          remaining_amount,
          currency_code,
          status,
          cancelled_at,
          expired_at,
          remarks,
          certificate_document_id,
          certificate_document_name,
          created_at,
          updated_at,
          created_by,
          updated_by,
          metadata_json
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?,
          ?, ?, ?, ?, ?
        )
        `,
      )
      .bind(
        certificate.id,
        certificate.tenantId,
        certificate.financeTenantId,
        certificate.organizationId,
        certificate.financialYearId,
        certificate.certificateNumber,
        certificate.certificateType,
        certificate.authorityName ?? null,
        certificate.authorityReference ?? null,
        certificate.authorityOrderNumber ?? null,
        certificate.partyId ?? null,
        certificate.partyCode ?? null,
        certificate.partyName,
        certificate.pan ?? null,
        certificate.tan ?? null,
        certificate.residency ?? null,
        certificate.withholdingCode,
        certificate.paymentNatureCode,
        certificate.sectionReference ?? null,
        certificate.taxMechanism,
        certificate.issueDate ?? null,
        certificate.effectiveFrom,
        certificate.effectiveTo,
        certificate.approvedRatePercent ?? null,
        certificate.approvedAmountLimit ?? null,
        0,
        certificate.approvedAmountLimit ?? null,
        certificate.currencyCode,
        certificate.status,
        certificate.cancelledAt ?? null,
        certificate.expiredAt ?? null,
        certificate.remarks ?? null,
        certificate.certificateDocumentId ?? null,
        certificate.certificateDocumentName ?? null,
        certificate.createdAt,
        certificate.updatedAt,
        certificate.createdBy ?? null,
        certificate.updatedBy ?? null,
        stringifyMetadata(certificate.metadata),
      )
      .run();

    return certificate;
  }

  async update(
    certificate: DirectTaxCertificate,
  ): Promise<DirectTaxCertificate> {
    await this.db
      .prepare(
        `
        UPDATE finance_direct_tax_certificates
        SET
          certificate_number = ?,
          certificate_type = ?,
          authority_name = ?,
          authority_reference = ?,
          authority_order_number = ?,
          party_id = ?,
          party_code = ?,
          party_name = ?,
          pan = ?,
          tan = ?,
          residency = ?,
          withholding_code = ?,
          payment_nature_code = ?,
          section_reference = ?,
          tax_mechanism = ?,
          issue_date = ?,
          effective_from = ?,
          effective_to = ?,
          approved_rate_percent = ?,
          approved_amount_limit = ?,
          remaining_amount = ?,
          currency_code = ?,
          status = ?,
          cancelled_at = ?,
          expired_at = ?,
          remarks = ?,
          certificate_document_id = ?,
          certificate_document_name = ?,
          updated_at = ?,
          updated_by = ?,
          metadata_json = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        certificate.certificateNumber,
        certificate.certificateType,
        certificate.authorityName ?? null,
        certificate.authorityReference ?? null,
        certificate.authorityOrderNumber ?? null,
        certificate.partyId ?? null,
        certificate.partyCode ?? null,
        certificate.partyName,
        certificate.pan ?? null,
        certificate.tan ?? null,
        certificate.residency ?? null,
        certificate.withholdingCode,
        certificate.paymentNatureCode,
        certificate.sectionReference ?? null,
        certificate.taxMechanism,
        certificate.issueDate ?? null,
        certificate.effectiveFrom,
        certificate.effectiveTo,
        certificate.approvedRatePercent ?? null,
        certificate.approvedAmountLimit ?? null,
        certificate.approvedAmountLimit ?? null,
        certificate.currencyCode,
        certificate.status,
        certificate.cancelledAt ?? null,
        certificate.expiredAt ?? null,
        certificate.remarks ?? null,
        certificate.certificateDocumentId ?? null,
        certificate.certificateDocumentName ?? null,
        certificate.updatedAt,
        certificate.updatedBy ?? null,
        stringifyMetadata(certificate.metadata),
        certificate.tenantId,
        certificate.id,
      )
      .run();

    return certificate;
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<DirectTaxCertificate | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_certificates
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(
        tenantId,
        id,
      )
      .first<Record<string, unknown>>();

    return row
      ? mapRowToCertificate(row)
      : null;
  }

  async findByCertificateNumber(
    tenantId: string,
    certificateNumber: string,
  ): Promise<DirectTaxCertificate | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_certificates
        WHERE tenant_id = ?
          AND certificate_number = ?
        LIMIT 1
        `,
      )
      .bind(
        tenantId,
        certificateNumber,
      )
      .first<Record<string, unknown>>();

    return row
      ? mapRowToCertificate(row)
      : null;
  }

  async search(
    filters: CertificateSearchFilters,
  ): Promise<DirectTaxCertificate[]> {
    const conditions: string[] = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
    ];

    const values: unknown[] = [
      filters.tenantId,
      filters.financeTenantId,
    ];

    if (filters.organizationId) {
      conditions.push("organization_id = ?");
      values.push(filters.organizationId);
    }

    if (filters.financialYearId) {
      conditions.push("financial_year_id = ?");
      values.push(filters.financialYearId);
    }

    if (filters.partyId) {
      conditions.push("party_id = ?");
      values.push(filters.partyId);
    }

    if (filters.pan) {
      conditions.push("pan = ?");
      values.push(filters.pan);
    }

    if (filters.withholdingCode) {
      conditions.push("withholding_code = ?");
      values.push(filters.withholdingCode);
    }

    if (filters.paymentNatureCode) {
      conditions.push("payment_nature_code = ?");
      values.push(filters.paymentNatureCode);
    }

    if (filters.certificateNumber) {
      conditions.push("certificate_number = ?");
      values.push(filters.certificateNumber);
    }

    if (filters.status) {
      conditions.push("status = ?");
      values.push(filters.status);
    }

    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_certificates
        WHERE ${conditions.join(" AND ")}
        ORDER BY effective_from DESC, certificate_number ASC
        `,
      )
      .bind(...values)
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(
      mapRowToCertificate,
    );
  }
}