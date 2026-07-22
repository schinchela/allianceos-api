export const obligationManifest = {
  engine: "obligation-engine",

  name: "Obligation Engine",

  version: "1.0.0",

  module: "kernel",

  description:
    "AllianceOS Business Kernel engine responsible for creating, maintaining and closing business obligations.",

  dependencies: [],

  publishesEvents: [
    "ObligationRaised",
    "ObligationAdjusted",
    "ObligationClosed",
    "ObligationReopened",
    "ObligationCancelled",
  ],

  consumesEvents: [
    "SettlementCreated",
    "SettlementReversed",
    "SettlementCancelled",
  ],

  commands: [
    "RaiseObligation",
    "AdjustObligation",
    "CloseObligation",
    "ReopenObligation",
    "CancelObligation",
  ],

  queries: [
    "GetObligation",
    "ListObligations",
    "ListOutstanding",
  ],

  permissions: [
    "OBLIGATION_VIEW",
    "OBLIGATION_CREATE",
    "OBLIGATION_UPDATE",
    "OBLIGATION_CANCEL",
  ],

  adapterPoints: [
    "currency",
    "customer-extension",
  ],
} as const;