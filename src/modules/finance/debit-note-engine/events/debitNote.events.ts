export const DebitNoteEvents = {
  CREATED: "DebitNoteCreated",
  UPDATED: "DebitNoteUpdated",
  VALIDATED: "DebitNoteValidated",
  POSTED: "DebitNotePosted",
  CANCELLED: "DebitNoteCancelled",
} as const;

export type DebitNoteEvent =
  (typeof DebitNoteEvents)[keyof typeof DebitNoteEvents];