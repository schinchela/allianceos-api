export const purchaseRequestManifest = {
  engine: "purchase-request-engine",
  module: "finance",
  domain: "purchase",
  name: "Purchase Request Engine",
  version: "1.0.0",

  documents: {
    purchaseRequest: {
      table: "finance_purchase_requests",
      linesTable: "finance_purchase_request_lines",
      historyTable: "finance_purchase_request_history",
      primaryKey: "id",
      numberField: "request_number",
      dateField: "request_date",
      optionalPartyField: "preferred_vendor_id",
      sourceFor: "PURCHASE_ORDER",
    },
  },

  lifecycle: {
    initialStatus: "DRAFT",
    terminalStatuses: [
      "REJECTED",
      "CONVERTED_TO_ORDER",
      "CANCELLED",
    ],
    transitions: {
      DRAFT: ["SUBMITTED", "CANCELLED"],
      RETURNED: ["SUBMITTED", "CANCELLED"],
      SUBMITTED: [
        "APPROVED",
        "RETURNED",
        "REJECTED",
        "CANCELLED",
      ],
      APPROVED: [
        "CONVERTED_TO_ORDER",
        "CANCELLED",
      ],
    },
  },

  capabilities: {
    create: true,
    updateDraft: true,
    list: true,
    get: true,
    submit: true,
    resubmit: true,
    approve: true,
    returnForRevision: true,
    reject: true,
    cancel: true,
    convertToPurchaseOrder: true,
    history: true,
    posting: false,
    obligation: false,
  },
} as const;
