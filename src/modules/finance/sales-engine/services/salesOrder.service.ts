import type { SalesOrder, SalesOrderTransition } from "../entities";
import { SalesOrderRules } from "../business-rules";
import { SalesOrderRepository, SalesQuotationRepository } from "../repositories";

type D1Database = ConstructorParameters<typeof SalesOrderRepository>[0];

export class SalesOrderService {
  private readonly orderRepository: SalesOrderRepository;
  private readonly quotationRepository: SalesQuotationRepository;

  constructor(db: D1Database) {
    this.orderRepository = new SalesOrderRepository(db);
    this.quotationRepository = new SalesQuotationRepository(db);
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesOrder[]> {
    return this.orderRepository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesOrderId: string;
  }): Promise<SalesOrder | null> {
    return this.orderRepository.findById(params);
  }

  async transition(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesOrderId: string;
    action: SalesOrderTransition;
    updatedBy?: string | null;
  }): Promise<SalesOrder> {
    const existing = await this.orderRepository.findById(params);

    if (!existing) {
      throw new Error("Sales order not found.");
    }

    const transitionError = SalesOrderRules.validateTransition(
      existing.status,
      params.action
    );

    if (transitionError) {
      throw new Error(transitionError);
    }

    const nextStatus = SalesOrderRules.transitionStatus(params.action);

    const updated = await this.orderRepository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      salesOrderId: params.salesOrderId,
      status: nextStatus,
    });

    await this.quotationRepository.recordEvent({
      id: `fse_${crypto.randomUUID().replace(/-/g, "")}`,
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      documentType: "SALES_ORDER",
      documentId: params.salesOrderId,
      eventType: `SALES_ORDER_${nextStatus}`,
      eventPayload: JSON.stringify({
        previousStatus: existing.status,
        nextStatus,
        action: params.action,
      }),
      createdAt: new Date().toISOString(),
      createdBy: params.updatedBy ?? null,
    });

    return updated;
  }
}