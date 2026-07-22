-- Component-specific output GST account configuration and sales line overrides.
ALTER TABLE finance_organization_defaults ADD COLUMN output_cgst_account_id TEXT;
ALTER TABLE finance_organization_defaults ADD COLUMN output_sgst_account_id TEXT;
ALTER TABLE finance_organization_defaults ADD COLUMN output_igst_account_id TEXT;
ALTER TABLE finance_organization_defaults ADD COLUMN output_utgst_account_id TEXT;
ALTER TABLE finance_organization_defaults ADD COLUMN output_cess_account_id TEXT;

ALTER TABLE finance_sales_invoice_lines ADD COLUMN output_cgst_account_id TEXT;
ALTER TABLE finance_sales_invoice_lines ADD COLUMN output_sgst_account_id TEXT;
ALTER TABLE finance_sales_invoice_lines ADD COLUMN output_igst_account_id TEXT;
ALTER TABLE finance_sales_invoice_lines ADD COLUMN output_utgst_account_id TEXT;
ALTER TABLE finance_sales_invoice_lines ADD COLUMN output_cess_account_id TEXT;

CREATE INDEX IF NOT EXISTS idx_sales_invoice_lines_output_cgst_account ON finance_sales_invoice_lines(output_cgst_account_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoice_lines_output_sgst_account ON finance_sales_invoice_lines(output_sgst_account_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoice_lines_output_igst_account ON finance_sales_invoice_lines(output_igst_account_id);
