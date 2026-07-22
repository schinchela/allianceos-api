export const ContraVoucherEvents = {
  CREATED: "ContraVoucherCreated",
  UPDATED: "ContraVoucherUpdated",
  VALIDATED: "ContraVoucherValidated",
  POSTED: "ContraVoucherPosted",
  CANCELLED: "ContraVoucherCancelled",
} as const;

export type ContraVoucherEvent =
  (typeof ContraVoucherEvents)[keyof typeof ContraVoucherEvents];