export const FinanceCapabilities = {
  FOUNDATION: "FOUNDATION",
  CHART_OF_ACCOUNTS: "CHART_OF_ACCOUNTS",
  VOUCHER_TYPES: "VOUCHER_TYPES",
  JOURNALS: "JOURNALS",
  POSTING: "POSTING",
  LEDGER: "LEDGER",
  REPORTING: "REPORTING",
  TAX: "TAX",
  DIMENSIONS: "DIMENSIONS",
  COST_CENTRES: "COST_CENTRES",
  INITIALIZATION: "INITIALIZATION",
} as const;

export type FinanceCapability =
  (typeof FinanceCapabilities)[keyof typeof FinanceCapabilities];