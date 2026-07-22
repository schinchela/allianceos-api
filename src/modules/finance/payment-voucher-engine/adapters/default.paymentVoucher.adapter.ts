import type { PaymentVoucher } from "../entities";
import type { PaymentVoucherAdapter } from "./paymentVoucher.adapter";

export const defaultPaymentVoucherAdapter: PaymentVoucherAdapter = {
  async beforeCreate(voucher: PaymentVoucher) {
    return voucher;
  },

  async afterCreate(voucher: PaymentVoucher) {
    return voucher;
  },

  async beforePost(voucher: PaymentVoucher) {
    return voucher;
  },

  async afterPost(voucher: PaymentVoucher) {
    return voucher;
  },

  async beforeCancel(voucher: PaymentVoucher) {
    return voucher;
  },

  async afterCancel(voucher: PaymentVoucher) {
    return voucher;
  },
};