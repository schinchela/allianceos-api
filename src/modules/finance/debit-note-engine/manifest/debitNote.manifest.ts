export const debitNoteManifest = {
  engine: "debit-note",
  name: "Debit Note Engine",
  version: "1.0.0",
  module: "finance",
  description:
    "Finance debit note engine for recording debit adjustments with tax-ready lines, posting and ledger integration.",

  dependencies: [
    "finance-foundation",
    "financial-years",
    "chart-of-accounts",
    "posting-engine",
    "ledger-engine",
    "tax-engine",
  ],

  publishesEvents: [
    "DebitNoteCreated",
    "DebitNoteUpdated",
    "DebitNoteValidated",
    "DebitNotePosted",
    "DebitNoteCancelled",
  ],

  consumesEvents: ["TaxCalculated"],

  services: [
    "createDebitNote",
    "updateDebitNote",
    "getDebitNote",
    "listDebitNotes",
    "validateDebitNote",
    "postDebitNote",
    "cancelDebitNote",
  ],

  permissions: [
    "FINANCE_DEBIT_NOTE_VIEW",
    "FINANCE_DEBIT_NOTE_CREATE",
    "FINANCE_DEBIT_NOTE_UPDATE",
    "FINANCE_DEBIT_NOTE_POST",
    "FINANCE_DEBIT_NOTE_CANCEL",
  ],

  adapterPoints: [
    "numbering",
    "posting",
    "approval",
    "audit",
    "tax",
    "party",
    "customer-extension",
  ],
} as const;