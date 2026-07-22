export const SettlementEvents = {
  CREATED: "SettlementCreated",
  MATCHED: "SettlementMatched",
  REVERSED: "SettlementReversed",
  CANCELLED: "SettlementCancelled",
} as const;

export type SettlementEventName =
  (typeof SettlementEvents)[keyof typeof SettlementEvents];