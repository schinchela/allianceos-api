-- Purchase Invoice v1 completion
ALTER TABLE finance_purchase_invoices ADD COLUMN supplier_invoice_number TEXT;
ALTER TABLE finance_purchase_invoices ADD COLUMN tax_supply_type TEXT NOT NULL DEFAULT 'INTRA_STATE';
ALTER TABLE finance_purchase_invoices ADD COLUMN jurisdiction_code TEXT NOT NULL DEFAULT 'IN';
ALTER TABLE finance_purchase_invoices ADD COLUMN tax_regime_code TEXT NOT NULL DEFAULT 'GST';
ALTER TABLE finance_purchase_invoices ADD COLUMN tax_profile_snapshot TEXT;
ALTER TABLE finance_purchase_invoices ADD COLUMN cancellation_reason TEXT;
ALTER TABLE finance_purchase_invoices ADD COLUMN reversed_at TEXT;
ALTER TABLE finance_purchase_invoices ADD COLUMN reversed_by TEXT;
ALTER TABLE finance_purchase_invoices ADD COLUMN reversal_reason TEXT;
ALTER TABLE finance_purchase_invoices ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE finance_purchase_invoice_lines ADD COLUMN line_number INTEGER NOT NULL DEFAULT 1;
ALTER TABLE finance_purchase_invoice_lines ADD COLUMN discount NUMERIC NOT NULL DEFAULT 0;
ALTER TABLE finance_purchase_invoice_lines ADD COLUMN classification_system TEXT;
ALTER TABLE finance_purchase_invoice_lines ADD COLUMN itc_eligibility_percent NUMERIC NOT NULL DEFAULT 100;
CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_purchase_internal_invoice_number ON finance_purchase_invoices(tenant_id,finance_tenant_id,organization_id,invoice_number) WHERE invoice_number IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_purchase_supplier_invoice ON finance_purchase_invoices(tenant_id,finance_tenant_id,organization_id,vendor_id,upper(supplier_invoice_number)) WHERE supplier_invoice_number IS NOT NULL AND status <> 'CANCELLED';
CREATE INDEX IF NOT EXISTS idx_finance_purchase_vendor_date ON finance_purchase_invoices(tenant_id,finance_tenant_id,organization_id,vendor_id,invoice_date);
