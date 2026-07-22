export const SalesEngineManifest = {
  id: "finance.sales",
  name: "Sales Engine",
  version: "1.0.0",

  description:
    "Commercial sales engine responsible for quotations, sales orders, deliveries, invoices, obligations and commercial document lifecycle.",

  capabilities: [
    "quotation",
    "sales-order",
    "delivery",
    "sales-invoice",
    "returns",
    "customer-po",
    "obligation",
    "settlement",
    "posting"
  ],

  supportedFeatures: {
    quotation: true,
    salesOrder: true,
    customerPO: true,
    delivery: true,
    serviceCompletion: true,
    partialDelivery: true,
    partialInvoicing: true,
    directInvoice: true,
    returns: true,
    advances: true,
    settlement: true,
    posting: true
  },

  adapters: [
    "country",
    "industry",
    "customer",
    "integration"
  ]
} as const;