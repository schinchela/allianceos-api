export const creditNoteManifest = {
  engine: "credit-note-engine",
  name: "Credit Note Engine",
  version: "1.0.0",
  module: "finance",
  description:
    "Credit note engine for customer and vendor credit adjustments.",

  dependencies: [
    "posting-engine",
    "ledger-engine",
    "decision-engine",
    "execution-engine",
    "obligation-engine",
    "settlement-engine",
  ],

  publishesEvents: [
    "CreditNoteCreated",
    "CreditNoteUpdated",
    "CreditNoteValidated",
    "CreditNotePosted",
    "CreditNoteCancelled",
  ],

  permissions: [
    "FINANCE_CREDIT_NOTE_VIEW",
    "FINANCE_CREDIT_NOTE_CREATE",
    "FINANCE_CREDIT_NOTE_UPDATE",
    "FINANCE_CREDIT_NOTE_POST",
    "FINANCE_CREDIT_NOTE_CANCEL",
  ],
} as const;