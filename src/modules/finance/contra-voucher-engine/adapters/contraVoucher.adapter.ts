import type {
  ContraVoucherValidationResult,
  CreateContraVoucherInput,
} from "../entities";

export interface ContraVoucherAdapter {
  beforeCreate?(
    input: CreateContraVoucherInput,
  ): Promise<CreateContraVoucherInput> | CreateContraVoucherInput;

  afterCreate?(voucherId: string): Promise<void> | void;

  beforePost?(voucherId: string): Promise<void> | void;

  afterPost?(voucherId: string): Promise<void> | void;

  beforeCancel?(voucherId: string): Promise<void> | void;

  afterCancel?(voucherId: string): Promise<void> | void;

  validate?(
    input: CreateContraVoucherInput,
  ):
    | Promise<ContraVoucherValidationResult>
    | ContraVoucherValidationResult;
}

export const defaultContraVoucherAdapter: ContraVoucherAdapter = {};