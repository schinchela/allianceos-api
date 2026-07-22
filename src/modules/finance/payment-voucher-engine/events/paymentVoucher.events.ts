export const PaymentVoucherEvents = {
  CREATED: "PaymentVoucherCreated",
  UPDATED: "PaymentVoucherUpdated",
  VALIDATED: "PaymentVoucherValidated",
  POSTED: "PaymentVoucherPosted",
  CANCELLED: "PaymentVoucherCancelled",
} as const;

export type PaymentVoucherEvent =
  (typeof PaymentVoucherEvents)[keyof typeof PaymentVoucherEvents];