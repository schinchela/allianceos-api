import type {
  CreatePurchaseRequestInput,
  PurchaseRequest,
  UpdatePurchaseRequestInput,
} from "../entities";

export interface PurchaseRequestAdapter {
  validateCreate?(
    input: CreatePurchaseRequestInput
  ): Promise<string[]> | string[];

  validateUpdate?(
    input: UpdatePurchaseRequestInput
  ): Promise<string[]> | string[];

  beforeCreate?(
    input: CreatePurchaseRequestInput
  ): Promise<CreatePurchaseRequestInput> | CreatePurchaseRequestInput;

  beforeUpdate?(
    input: UpdatePurchaseRequestInput
  ): Promise<UpdatePurchaseRequestInput> | UpdatePurchaseRequestInput;

  afterCreate?(
    purchaseRequest: PurchaseRequest
  ): Promise<void> | void;

  afterUpdate?(
    purchaseRequest: PurchaseRequest
  ): Promise<void> | void;
}
