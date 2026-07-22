import type { PaymentVoucher } from "../entities";

export interface PaymentVoucherAdapter {
  beforeCreate?(
    voucher: PaymentVoucher,
  ): Promise<PaymentVoucher> | PaymentVoucher;

  afterCreate?(
    voucher: PaymentVoucher,
  ): Promise<PaymentVoucher> | PaymentVoucher;

  beforePost?(
    voucher: PaymentVoucher,
  ): Promise<PaymentVoucher> | PaymentVoucher;

  afterPost?(
    voucher: PaymentVoucher,
  ): Promise<PaymentVoucher> | PaymentVoucher;

  beforeCancel?(
    voucher: PaymentVoucher,
  ): Promise<PaymentVoucher> | PaymentVoucher;

  afterCancel?(
    voucher: PaymentVoucher,
  ): Promise<PaymentVoucher> | PaymentVoucher;
}