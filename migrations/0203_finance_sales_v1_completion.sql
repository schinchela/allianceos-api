-- Sales v1 lifecycle hardening
ALTER TABLE finance_sales_invoices ADD COLUMN reversed_at TEXT;
ALTER TABLE finance_sales_invoices ADD COLUMN reversed_by TEXT;
ALTER TABLE finance_sales_invoices ADD COLUMN reversal_reason TEXT;
ALTER TABLE finance_sales_invoices ADD COLUMN version INTEGER NOT NULL DEFAULT 1;

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_sales_invoice_number
ON finance_sales_invoices(tenant_id, finance_tenant_id, organization_id, invoice_number)
WHERE invoice_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_finance_sales_invoice_customer_date
ON finance_sales_invoices(tenant_id, finance_tenant_id, organization_id, customer_id, invoice_date);
