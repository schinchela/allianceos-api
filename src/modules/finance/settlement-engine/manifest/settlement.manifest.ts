export const settlementManifest = {
  engine: "settlement-engine",
  name: "Settlement Engine",
  version: "1.0.0",
  module: "kernel",
  description:
    "AllianceOS Kernel engine for settlements, matching, allocations, discounts, write-offs, exchange differences and tax adjustments.",

  dependencies: [],

  publishesEvents: [
    "SettlementCreated",
    "SettlementMatched",
    "SettlementReversed",
    "SettlementCancelled",
  ],

  consumesEvents: [],

  commands: [
    "CreateSettlement",
    "ReverseSettlement",
    "CancelSettlement",
  ],

  queries: [
    "GetSettlement",
    "ListSettlements",
    "ListSettlementMatches",
  ],

  permissions: [
    "SETTLEMENT_VIEW",
    "SETTLEMENT_CREATE",
    "SETTLEMENT_REVERSE",
    "SETTLEMENT_CANCEL",
  ],

  adapterPoints: [
    "currency",
    "matching",
    "tax",
    "customer-extension",
  ],
} as const;