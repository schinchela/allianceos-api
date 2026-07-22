import type {
  CreateSalesInvoiceInput,
  UpdateSalesInvoiceInput,
  SalesInvoice,
  SalesInvoiceLine,
  SalesInvoiceStatus,
} from "../entities";
import { SalesInvoiceRules } from "../business-rules";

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

export class SalesInvoiceRepository {
  constructor(private readonly db: D1Database) {}

  async create(input: CreateSalesInvoiceInput): Promise<SalesInvoice> {
    const now = new Date().toISOString();
    const invoiceId = newId("fsi");
    const totals = SalesInvoiceRules.calculateTotals(input);

    await this.db.prepare(`
      INSERT INTO finance_sales_invoices (
        id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
        invoice_number, invoice_date, customer_id, billing_mode,
        purchase_order_id, reference_number, narration, status,
        total_tax_amount, total_amount, net_amount, tax_profile_snapshot,
        posting_request_id, posted_at, posted_by, cancelled_at, cancelled_by,
        cancellation_reason, created_at, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      invoiceId,
      input.tenantId,
      input.financeTenantId,
      input.organizationId,
      input.financialYearId,
      null,
      input.invoiceDate,
      input.customerId,
      input.billingMode,
      input.purchaseOrderId ?? null,
      input.referenceNumber ?? null,
      input.narration ?? null,
      "DRAFT",
      totals.totalTaxAmount,
      totals.totalAmount,
      totals.netAmount,
      input.taxProfileSnapshot ?? null,
      null,
      null,
      null,
      null,
      null,
      null,
      now,
      input.createdBy ?? null
    ).run();

    for (let i = 0; i < input.lines.length; i++) {
      const line = input.lines[i];
      const amount = SalesInvoiceRules.calculateLineAmount(line.quantity, line.rate);
      const taxRate = line.taxRate ?? 0;
      const taxAmount = SalesInvoiceRules.calculateTaxAmount(amount, taxRate);
      const grossAmount = SalesInvoiceRules.calculateGrossAmount(amount, taxAmount);

      await this.db.prepare(`
        INSERT INTO finance_sales_invoice_lines (
          id, tenant_id, finance_tenant_id, organization_id,
          sales_invoice_id, line_number, item_type, item_source_id,
          description, quantity, rate, amount, tax_profile_id,
          hsn_sac_code, tax_rate, tax_amount, gross_amount,
          purchase_order_line_id, revenue_account_id, tax_account_id,
          output_cgst_account_id, output_sgst_account_id, output_igst_account_id,
          output_utgst_account_id, output_cess_account_id, created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        newId("fsil"),
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        invoiceId,
        i + 1,
        line.itemType,
        line.itemSourceId ?? null,
        line.description,
        line.quantity,
        line.rate,
        amount,
        line.taxProfileId ?? null,
        line.hsnSacCode ?? null,
        taxRate,
        taxAmount,
        grossAmount,
        line.purchaseOrderLineId ?? null,
        line.revenueAccountId,
        line.taxAccountId ?? null,
        line.outputCgstAccountId ?? null,
        line.outputSgstAccountId ?? null,
        line.outputIgstAccountId ?? null,
        line.outputUtgstAccountId ?? null,
        line.outputCessAccountId ?? null,
        now,
        input.createdBy ?? null
      ).run();
    }

    const created = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      salesInvoiceId: invoiceId,
    });

    if (!created) {
      throw new Error("Sales invoice was created but could not be loaded.");
    }

    return created;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesInvoiceId: string;
  }): Promise<SalesInvoice | null> {
    const row = await this.db.prepare(`
      SELECT
        id,
        tenant_id AS tenantId,
        finance_tenant_id AS financeTenantId,
        organization_id AS organizationId,
        financial_year_id AS financialYearId,
        invoice_number AS invoiceNumber,
        invoice_date AS invoiceDate,
        customer_id AS customerId,
        billing_mode AS billingMode,
        purchase_order_id AS purchaseOrderId,
        reference_number AS referenceNumber,
        narration,
        status,
        total_tax_amount AS totalTaxAmount,
        total_amount AS totalAmount,
        net_amount AS netAmount,
        tax_profile_snapshot AS taxProfileSnapshot,
        posting_request_id AS postingRequestId,
        posted_at AS postedAt,
        posted_by AS postedBy,
        cancelled_at AS cancelledAt,
        cancelled_by AS cancelledBy,
        cancellation_reason AS cancellationReason,
        reversed_at AS reversedAt,
        reversed_by AS reversedBy,
        reversal_reason AS reversalReason,
        version,
        created_at AS createdAt,
        created_by AS createdBy,
        updated_at AS updatedAt,
        updated_by AS updatedBy
      FROM finance_sales_invoices
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
    `).bind(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.salesInvoiceId
    ).first<SalesInvoice>();

    if (!row) return null;

    return {
      ...row,
      lines: await this.findLines(params),
    };
  }

  async findLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesInvoiceId: string;
  }): Promise<SalesInvoiceLine[]> {
    const result = await this.db.prepare(`
      SELECT
        id,
        tenant_id AS tenantId,
        finance_tenant_id AS financeTenantId,
        organization_id AS organizationId,
        sales_invoice_id AS salesInvoiceId,
        line_number AS lineNumber,
        item_type AS itemType,
        item_source_id AS itemSourceId,
        description,
        quantity,
        rate,
        amount,
        tax_profile_id AS taxProfileId,
        hsn_sac_code AS hsnSacCode,
        tax_rate AS taxRate,
        tax_amount AS taxAmount,
        gross_amount AS grossAmount,
        purchase_order_line_id AS purchaseOrderLineId,
        revenue_account_id AS revenueAccountId,
        tax_account_id AS taxAccountId,
        output_cgst_account_id AS outputCgstAccountId,
        output_sgst_account_id AS outputSgstAccountId,
        output_igst_account_id AS outputIgstAccountId,
        output_utgst_account_id AS outputUtgstAccountId,
        output_cess_account_id AS outputCessAccountId,
        created_at AS createdAt,
        created_by AS createdBy
      FROM finance_sales_invoice_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND sales_invoice_id = ?
      ORDER BY line_number ASC
    `).bind(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.salesInvoiceId
    ).all<SalesInvoiceLine>();

    return result.results;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesInvoice[]> {
    const result = await this.db.prepare(`
      SELECT
        id,
        tenant_id AS tenantId,
        finance_tenant_id AS financeTenantId,
        organization_id AS organizationId,
        financial_year_id AS financialYearId,
        invoice_number AS invoiceNumber,
        invoice_date AS invoiceDate,
        customer_id AS customerId,
        billing_mode AS billingMode,
        purchase_order_id AS purchaseOrderId,
        reference_number AS referenceNumber,
        narration,
        status,
        total_tax_amount AS totalTaxAmount,
        total_amount AS totalAmount,
        net_amount AS netAmount,
        created_at AS createdAt,
        created_by AS createdBy
      FROM finance_sales_invoices
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `).bind(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.limit ?? 50
    ).all<SalesInvoice>();

    return result.results;
  }
  async updateStatus(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  salesInvoiceId: string;
  status: SalesInvoiceStatus;
  updatedBy?: string | null;
  cancellationReason?: string | null;
}): Promise<SalesInvoice> {
  const now = new Date().toISOString();

  if (params.status === "POSTED") {
    await this.db
      .prepare(
        `
        UPDATE finance_sales_invoices
        SET status = ?,
            posted_at = ?,
            posted_by = ?,
            updated_at = ?,
            updated_by = ?,
            version = version + 1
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
        now,
        params.updatedBy ?? null,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesInvoiceId
      )
      .run();
  }

  if (params.status === "REVERSED") {
    await this.db
      .prepare(
        `
        UPDATE finance_sales_invoices
        SET status = ?,
            reversed_at = ?,
            reversed_by = ?,
            reversal_reason = ?,
            updated_at = ?,
            updated_by = ?,
            version = version + 1
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
          AND status = 'POSTED'
        `
      )
      .bind(
        params.status,
        now,
        params.updatedBy ?? null,
        params.cancellationReason ?? null,
        now,
        params.updatedBy ?? null,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesInvoiceId
      )
      .run();
  }

  if (params.status === "CANCELLED") {
    await this.db
      .prepare(
        `
        UPDATE finance_sales_invoices
        SET status = ?,
            cancelled_at = ?,
            cancelled_by = ?,
            cancellation_reason = ?,
            updated_at = ?,
            updated_by = ?,
            version = version + 1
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
        params.cancellationReason ?? null,
        now,
        params.updatedBy ?? null,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesInvoiceId
      )
      .run();
  }

  const updated = await this.findById(params);

  if (!updated) {
    throw new Error("Sales invoice not found after status update.");
  }

  return updated;
}

async updateDraft(input: UpdateSalesInvoiceInput): Promise<SalesInvoice> {
  const existing = await this.findById({
    tenantId: input.tenantId,
    financeTenantId: input.financeTenantId,
    organizationId: input.organizationId,
    salesInvoiceId: input.salesInvoiceId,
  });

  if (!existing) throw new Error("Sales invoice not found.");
  if (existing.status !== "DRAFT") {
    throw new Error("Only draft sales invoices can be edited.");
  }
  if (
    typeof input.expectedVersion === "number" &&
    input.expectedVersion !== (existing.version ?? 1)
  ) {
    throw new Error("Sales invoice was changed by another user. Reload and retry.");
  }

  const now = new Date().toISOString();
  const totals = SalesInvoiceRules.calculateTotals(input);
  const result = await this.db.prepare(`
    UPDATE finance_sales_invoices
    SET invoice_date = ?, customer_id = ?, billing_mode = ?,
        purchase_order_id = ?, reference_number = ?, narration = ?,
        total_tax_amount = ?, total_amount = ?, net_amount = ?,
        tax_profile_snapshot = ?, updated_at = ?, updated_by = ?,
        version = version + 1
    WHERE tenant_id = ? AND finance_tenant_id = ? AND organization_id = ?
      AND id = ? AND status = 'DRAFT' AND version = ?
  `).bind(
    input.invoiceDate, input.customerId, input.billingMode,
    input.purchaseOrderId ?? null, input.referenceNumber ?? null,
    input.narration ?? null, totals.totalTaxAmount, totals.totalAmount,
    totals.netAmount, input.taxProfileSnapshot ?? null, now,
    input.updatedBy ?? null, input.tenantId, input.financeTenantId,
    input.organizationId, input.salesInvoiceId, existing.version ?? 1,
  ).run() as { meta?: { changes?: number } };

  if (Number(result.meta?.changes ?? 0) !== 1) {
    throw new Error("Sales invoice draft update conflicted with another change.");
  }

  await this.db.prepare(`
    DELETE FROM finance_sales_invoice_lines
    WHERE tenant_id = ? AND finance_tenant_id = ? AND organization_id = ?
      AND sales_invoice_id = ?
  `).bind(input.tenantId, input.financeTenantId, input.organizationId, input.salesInvoiceId).run();

  for (let i = 0; i < input.lines.length; i += 1) {
    const line = input.lines[i]!;
    const amount = SalesInvoiceRules.calculateLineAmount(line.quantity, line.rate);
    const taxRate = line.taxRate ?? 0;
    const taxAmount = SalesInvoiceRules.calculateTaxAmount(amount, taxRate);
    const grossAmount = SalesInvoiceRules.calculateGrossAmount(amount, taxAmount);
    await this.db.prepare(`
      INSERT INTO finance_sales_invoice_lines (
        id, tenant_id, finance_tenant_id, organization_id, sales_invoice_id,
        line_number, item_type, item_source_id, description, quantity, rate,
        amount, tax_profile_id, hsn_sac_code, tax_rate, tax_amount, gross_amount,
        purchase_order_line_id, revenue_account_id, tax_account_id,
        output_cgst_account_id, output_sgst_account_id, output_igst_account_id,
        output_utgst_account_id, output_cess_account_id, created_at, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      newId("fsil"), input.tenantId, input.financeTenantId, input.organizationId,
      input.salesInvoiceId, i + 1, line.itemType, line.itemSourceId ?? null,
      line.description, line.quantity, line.rate, amount, line.taxProfileId ?? null,
      line.hsnSacCode ?? null, taxRate, taxAmount, grossAmount,
      line.purchaseOrderLineId ?? null, line.revenueAccountId,
      line.taxAccountId ?? null, line.outputCgstAccountId ?? null,
      line.outputSgstAccountId ?? null, line.outputIgstAccountId ?? null,
      line.outputUtgstAccountId ?? null, line.outputCessAccountId ?? null,
      now, input.updatedBy ?? null,
    ).run();
  }

  const updated = await this.findById({
    tenantId: input.tenantId,
    financeTenantId: input.financeTenantId,
    organizationId: input.organizationId,
    salesInvoiceId: input.salesInvoiceId,
  });
  if (!updated) throw new Error("Sales invoice could not be reloaded after update.");
  return updated;
}

async assignInvoiceNumber(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  salesInvoiceId: string;
  invoiceNumber: string;
  updatedBy?: string | null;
}): Promise<void> {
  const result =
    await this.db
      .prepare(
        `
        UPDATE finance_sales_invoices
        SET invoice_number = ?,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
          AND invoice_number IS NULL
        `,
      )
      .bind(
        params.invoiceNumber,
        new Date().toISOString(),
        params.updatedBy ?? null,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesInvoiceId,
      )
      .run() as {
        meta?: {
          changes?: number;
        };
      };

  if (
    Number(
      result.meta
        ?.changes ??
      0,
    ) !== 1
  ) {
    const current =
      await this.findById({
        tenantId:
          params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        salesInvoiceId:
          params.salesInvoiceId,
      });

    if (
      !current
        ?.invoiceNumber
    ) {
      throw new Error(
        "Sales invoice number could not be assigned.",
      );
    }
  }
}

async updatePostingRequest(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  salesInvoiceId: string;
  postingRequestId: string;
}): Promise<void> {
  await this.db
    .prepare(
      `
      UPDATE finance_sales_invoices
      SET
        posting_request_id = ?,
        updated_at = ?,
        updated_by = ?
      WHERE
        id = ?
        AND tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
      `
    )
    .bind(
      params.postingRequestId,
      new Date().toISOString(),
      "system",
      params.salesInvoiceId,
      params.tenantId,
      params.financeTenantId,
      params.organizationId
    )
    .run();
}
}