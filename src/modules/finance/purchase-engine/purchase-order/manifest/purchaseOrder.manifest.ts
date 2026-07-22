export const purchaseOrderManifest = {
  engine: "purchase-order-engine",
  module: "finance",
  domain: "purchase",
  name: "Purchase Order Engine",
  version: "1.0.0",

  documents: {
    purchaseOrder: {
      table: "finance_purchase_orders",
      linesTable: "finance_purchase_order_lines",
      primaryKey: "id",
      numberField: "purchase_order_number",
      dateField: "purchase_order_date",
      partyField: "vendor_id",
    },
  },

  lifecycle: {
    initialStatus: "DRAFT",
    terminalStatuses: ["CLOSED", "CANCELLED"],
    transitions: {
      DRAFT: ["APPROVED", "CANCELLED"],
      APPROVED: ["PARTIALLY_RECEIVED", "RECEIVED", "CLOSED", "CANCELLED"],
      PARTIALLY_RECEIVED: ["RECEIVED", "CLOSED", "CANCELLED"],
      RECEIVED: ["CLOSED"],
    },
  },

  capabilities: {
    create: true,
    list: true,
    get: true,
    approve: true,
    cancel: true,
    close: true,
    receiveTracking: true,
    posting: false,
    obligation: false,
  },
} as const;