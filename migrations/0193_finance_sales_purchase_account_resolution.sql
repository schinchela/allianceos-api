-- Sales and Purchase transaction account resolution
ALTER TABLE finance_sales_invoice_lines ADD COLUMN revenue_account_id TEXT;
ALTER TABLE finance_sales_invoice_lines ADD COLUMN tax_account_id TEXT;
ALTER TABLE finance_purchase_invoice_lines ADD COLUMN debit_account_id TEXT;
ALTER TABLE finance_purchase_invoice_lines ADD COLUMN input_tax_account_id TEXT;
CREATE INDEX IF NOT EXISTS idx_sales_invoice_lines_revenue_account ON finance_sales_invoice_lines(revenue_account_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoice_lines_debit_account ON finance_purchase_invoice_lines(debit_account_id);
