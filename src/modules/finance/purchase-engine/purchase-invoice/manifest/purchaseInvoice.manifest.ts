export const purchaseInvoiceManifest = {
  engine: "purchase-invoice-engine",
  module: "finance",
  domain: "purchase",
  name: "Purchase Invoice Engine",
  version: "1.0.0",

  documents: {
    purchaseInvoice: {
      table: "finance_purchase_invoices",
      linesTable: "finance_purchase_invoice_lines",
      primaryKey: "id",
      numberField: "invoice_number",
      dateField: "invoice_date",
      partyField: "vendor_id",
    },
  },

  lifecycle: {
    initialStatus: "DRAFT",
    terminalStatuses: ["POSTED", "CANCELLED"],
    transitions: {
      DRAFT: ["POSTED", "CANCELLED"],
    },
  },

  capabilities: {
    create: true,
    list: true,
    get: true,
    post: true,
    cancel: true,

    decision: true,
    obligation: true,
    posting: true,
    ledger: true,

    grnLinked: true,
    poLinked: true,
    directInvoice: true,
  },
} as const;