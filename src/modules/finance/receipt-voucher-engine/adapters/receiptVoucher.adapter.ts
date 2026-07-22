import type {
  CreateReceiptVoucherInput,
  ReceiptVoucherValidationResult,
} from "../entities";

export interface ReceiptVoucherAdapter {
  beforeCreate?(
    input: CreateReceiptVoucherInput,
  ): Promise<CreateReceiptVoucherInput> | CreateReceiptVoucherInput;

  afterCreate?(voucherId: string): Promise<void> | void;

  beforePost?(voucherId: string): Promise<void> | void;

  afterPost?(voucherId: string): Promise<void> | void;

  beforeCancel?(voucherId: string): Promise<void> | void;

  afterCancel?(voucherId: string): Promise<void> | void;

  validate?(
    input: CreateReceiptVoucherInput,
  ):
    | Promise<ReceiptVoucherValidationResult>
    | ReceiptVoucherValidationResult;
}

export const defaultReceiptVoucherAdapter: ReceiptVoucherAdapter = {};