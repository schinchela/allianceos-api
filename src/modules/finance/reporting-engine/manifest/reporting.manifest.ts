export const reportingManifest = {
  engine: "reporting",
  name: "Reporting Engine",
  version: "1.0.0",
  module: "finance",
  description:
    "Finance reporting engine for Trial Balance, General Ledger, Day Book, account ledgers and financial report sources.",
  dependencies: [
    "finance-foundation",
    "financial-years",
    "chart-of-accounts",
    "ledger-engine",
  ],
  publishesEvents: ["FinanceReportGenerated"],
  consumesEvents: [],
  services: [
    "getTrialBalance",
    "getGeneralLedger",
    "getAccountLedger",
    "getDayBook",
    "getLedgerSummary",
  ],
  permissions: [
    "FINANCE_REPORTS_VIEW",
    "FINANCE_TRIAL_BALANCE_VIEW",
    "FINANCE_GENERAL_LEDGER_VIEW",
    "FINANCE_DAY_BOOK_VIEW",
  ],
  adapterPoints: ["country", "industry", "customer"],
} as const;