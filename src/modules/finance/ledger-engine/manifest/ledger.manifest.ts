export const ledgerManifest = {
  engine: "ledger",

  name: "Ledger Engine",

  version: "1.0.0",

  module: "finance",

  description:
    "Immutable accounting ledger engine responsible for recording, reversing, balancing and exposing accounting entries.",

  dependencies: [
    "finance-foundation",
    "financial-years",
    "chart-of-accounts",
    "posting-engine",
  ],

  publishesEvents: [
    "LedgerEntryCreated",
    "LedgerEntriesCreated",
    "LedgerEntryReversed",
    "LedgerPostingReversed",
    "LedgerDailyBalanceUpdated",
  ],

  consumesEvents: [
    "PostingPosted",
    "PostingReversed",
  ],

  services: [
    "createLedgerEntries",
    "reverseLedgerEntries",
    "getPostingLedger",
    "getAccountLedger",
    "getPartyLedger",
    "getAccountBalance",
    "getTrialBalanceSource",
  ],

  permissions: [
    "FINANCE_LEDGER_VIEW",
    "FINANCE_LEDGER_REVERSE",
  ],

  adapterPoints: [
    "country",
    "industry",
    "customer",
    "integration",
  ],
} as const;