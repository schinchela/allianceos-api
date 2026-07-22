import type {
  CreateGoodsReceiptInput,
  GoodsReceipt,
  GoodsReceiptLine,
  GoodsReceiptStatus,
  PurchaseOrder,
} from "../entities";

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

export class GoodsReceiptRepository {
  constructor(private readonly db: D1Database) {}

  async create(
    input: CreateGoodsReceiptInput,
    purchaseOrder: PurchaseOrder
  ): Promise<GoodsReceipt> {
    const now = new Date().toISOString();
    const grnId = newId("fgrn");

    await this.db
      .prepare(
        `
        INSERT INTO finance_goods_receipts (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          grn_number,
          grn_date,
          purchase_order_id,
          vendor_id,
          status,
          created_at,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        grnId,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
        null,
        input.grnDate,
        input.purchaseOrderId,
        purchaseOrder.vendorId,
        "DRAFT",
        now,
        input.createdBy ?? null
      )
      .run();

    for (const line of input.lines) {
      await this.db
        .prepare(
          `
          INSERT INTO finance_goods_receipt_lines (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            grn_id,
            purchase_order_line_id,
            quantity_received,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          newId("fgrnl"),
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          grnId,
          line.purchaseOrderLineId,
          line.quantityReceived,
          now
        )
        .run();
    }

    const created = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      grnId,
    });

    if (!created) {
      throw new Error("GRN was created but could not be loaded.");
    }

    return created;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    grnId: string;
  }): Promise<GoodsReceipt | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          grn_number AS grnNumber,
          grn_date AS grnDate,
          purchase_order_id AS purchaseOrderId,
          vendor_id AS vendorId,
          status,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_goods_receipts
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
        params.grnId
      )
      .first<GoodsReceipt>();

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
    grnId: string;
  }): Promise<GoodsReceiptLine[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          grn_id AS grnId,
          purchase_order_line_id AS purchaseOrderLineId,
          quantity_received AS quantityReceived,
          created_at AS createdAt
        FROM finance_goods_receipt_lines
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND grn_id = ?
        ORDER BY created_at ASC
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.grnId
      )
      .all<GoodsReceiptLine>();

    return result.results;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<GoodsReceipt[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          grn_number AS grnNumber,
          grn_date AS grnDate,
          purchase_order_id AS purchaseOrderId,
          vendor_id AS vendorId,
          status,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_goods_receipts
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
      .all<GoodsReceipt>();

    return result.results;
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    grnId: string;
    status: GoodsReceiptStatus;
  }): Promise<GoodsReceipt> {
    await this.db
      .prepare(
        `
        UPDATE finance_goods_receipts
        SET status = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `
      )
      .bind(
        params.status,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.grnId
      )
      .run();

    const updated = await this.findById(params);

    if (!updated) {
      throw new Error("GRN not found after status update.");
    }

    return updated;
  }
}