export const openingBalanceManifest = {
  engine: "opening-balance",

  name: "Opening Balance Engine",

  version: "1.0.0",

  module: "finance",

  description:
    "Responsible for initializing the General Ledger through validated opening balance batches.",

  dependencies: [
    "finance-foundation",
    "financial-years",
    "chart-of-accounts",
    "number-series"
  ],

  publishesEvents: [
    "OpeningBalanceCreated",
    "OpeningBalanceValidated",
    "OpeningBalancePosted",
    "OpeningBalanceCancelled",
    "OpeningBalanceImported"
  ],

  consumesEvents: [
    "FinancialYearClosed",
    "AccountDisabled",
    "PostingCompleted"
  ],

  services: [
    "createBatch",
    "getBatch",
    "listBatches",
    "updateBatch",
    "deleteDraftBatch",
    "validateBatch",
    "postBatch",
    "importExcel",
    "importCsv"
  ],

  permissions: [
    "FINANCE_OPENING_BALANCE_VIEW",
    "FINANCE_OPENING_BALANCE_CREATE",
    "FINANCE_OPENING_BALANCE_EDIT",
    "FINANCE_OPENING_BALANCE_DELETE",
    "FINANCE_OPENING_BALANCE_VALIDATE",
    "FINANCE_OPENING_BALANCE_POST"
  ],

  adapterPoints: [
    "country",
    "industry",
    "customer"
  ]
} as const;