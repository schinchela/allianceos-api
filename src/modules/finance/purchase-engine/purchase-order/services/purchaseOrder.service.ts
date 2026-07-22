import { defaultPurchaseOrderAdapter, type PurchaseOrderAdapter } from "../adapters";
import { PurchaseOrderRules, type PurchaseOrderRuleResult } from "../business-rules";
import type {
  CreatePurchaseOrderInput,
  PurchaseOrder,
  PurchaseOrderTransition,
} from "../entities";
import { PurchaseOrderRepository } from "../repositories";
import { PurchaseOrderValidator } from "../validators";

type D1Database = ConstructorParameters<typeof PurchaseOrderRepository>[0];

export class PurchaseOrderService {
  private readonly repository: PurchaseOrderRepository;

  constructor(
    db: D1Database,
    private readonly adapter: PurchaseOrderAdapter = defaultPurchaseOrderAdapter
  ) {
    this.repository = new PurchaseOrderRepository(db);
  }

  async create(input: CreatePurchaseOrderInput): Promise<{
    purchaseOrder: PurchaseOrder;
    ruleResult: PurchaseOrderRuleResult;
  }> {
    const validationErrors = PurchaseOrderValidator.validateCreate(input);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join(" "));
    }

    const adapterErrors = await this.adapter.validateCreate?.(input);

    if (adapterErrors && adapterErrors.length > 0) {
      throw new Error(adapterErrors.join(" "));
    }

    const ruleResult = PurchaseOrderRules.evaluateCreate(input);

    if (!ruleResult.passed) {
      throw new Error(ruleResult.errors.join(" "));
    }

    const preparedInput = (await this.adapter.beforeCreate?.(input)) ?? input;

    const purchaseOrder = await this.repository.create(preparedInput);

    await this.adapter.afterCreate?.(purchaseOrder.id);

    return {
      purchaseOrder,
      ruleResult,
    };
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<PurchaseOrder[]> {
    return this.repository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseOrderId: string;
  }): Promise<PurchaseOrder | null> {
    return this.repository.findById(params);
  }

  async transition(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseOrderId: string;
    action: PurchaseOrderTransition;
  }): Promise<PurchaseOrder> {
    const existing = await this.repository.findById(params);

    if (!existing) {
      throw new Error("Purchase order not found.");
    }

    const transitionError = PurchaseOrderRules.validateTransition(
      existing.status,
      params.action
    );

    if (transitionError) {
      throw new Error(transitionError);
    }

    const nextStatus = PurchaseOrderRules.transitionStatus(params.action);

    return this.repository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      purchaseOrderId: params.purchaseOrderId,
      status: nextStatus,
    });
  }
}