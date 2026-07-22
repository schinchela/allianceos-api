import type {
  CreateSalesDeliveryInput,
  SalesDelivery,
  SalesDeliveryTransition,
} from "../entities";
import { SalesDeliveryRules } from "../business-rules";
import { SalesDeliveryRepository, SalesOrderRepository } from "../repositories";
import { SalesDeliveryValidator } from "../validators";

type D1Database = ConstructorParameters<typeof SalesDeliveryRepository>[0];

export class SalesDeliveryService {
  private readonly deliveryRepository: SalesDeliveryRepository;
  private readonly orderRepository: SalesOrderRepository;

  constructor(db: D1Database) {
    this.deliveryRepository = new SalesDeliveryRepository(db);
    this.orderRepository = new SalesOrderRepository(db);
  }

  async create(input: CreateSalesDeliveryInput): Promise<SalesDelivery> {
    const validationErrors = SalesDeliveryValidator.validateCreate(input);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join(" "));
    }

    const salesOrder = await this.orderRepository.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      salesOrderId: input.salesOrderId,
    });

    if (!salesOrder) {
      throw new Error("Sales order not found.");
    }

    const ruleErrors = SalesDeliveryRules.validateCreate(input, salesOrder);

    if (ruleErrors.length > 0) {
      throw new Error(ruleErrors.join(" "));
    }

    const delivery = await this.deliveryRepository.create(input, salesOrder);

await this.orderRepository.applyFulfilment({
  tenantId: input.tenantId,
  financeTenantId: input.financeTenantId,
  organizationId: input.organizationId,
  salesOrderId: input.salesOrderId,
  fulfilments: input.lines.map((line) => ({
    salesOrderLineId: line.salesOrderLineId,
    quantity: line.quantity,
  })),
});

return delivery;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesDelivery[]> {
    return this.deliveryRepository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    deliveryId: string;
  }): Promise<SalesDelivery | null> {
    return this.deliveryRepository.findById(params);
  }

  async transition(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    deliveryId: string;
    action: SalesDeliveryTransition;
    updatedBy?: string | null;
  }): Promise<SalesDelivery> {
    const existing = await this.deliveryRepository.findById(params);

    if (!existing) {
      throw new Error("Sales delivery not found.");
    }

    const transitionError = SalesDeliveryRules.validateTransition(
      existing.status,
      params.action
    );

    if (transitionError) {
      throw new Error(transitionError);
    }

    const nextStatus = SalesDeliveryRules.transitionStatus(params.action);

    const updated = await this.deliveryRepository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      deliveryId: params.deliveryId,
      status: nextStatus,
      updatedBy: params.updatedBy ?? null,
    });

    await this.deliveryRepository.recordEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      deliveryId: params.deliveryId,
      eventType: `SALES_DELIVERY_${nextStatus}`,
      eventPayload: JSON.stringify({
        previousStatus: existing.status,
        nextStatus,
        action: params.action,
      }),
      createdBy: params.updatedBy ?? null,
    });

    return updated;
  }
}