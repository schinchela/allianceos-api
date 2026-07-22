import {
  randomUUID,
} from "crypto";

import type {
  DocumentOutstanding,
  InitializeOutstandingInput,
  UpdateOutstandingBalancesInput,
} from "../entities";

function nowIso(): string {
  return new Date().toISOString();
}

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

function mapRow(
  row: Record<string, unknown>,
): DocumentOutstanding {
  return {
    id: String(row.id),

    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),
    financialYearId: row.financial_year_id as string | null,

    documentType: String(row.document_type),
    documentId: String(row.document_id),
    documentLineId: row.document_line_id as string | null,

    documentNumber: row.document_number as string | null,
    documentDate: row.document_date as string | null,
    dueDate: row.due_date as string | null,
    referenceNumber: row.reference_number as string | null,

    partyId: row.party_id as string | null,
    accountId: row.account_id as string | null,
    currencyCode: row.currency_code as string | null,

    originalAmount: Number(row.original_amount ?? 0),
    allocatedAmount: Number(row.allocated_amount ?? 0),
    outstandingAmount: Number(row.outstanding_amount ?? 0),

    outstandingStatus:
      row.outstanding_status as DocumentOutstanding["outstandingStatus"],

    lastAllocationId: row.last_allocation_id as string | null,
    lastAllocationAt: row.last_allocation_at as string | null,

    ageBucket: row.age_bucket as string | null,

    metadata: parseMetadata(row.metadata_json as string | null),

    createdAt: String(row.created_at),
    createdBy: row.created_by as string | null,

    updatedAt: String(row.updated_at),
    updatedBy: row.updated_by as string | null,
  };
}

export class DocumentOutstandingRepository {
  constructor(
    private readonly db: D1Database,
  ) {}

  async initialize(
    input: InitializeOutstandingInput,
    userId?: string | null,
  ): Promise<DocumentOutstanding> {
    const existing = await this.find({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      documentType: input.documentType,
      documentId: input.documentId,
      documentLineId: input.documentLineId ?? null,
    });

    if (existing) {
      return existing;
    }

    const timestamp = nowIso();

    const outstanding: DocumentOutstanding = {
      id: randomUUID(),

      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId ?? null,

      documentType: input.documentType,
      documentId: input.documentId,
      documentLineId: input.documentLineId ?? null,

      documentNumber: input.documentNumber ?? null,
      documentDate: input.documentDate ?? null,
      dueDate: input.dueDate ?? null,
      referenceNumber: input.referenceNumber ?? null,

      partyId: input.partyId ?? null,
      accountId: input.accountId ?? null,
      currencyCode: input.currencyCode ?? null,

      originalAmount: input.originalAmount,
      allocatedAmount: 0,
      outstandingAmount: input.originalAmount,

      outstandingStatus: "OPEN",

      lastAllocationId: null,
      lastAllocationAt: null,

      ageBucket: null,

      metadata: input.metadata,

      createdAt: timestamp,
      createdBy: userId ?? null,

      updatedAt: timestamp,
      updatedBy: userId ?? null,
    };

    await this.db
      .prepare(
        `
        INSERT INTO finance_document_outstanding (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          document_type,
          document_id,
          document_line_id,
          document_number,
          document_date,
          due_date,
          reference_number,
          party_id,
          account_id,
          currency_code,
          original_amount,
          allocated_amount,
          outstanding_amount,
          outstanding_status,
          last_allocation_id,
          last_allocation_at,
          age_bucket,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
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
        outstanding.id,
        outstanding.tenantId,
        outstanding.financeTenantId,
        outstanding.organizationId,
        outstanding.financialYearId,
        outstanding.documentType,
        outstanding.documentId,
        outstanding.documentLineId,
        outstanding.documentNumber,
        outstanding.documentDate,
        outstanding.dueDate,
        outstanding.referenceNumber,
        outstanding.partyId,
        outstanding.accountId,
        outstanding.currencyCode,
        outstanding.originalAmount,
        outstanding.allocatedAmount,
        outstanding.outstandingAmount,
        outstanding.outstandingStatus,
        outstanding.lastAllocationId,
        outstanding.lastAllocationAt,
        outstanding.ageBucket,
        JSON.stringify(outstanding.metadata ?? {}),
        outstanding.createdAt,
        outstanding.createdBy,
        outstanding.updatedAt,
        outstanding.updatedBy,
      )
      .run();

    return outstanding;
  }

  async find(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    documentType: string;
    documentId: string;
    documentLineId?: string | null;
  }): Promise<DocumentOutstanding | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_outstanding
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND document_type = ?
          AND document_id = ?
          AND COALESCE(document_line_id, '') = COALESCE(?, '')
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.documentType,
        params.documentId,
        params.documentLineId ?? null,
      )
      .first<Record<string, unknown>>();

    return row ? mapRow(row) : null;
  }

  async listOpen(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    partyId?: string | null;
    accountId?: string | null;
  }): Promise<DocumentOutstanding[]> {
    const conditions = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
      "outstanding_status IN ('OPEN', 'PARTIALLY_SETTLED', 'OVERPAID')",
    ];

    const bindings: unknown[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.partyId) {
      conditions.push("party_id = ?");
      bindings.push(params.partyId);
    }

    if (params.accountId) {
      conditions.push("account_id = ?");
      bindings.push(params.accountId);
    }

    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_outstanding
        WHERE ${conditions.join(" AND ")}
        ORDER BY COALESCE(due_date, document_date, updated_at) ASC
        `,
      )
      .bind(...bindings)
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(mapRow);
  }

  async listByParty(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    partyId: string;
  }): Promise<DocumentOutstanding[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_outstanding
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND party_id = ?
        ORDER BY COALESCE(due_date, document_date, updated_at) ASC
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.partyId,
      )
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(mapRow);
  }

  async listByAccount(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    accountId: string;
  }): Promise<DocumentOutstanding[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_outstanding
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND account_id = ?
        ORDER BY COALESCE(due_date, document_date, updated_at) ASC
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.accountId,
      )
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(mapRow);
  }

  async updateBalances(
    input: UpdateOutstandingBalancesInput,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_document_outstanding
        SET allocated_amount = ?,
            outstanding_amount = ?,
            outstanding_status = ?,
            last_allocation_id = ?,
            last_allocation_at = ?,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND document_type = ?
          AND document_id = ?
          AND COALESCE(document_line_id, '') = COALESCE(?, '')
        `,
      )
      .bind(
        input.allocatedAmount,
        input.outstandingAmount,
        input.outstandingStatus,
        input.lastAllocationId ?? null,
        input.lastAllocationAt ?? null,
        nowIso(),
        input.updatedBy ?? null,

        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.documentType,
        input.documentId,
        input.documentLineId ?? null,
      )
      .run();
  }

    async updateAgeBucket(
    input: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      documentType: string;
      documentId: string;
      documentLineId?: string | null;
      ageBucket: string;
      updatedBy?: string | null;
    },
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_document_outstanding
        SET age_bucket = ?,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND document_type = ?
          AND document_id = ?
          AND COALESCE(document_line_id, '') = COALESCE(?, '')
        `,
      )
      .bind(
        input.ageBucket,
        new Date().toISOString(),
        input.updatedBy ?? null,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.documentType,
        input.documentId,
        input.documentLineId ?? null,
      )
      .run();
  }
}