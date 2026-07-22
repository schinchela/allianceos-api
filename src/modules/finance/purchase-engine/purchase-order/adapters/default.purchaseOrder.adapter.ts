import type { CreatePurchaseOrderInput } from "../entities";
import type { PurchaseOrderAdapter } from "./purchaseOrder.adapter";

export class DefaultPurchaseOrderAdapter implements PurchaseOrderAdapter {
  async validateCreate(): Promise<string[]> {
    return [];
  }

  async beforeCreate(
    input: CreatePurchaseOrderInput
  ): Promise<CreatePurchaseOrderInput> {
    return input;
  }

  async afterCreate(): Promise<void> {
    // No-op
  }
}

export const defaultPurchaseOrderAdapter = new DefaultPurchaseOrderAdapter();