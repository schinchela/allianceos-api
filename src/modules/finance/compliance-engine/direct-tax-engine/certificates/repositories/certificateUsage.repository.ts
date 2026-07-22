import type {
 DirectTaxCertificateUsage,
 ConsumeCertificateUsageInput,
 ReleaseCertificateUsageInput,
 ReserveCertificateUsageInput,
} from "../entities";

function uuid(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

function now(): string {
  return new Date().toISOString();
}

function mapRow(
  row: Record<string, unknown>,
): DirectTaxCertificateUsage {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),
    certificateId: String(row.certificate_id),
    reservationReference: String(row.reservation_reference),
    sourceDocumentType: String(row.source_document_type),
    sourceDocumentId: String(row.source_document_id),
    sourceLineId: row.source_line_id as string | null,
    postingRequestId: row.posting_request_id as string | null,
    usageType: row.usage_type as DirectTaxCertificateUsage["usageType"],
    reservedAmount: Number(row.reserved_amount ?? 0),
    consumedAmount: Number(row.consumed_amount ?? 0),
    status: row.status as DirectTaxCertificateUsage["status"],
    metadata: row.metadata_json
      ? JSON.parse(String(row.metadata_json))
      : {},
    createdAt: String(row.created_at),
    createdBy: row.created_by as string | null,
    updatedAt: String(row.updated_at),
    updatedBy: row.updated_by as string | null,
  };
}

export class CertificateUsageRepository {
  constructor(
    private readonly db: D1Database,
  ) {}

  async reserve(
    input: ReserveCertificateUsageInput,
    userId?: string | null,
  ): Promise<DirectTaxCertificateUsage> {
    const existing =
      await this.findActiveReservationForSource({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        certificateId: input.certificateId,
        sourceDocumentType: input.sourceDocumentType,
        sourceDocumentId: input.sourceDocumentId,
        sourceLineId: input.sourceLineId ?? null,
      });

    if (existing) {
      return existing;
    }

    const timestamp = now();
    const reservationReference =
      uuid("dtx_reservation");

    const usage: DirectTaxCertificateUsage = {
      id: uuid("dtx_cert_usage"),
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      certificateId: input.certificateId,
      reservationReference,
      sourceDocumentType: input.sourceDocumentType,
      sourceDocumentId: input.sourceDocumentId,
      sourceLineId: input.sourceLineId ?? null,
      postingRequestId: null,
      usageType: "RESERVED",
      reservedAmount: input.reservedAmount,
      consumedAmount: 0,
      status: "ACTIVE",
      metadata: input.metadata,
      createdAt: timestamp,
      updatedAt: timestamp,
      createdBy: userId ?? null,
      updatedBy: userId ?? null,
    };

    await this.db
      .prepare(
        `
        INSERT INTO finance_direct_tax_certificate_usage (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          certificate_id,
          reservation_reference,
          source_document_type,
          source_document_id,
          source_line_id,
          posting_request_id,
          usage_type,
          reserved_amount,
          consumed_amount,
          status,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        usage.id,
        usage.tenantId,
        usage.financeTenantId,
        usage.organizationId,
        usage.certificateId,
        usage.reservationReference,
        usage.sourceDocumentType,
        usage.sourceDocumentId,
        usage.sourceLineId,
        usage.postingRequestId,
        usage.usageType,
        usage.reservedAmount,
        usage.consumedAmount,
        usage.status,
        JSON.stringify(usage.metadata ?? {}),
        usage.createdAt,
        usage.createdBy,
        usage.updatedAt,
        usage.updatedBy,
      )
      .run();

    return usage;
  }

  async consume(
    input: ConsumeCertificateUsageInput,
    userId?: string | null,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_direct_tax_certificate_usage
        SET usage_type = 'CONSUMED',
            posting_request_id = ?,
            consumed_amount = ?,
            status = 'CLOSED',
            metadata_json = ?,
            updated_at = ?,
            updated_by = ?
        WHERE reservation_reference = ?
          AND usage_type = 'RESERVED'
          AND status = 'ACTIVE'
        `,
      )
      .bind(
        input.postingRequestId,
        input.consumedAmount,
        JSON.stringify(input.metadata ?? {}),
        now(),
        userId ?? null,
        input.reservationReference,
      )
      .run();
  }

  async release(
    input: ReleaseCertificateUsageInput,
    userId?: string | null,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_direct_tax_certificate_usage
        SET usage_type = 'RELEASED',
            status = 'CLOSED',
            metadata_json = ?,
            updated_at = ?,
            updated_by = ?
        WHERE reservation_reference = ?
          AND usage_type = 'RESERVED'
          AND status = 'ACTIVE'
        `,
      )
      .bind(
        JSON.stringify(input.metadata ?? {}),
        now(),
        userId ?? null,
        input.reservationReference,
      )
      .run();
  }

  async findReservation(
    reservationReference: string,
  ): Promise<DirectTaxCertificateUsage | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_certificate_usage
        WHERE reservation_reference = ?
        LIMIT 1
        `,
      )
      .bind(reservationReference)
      .first<Record<string, unknown>>();

    return row ? mapRow(row) : null;
  }

  async findActiveReservationForSource(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    certificateId: string;
    sourceDocumentType: string;
    sourceDocumentId: string;
    sourceLineId?: string | null;
  }): Promise<DirectTaxCertificateUsage | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_direct_tax_certificate_usage
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND certificate_id = ?
          AND source_document_type = ?
          AND source_document_id = ?
          AND COALESCE(source_line_id, '') = COALESCE(?, '')
          AND usage_type = 'RESERVED'
          AND status = 'ACTIVE'
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.certificateId,
        params.sourceDocumentType,
        params.sourceDocumentId,
        params.sourceLineId ?? null,
      )
      .first<Record<string, unknown>>();

    return row ? mapRow(row) : null;
  }
}