import type { CreatePurchaseOrderInput } from "../entities";

export interface PurchaseOrderAdapter {
  validateCreate?(input: CreatePurchaseOrderInput): Promise<string[]>;

  beforeCreate?(
    input: CreatePurchaseOrderInput
  ): Promise<CreatePurchaseOrderInput>;

  afterCreate?(purchaseOrderId: string): Promise<void>;
}