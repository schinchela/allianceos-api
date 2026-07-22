import type { SalesOrder, SalesOrderLine, SalesOrderStatus, SalesQuotation } from "../entities";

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

export class SalesOrderRepository {
  constructor(private readonly db: D1Database) {}

  async createFromQuotation(params: {
    quotation: SalesQuotation;
    createdBy?: string | null;
  }): Promise<{ salesOrderId: string }> {
    const now = new Date().toISOString();
    const salesOrderId = newId("fso");

    await this.db
      .prepare(
        `
        INSERT INTO finance_sales_orders (
          id, tenant_id, finance_tenant_id, organization_id,
          financial_year_id, order_number, order_date, customer_id,
          quotation_id, status, total_amount, created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        salesOrderId,
        params.quotation.tenantId,
        params.quotation.financeTenantId,
        params.quotation.organizationId,
        params.quotation.financialYearId,
        null,
        new Date().toISOString().slice(0, 10),
        params.quotation.customerId,
        params.quotation.id,
        "DRAFT",
        params.quotation.totalAmount,
        now,
        params.createdBy ?? null
      )
      .run();

    for (const line of params.quotation.lines ?? []) {
      await this.db
        .prepare(
          `
          INSERT INTO finance_sales_order_lines (
            id, tenant_id, finance_tenant_id, organization_id,
            sales_order_id, line_number, item_type, description,
            quantity, fulfilled_qty, remaining_qty, rate, amount,
            created_at, created_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          newId("fsol"),
          line.tenantId,
          line.financeTenantId,
          line.organizationId,
          salesOrderId,
          line.lineNumber,
          line.itemType,
          line.description,
          line.quantity,
          0,
          line.quantity,
          line.rate,
          line.amount,
          now,
          params.createdBy ?? null
        )
        .run();
    }

    return { salesOrderId };
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesOrderId: string;
  }): Promise<SalesOrder | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          order_number AS orderNumber,
          order_date AS orderDate,
          customer_id AS customerId,
          quotation_id AS quotationId,
          status,
          total_amount AS totalAmount,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_sales_orders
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
        params.salesOrderId
      )
      .first<SalesOrder>();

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
    salesOrderId: string;
  }): Promise<SalesOrderLine[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          sales_order_id AS salesOrderId,
          line_number AS lineNumber,
          item_type AS itemType,
          description,
          quantity,
          fulfilled_qty AS fulfilledQty,
          remaining_qty AS remainingQty,
          rate,
          amount,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_sales_order_lines
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND sales_order_id = ?
        ORDER BY line_number ASC
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesOrderId
      )
      .all<SalesOrderLine>();

    return result.results;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesOrder[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          order_number AS orderNumber,
          order_date AS orderDate,
          customer_id AS customerId,
          quotation_id AS quotationId,
          status,
          total_amount AS totalAmount,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_sales_orders
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY created_at DESC
        LIMIT ?
        `
      )
      .bind(params.tenantId, params.financeTenantId, params.organizationId, params.limit ?? 50)
      .all<SalesOrder>();

    return result.results;
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesOrderId: string;
    status: SalesOrderStatus;
  }): Promise<SalesOrder> {
    await this.db
      .prepare(
        `
        UPDATE finance_sales_orders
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
        params.salesOrderId
      )
      .run();

    const updated = await this.findById(params);

    if (!updated) {
      throw new Error("Sales order not found after status update.");
    }

    return updated;
  }
  async applyFulfilment(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  salesOrderId: string;
  fulfilments: Array<{
    salesOrderLineId: string;
    quantity: number;
  }>;
}): Promise<SalesOrder> {
  for (const item of params.fulfilments) {
    await this.db
      .prepare(
        `
        UPDATE finance_sales_order_lines
        SET fulfilled_qty = fulfilled_qty + ?,
            remaining_qty = remaining_qty - ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND sales_order_id = ?
          AND id = ?
        `
      )
      .bind(
        item.quantity,
        item.quantity,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesOrderId,
        item.salesOrderLineId
      )
      .run();
  }

  const summary = await this.db
    .prepare(
      `
      SELECT
        COALESCE(SUM(quantity), 0) AS totalQuantity,
        COALESCE(SUM(fulfilled_qty), 0) AS fulfilledQuantity,
        COALESCE(SUM(remaining_qty), 0) AS remainingQuantity
      FROM finance_sales_order_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND sales_order_id = ?
      `
    )
    .bind(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.salesOrderId
    )
    .first<{
      totalQuantity: number;
      fulfilledQuantity: number;
      remainingQuantity: number;
    }>();

  const totalQuantity = summary?.totalQuantity ?? 0;
  const fulfilledQuantity = summary?.fulfilledQuantity ?? 0;
  const remainingQuantity = summary?.remainingQuantity ?? 0;

  const completionPercentage =
    totalQuantity > 0 ? (fulfilledQuantity / totalQuantity) * 100 : 0;

  const nextStatus =
    remainingQuantity <= 0 ? "FULFILLED" : "PARTIALLY_FULFILLED";

  await this.db
    .prepare(
      `
      UPDATE finance_sales_orders
      SET fulfilled_quantity = ?,
          remaining_quantity = ?,
          completion_percentage = ?,
          last_fulfilment_date = ?,
          status = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `
    )
    .bind(
      fulfilledQuantity,
      remainingQuantity,
      completionPercentage,
      new Date().toISOString(),
      nextStatus,
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.salesOrderId
    )
    .run();

  const updated = await this.findById(params);

  if (!updated) {
    throw new Error("Sales order not found after fulfilment update.");
  }

  return updated;
}
}