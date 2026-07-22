import type {
  CreateSalesDeliveryInput,
  SalesDelivery,
  SalesDeliveryLine,
  SalesDeliveryStatus,
  SalesOrder,
} from "../entities";
import { SalesDeliveryRules } from "../business-rules";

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

export class SalesDeliveryRepository {
  constructor(private readonly db: D1Database) {}

  async create(input: CreateSalesDeliveryInput, salesOrder: SalesOrder): Promise<SalesDelivery> {
    const now = new Date().toISOString();
    const deliveryId = newId("fsd");
    const totalQuantity = SalesDeliveryRules.calculateTotalQuantity(input);

    await this.db
      .prepare(
        `
        INSERT INTO finance_sales_deliveries (
          id, tenant_id, finance_tenant_id, organization_id,
          financial_year_id, delivery_number, delivery_date,
          sales_order_id, customer_id, status, total_quantity,
          created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        deliveryId,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
        null,
        input.deliveryDate,
        input.salesOrderId,
        salesOrder.customerId,
        "DRAFT",
        totalQuantity,
        now,
        input.createdBy ?? null
      )
      .run();

    for (let i = 0; i < input.lines.length; i++) {
      const deliveryLine = input.lines[i];
      const orderLine = salesOrder.lines?.find(
        (line) => line.id === deliveryLine.salesOrderLineId
      );

      if (!orderLine) {
        throw new Error(`Sales order line ${deliveryLine.salesOrderLineId} not found.`);
      }

      await this.db
        .prepare(
          `
          INSERT INTO finance_sales_delivery_lines (
            id, tenant_id, finance_tenant_id, organization_id,
            delivery_id, sales_order_line_id, line_number, item_type,
            description, quantity, created_at, created_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          newId("fsdl"),
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          deliveryId,
          deliveryLine.salesOrderLineId,
          i + 1,
          orderLine.itemType,
          orderLine.description,
          deliveryLine.quantity,
          now,
          input.createdBy ?? null
        )
        .run();
    }

    await this.recordEvent({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      deliveryId,
      eventType: "SALES_DELIVERY_CREATED",
      eventPayload: JSON.stringify({
        salesOrderId: input.salesOrderId,
        totalQuantity,
      }),
      createdBy: input.createdBy ?? null,
    });

    const created = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      deliveryId,
    });

    if (!created) {
      throw new Error("Sales delivery was created but could not be loaded.");
    }

    return created;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    deliveryId: string;
  }): Promise<SalesDelivery | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          delivery_number AS deliveryNumber,
          delivery_date AS deliveryDate,
          sales_order_id AS salesOrderId,
          customer_id AS customerId,
          status,
          total_quantity AS totalQuantity,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_sales_deliveries
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `
      )
      .bind(params.tenantId, params.financeTenantId, params.organizationId, params.deliveryId)
      .first<SalesDelivery>();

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
    deliveryId: string;
  }): Promise<SalesDeliveryLine[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          delivery_id AS deliveryId,
          sales_order_line_id AS salesOrderLineId,
          line_number AS lineNumber,
          item_type AS itemType,
          description,
          quantity,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_sales_delivery_lines
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND delivery_id = ?
        ORDER BY line_number ASC
        `
      )
      .bind(params.tenantId, params.financeTenantId, params.organizationId, params.deliveryId)
      .all<SalesDeliveryLine>();

    return result.results;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesDelivery[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          delivery_number AS deliveryNumber,
          delivery_date AS deliveryDate,
          sales_order_id AS salesOrderId,
          customer_id AS customerId,
          status,
          total_quantity AS totalQuantity,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_sales_deliveries
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY created_at DESC
        LIMIT ?
        `
      )
      .bind(params.tenantId, params.financeTenantId, params.organizationId, params.limit ?? 50)
      .all<SalesDelivery>();

    return result.results;
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    deliveryId: string;
    status: SalesDeliveryStatus;
    updatedBy?: string | null;
  }): Promise<SalesDelivery> {
    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_sales_deliveries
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
        params.deliveryId
      )
      .run();

    const updated = await this.findById(params);

    if (!updated) {
      throw new Error("Sales delivery not found after status update.");
    }

    return updated;
  }

  async recordEvent(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    deliveryId: string;
    eventType: string;
    eventPayload?: string | null;
    createdBy?: string | null;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO finance_sales_delivery_events (
          id, tenant_id, finance_tenant_id, organization_id,
          delivery_id, event_type, event_payload, created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        newId("fsde"),
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.deliveryId,
        params.eventType,
        params.eventPayload ?? null,
        new Date().toISOString(),
        params.createdBy ?? null
      )
      .run();
  }
}