import { Hono } from "hono";

import { salesDeliveryRoutes } from "./routes/salesDelivery.routes";
import { salesInvoiceRoutes } from "./routes/salesInvoice.routes";
import { salesOrderRoutes } from "./routes/salesOrder.routes";
import { salesQuotationRoutes } from "./routes/salesQuotation.routes";
import { salesReceiptRoutes } from "./sales-receipt/routes/salesReceipt.routes";

type Bindings = {
  DB: D1Database;
};

export const salesRoutes = new Hono<{ Bindings: Bindings }>();

salesRoutes.route("/quotations", salesQuotationRoutes);
salesRoutes.route("/orders", salesOrderRoutes);
salesRoutes.route("/deliveries", salesDeliveryRoutes);
salesRoutes.route("/invoices", salesInvoiceRoutes);
salesRoutes.route("/receipts", salesReceiptRoutes);