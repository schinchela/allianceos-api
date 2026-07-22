export const JournalVoucherEvents = {
  CREATED: "JournalVoucherCreated",
  UPDATED: "JournalVoucherUpdated",
  VALIDATED: "JournalVoucherValidated",
  POSTED: "JournalVoucherPosted",
  CANCELLED: "JournalVoucherCancelled",
} as const;

export type JournalVoucherEvent =
  (typeof JournalVoucherEvents)[keyof typeof JournalVoucherEvents];