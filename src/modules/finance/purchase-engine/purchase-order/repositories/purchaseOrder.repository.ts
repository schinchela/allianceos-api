import type {
  CreatePurchaseOrderInput,
  PurchaseOrder,
  PurchaseOrderLine,
  PurchaseOrderStatus,
} from "../entities";
import { PurchaseOrderRules } from "../business-rules";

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

export class PurchaseOrderRepository {
  constructor(private readonly db: D1Database) {}

  async create(input: CreatePurchaseOrderInput): Promise<PurchaseOrder> {
    const now = new Date().toISOString();
    const purchaseOrderId = newId("fpo");
    const totalAmount = PurchaseOrderRules.calculateTotal(input);

    await this.db.prepare(`
      INSERT INTO finance_purchase_orders (
        id, tenant_id, finance_tenant_id, organization_id,
        financial_year_id, purchase_order_number, purchase_order_date,
        vendor_id, status, total_amount, created_at, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      purchaseOrderId,
      input.tenantId,
      input.financeTenantId,
      input.organizationId,
      input.financialYearId,
      null,
      input.purchaseOrderDate,
      input.vendorId,
      "DRAFT",
      totalAmount,
      now,
      input.createdBy ?? null
    ).run();

    for (let i = 0; i < input.lines.length; i++) {
      const line = input.lines[i];
      const amount = PurchaseOrderRules.calculateLineAmount(line.quantity, line.rate);

      await this.db.prepare(`
        INSERT INTO finance_purchase_order_lines (
          id, tenant_id, finance_tenant_id, organization_id,
          purchase_order_id, line_number, item_type, description,
          quantity, received_qty, remaining_qty, rate, amount,
          created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        newId("fpol"),
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        purchaseOrderId,
        i + 1,
        line.itemType,
        line.description,
        line.quantity,
        0,
        line.quantity,
        line.rate,
        amount,
        now,
        input.createdBy ?? null
      ).run();
    }

    const created = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseOrderId,
    });

    if (!created) {
      throw new Error("Purchase order was created but could not be loaded.");
    }

    return created;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseOrderId: string;
  }): Promise<PurchaseOrder | null> {
    const row = await this.db.prepare(`
      SELECT
        id,
        tenant_id AS tenantId,
        finance_tenant_id AS financeTenantId,
        organization_id AS organizationId,
        financial_year_id AS financialYearId,
        purchase_order_number AS purchaseOrderNumber,
        purchase_order_date AS purchaseOrderDate,
        vendor_id AS vendorId,
        source_purchase_request_id AS sourcePurchaseRequestId,
        status,
        total_amount AS totalAmount,
        created_at AS createdAt,
        created_by AS createdBy
      FROM finance_purchase_orders
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
    `).bind(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.purchaseOrderId
    ).first<PurchaseOrder>();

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
    purchaseOrderId: string;
  }): Promise<PurchaseOrderLine[]> {
    const result = await this.db.prepare(`
      SELECT
        id,
        tenant_id AS tenantId,
        finance_tenant_id AS financeTenantId,
        organization_id AS organizationId,
        purchase_order_id AS purchaseOrderId,
        source_purchase_request_line_id AS sourcePurchaseRequestLineId,
        line_number AS lineNumber,
        item_type AS itemType,
        description,
        quantity,
        received_qty AS receivedQty,
        remaining_qty AS remainingQty,
        rate,
        amount,
        created_at AS createdAt,
        created_by AS createdBy
      FROM finance_purchase_order_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND purchase_order_id = ?
      ORDER BY line_number ASC
    `).bind(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.purchaseOrderId
    ).all<PurchaseOrderLine>();

    return result.results;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<PurchaseOrder[]> {
    const result = await this.db.prepare(`
      SELECT
        id,
        tenant_id AS tenantId,
        finance_tenant_id AS financeTenantId,
        organization_id AS organizationId,
        financial_year_id AS financialYearId,
        purchase_order_number AS purchaseOrderNumber,
        purchase_order_date AS purchaseOrderDate,
        vendor_id AS vendorId,
        source_purchase_request_id AS sourcePurchaseRequestId,
        status,
        total_amount AS totalAmount,
        created_at AS createdAt,
        created_by AS createdBy
      FROM finance_purchase_orders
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
    ).all<PurchaseOrder>();

    return result.results;
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseOrderId: string;
    status: PurchaseOrderStatus;
  }): Promise<PurchaseOrder> {
    await this.db.prepare(`
      UPDATE finance_purchase_orders
      SET status = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
    `).bind(
      params.status,
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.purchaseOrderId
    ).run();

    const updated = await this.findById(params);

    if (!updated) {
      throw new Error("Purchase order not found after status update.");
    }

    return updated;
  }
  async applyReceipt(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseOrderId: string;
  receipts: Array<{
    purchaseOrderLineId: string;
    quantityReceived: number;
  }>;
}): Promise<PurchaseOrder> {
  for (const item of params.receipts) {
    await this.db
      .prepare(
        `
        UPDATE finance_purchase_order_lines
        SET received_qty = received_qty + ?,
            remaining_qty = remaining_qty - ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND purchase_order_id = ?
          AND id = ?
        `
      )
      .bind(
        item.quantityReceived,
        item.quantityReceived,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.purchaseOrderId,
        item.purchaseOrderLineId
      )
      .run();
  }

  const summary = await this.db
    .prepare(
      `
      SELECT
        COALESCE(SUM(quantity), 0) AS totalQuantity,
        COALESCE(SUM(received_qty), 0) AS receivedQuantity,
        COALESCE(SUM(remaining_qty), 0) AS remainingQuantity
      FROM finance_purchase_order_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND purchase_order_id = ?
      `
    )
    .bind(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.purchaseOrderId
    )
    .first<{
      totalQuantity: number;
      receivedQuantity: number;
      remainingQuantity: number;
    }>();

  const receivedQuantity = summary?.receivedQuantity ?? 0;
  const remainingQuantity = summary?.remainingQuantity ?? 0;

  const nextStatus =
    remainingQuantity <= 0 ? "RECEIVED" : "PARTIALLY_RECEIVED";

  await this.db
    .prepare(
      `
      UPDATE finance_purchase_orders
      SET status = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `
    )
    .bind(
      nextStatus,
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.purchaseOrderId
    )
    .run();

  const updated = await this.findById(params);

  if (!updated) {
    throw new Error("Purchase order not found after receipt update.");
  }

  return updated;
}
}