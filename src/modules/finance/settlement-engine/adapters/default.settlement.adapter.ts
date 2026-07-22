import type {
  CreateSettlementInput,
} from "../entities";

export interface SettlementAdapter {
  beforeCreate?(
    input: CreateSettlementInput,
  ): Promise<CreateSettlementInput> | CreateSettlementInput;

  afterCreate?(settlementId: string): Promise<void> | void;

  beforeReverse?(settlementId: string): Promise<void> | void;

  afterReverse?(settlementId: string): Promise<void> | void;

  beforeCancel?(settlementId: string): Promise<void> | void;

  afterCancel?(settlementId: string): Promise<void> | void;
}

export const defaultSettlementAdapter: SettlementAdapter = {};