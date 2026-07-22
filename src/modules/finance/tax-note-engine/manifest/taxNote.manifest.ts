export const taxNoteManifest = {
  engine: "tax-note-engine",
  name: "Tax Note Engine",
  version: "1.0.0",
  module: "finance",

  description:
    "Statutory Tax Debit Note and Tax Credit Note engine, separate from non-tax Accounting Debit and Credit Memos.",

  documentTypes: [
    "TAX_DEBIT_NOTE",
    "TAX_CREDIT_NOTE",
  ],

  dependencies: [
    "sales-engine",
    "purchase-engine",
    "posting-engine",
    "ledger-engine",
    "obligation-engine",
    "settlement-engine",
    "compliance-engine",
    "legislative-data-platform",
    "tax-determination-engine",
    "rate-determination-engine",
    "valuation-engine",
    "place-of-supply-engine",
    "reverse-charge-engine",
    "reporting-mapping-engine",
    "e-invoice-engine",
  ],

  publishesEvents: [
    "TaxNoteCreated",
    "TaxNoteUpdated",
    "TaxNoteValidated",
    "TaxNoteApproved",
    "TaxNotePosted",
    "TaxNoteCancelled",
    "TaxNoteReportingReady",
    "TaxNoteReported",
  ],

  permissions: [
    "FINANCE_TAX_NOTE_VIEW",
    "FINANCE_TAX_NOTE_CREATE",
    "FINANCE_TAX_NOTE_UPDATE",
    "FINANCE_TAX_NOTE_VALIDATE",
    "FINANCE_TAX_NOTE_APPROVE",
    "FINANCE_TAX_NOTE_POST",
    "FINANCE_TAX_NOTE_CANCEL",
    "FINANCE_TAX_NOTE_REPORT",
  ],
} as const;
