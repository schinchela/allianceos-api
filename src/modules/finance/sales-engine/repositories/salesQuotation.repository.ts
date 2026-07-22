import type {
  CreateSalesQuotationInput,
  SalesEvent,
  SalesQuotation,
  SalesQuotationLine,
  SalesQuotationStatus,
} from "../entities";
import { SalesQuotationRules } from "../business-rules";



type D1Database = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = unknown>(): Promise<T | null>;
      all<T = unknown>(): Promise<{ results: T[] }>;
      run(): Promise<unknown>;
    };
  };
};

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export class SalesQuotationRepository {
  constructor(private readonly db: D1Database) {}

  async create(input: CreateSalesQuotationInput): Promise<SalesQuotation> {
    const now = new Date().toISOString();
    const quotationId = newId("fsq");

    const totalAmount = SalesQuotationRules.calculateTotal(input);

    await this.db
      .prepare(
        `
        INSERT INTO finance_sales_quotations (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          quotation_number,
          quotation_date,
          customer_id,
          status,
          valid_until,
          total_amount,
          reference_number,
          narration,
          created_at,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        quotationId,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
        null,
        input.quotationDate,
        input.customerId,
        "DRAFT",
        input.validUntil ?? null,
        totalAmount,
        input.referenceNumber ?? null,
        input.narration ?? null,
        now,
        input.createdBy ?? null
      )
      .run();

    for (let i = 0; i < input.lines.length; i++) {
      const line = input.lines[i];
      const lineId = newId("fsql");
      const lineAmount = SalesQuotationRules.calculateLineAmount(
        line.quantity,
        line.rate
      );

      await this.db
        .prepare(
          `
          INSERT INTO finance_sales_quotation_lines (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            quotation_id,
            line_number,
            item_type,
            description,
            quantity,
            rate,
            amount,
            created_at,
            created_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          lineId,
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          quotationId,
          i + 1,
          line.itemType,
          line.description,
          line.quantity,
          line.rate,
          lineAmount,
          now,
          input.createdBy ?? null
        )
        .run();
    }

    await this.recordEvent({
      id: newId("fse"),
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      documentType: "QUOTATION",
      documentId: quotationId,
      eventType: "SALES_QUOTATION_CREATED",
      eventPayload: JSON.stringify({
        totalAmount,
        lineCount: input.lines.length,
      }),
      createdAt: now,
      createdBy: input.createdBy ?? null,
    });

    const created = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      quotationId,
    });

    if (!created) {
      throw new Error("Sales quotation was created but could not be loaded.");
    }

    return created;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    quotationId: string;
  }): Promise<SalesQuotation | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          quotation_number AS quotationNumber,
          quotation_date AS quotationDate,
          customer_id AS customerId,
          status,
          valid_until AS validUntil,
          total_amount AS totalAmount,
          reference_number AS referenceNumber,
          narration,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_sales_quotations
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.quotationId
      )
      .first<SalesQuotation>();

    if (!row) return null;

    const lines = await this.findLines(params);

    return {
      ...row,
      lines,
    };
  }

  async findLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    quotationId: string;
  }): Promise<SalesQuotationLine[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          quotation_id AS quotationId,
          line_number AS lineNumber,
          item_type AS itemType,
          description,
          quantity,
          rate,
          amount,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_sales_quotation_lines
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND quotation_id = ?
        ORDER BY line_number ASC
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.quotationId
      )
      .all<SalesQuotationLine>();

    return result.results;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesQuotation[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          quotation_number AS quotationNumber,
          quotation_date AS quotationDate,
          customer_id AS customerId,
          status,
          valid_until AS validUntil,
          total_amount AS totalAmount,
          reference_number AS referenceNumber,
          narration,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_sales_quotations
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY created_at DESC
        LIMIT ?
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.limit ?? 50
      )
      .all<SalesQuotation>();

    return result.results;
  }

  async recordEvent(event: SalesEvent): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO finance_sales_events (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          document_type,
          document_id,
          event_type,
          event_payload,
          created_at,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        event.id,
        event.tenantId,
        event.financeTenantId,
        event.organizationId,
        event.documentType,
        event.documentId,
        event.eventType,
        event.eventPayload ?? null,
        event.createdAt,
        event.createdBy ?? null
      )
      .run();
  }
  async updateStatus(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  quotationId: string;
  status: SalesQuotationStatus;
  updatedBy?: string | null;
}): Promise<SalesQuotation> {
  const now = new Date().toISOString();

  await this.db
    .prepare(
      `
      UPDATE finance_sales_quotations
      SET status = ?,
          updated_at = ?,
          updated_by = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `
    )
    .bind(
      params.status,
      now,
      params.updatedBy ?? null,
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.quotationId
    )
    .run();

  const quotation = await this.findById(params);

  if (!quotation) {
    throw new Error("Sales quotation not found after status update.");
  }

  return quotation;
}
}