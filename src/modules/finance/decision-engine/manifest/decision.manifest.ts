export const decisionManifest = {
  engine: "decision-engine",

  name: "Decision Engine",

  version: "1.0.0",

  module: "kernel",

  description:
    "AllianceOS orchestration engine responsible for converting business events into executable engine instructions.",

  dependencies: [
    "posting-engine",
    "settlement-engine",
    "obligation-engine",
  ],

  publishesEvents: [
    "DecisionCompleted",
  ],

  consumesEvents: [
    "SALES_INVOICE_POSTED",
    "PURCHASE_INVOICE_POSTED",
    "RECEIPT_VOUCHER_POSTED",
    "PAYMENT_VOUCHER_POSTED",
    "DEBIT_NOTE_POSTED",
    "CREDIT_NOTE_POSTED",
    "OPENING_BALANCE_POSTED",
    "JOURNAL_VOUCHER_POSTED",
  ],

  commands: [
    "EvaluateBusinessEvent",
  ],

  queries: [],

  permissions: [
    "DECISION_EXECUTE",
  ],

  adapterPoints: [
    "workflow",
    "country",
    "customer-extension",
  ],
} as const;