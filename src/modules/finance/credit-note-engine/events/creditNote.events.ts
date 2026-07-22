export const CreditNoteEvents = {
  CREATED: "CreditNoteCreated",
  UPDATED: "CreditNoteUpdated",
  VALIDATED: "CreditNoteValidated",
  POSTED: "CreditNotePosted",
  CANCELLED: "CreditNoteCancelled",
} as const;

export type CreditNoteEvent =
  (typeof CreditNoteEvents)[keyof typeof CreditNoteEvents];