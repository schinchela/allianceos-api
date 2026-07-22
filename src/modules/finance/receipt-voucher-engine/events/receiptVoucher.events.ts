export const ReceiptVoucherEvents = {
  CREATED: "ReceiptVoucherCreated",
  UPDATED: "ReceiptVoucherUpdated",
  VALIDATED: "ReceiptVoucherValidated",
  POSTED: "ReceiptVoucherPosted",
  CANCELLED: "ReceiptVoucherCancelled",
} as const;

export type ReceiptVoucherEvent =
  (typeof ReceiptVoucherEvents)[keyof typeof ReceiptVoucherEvents];