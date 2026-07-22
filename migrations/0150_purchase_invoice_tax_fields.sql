ALTER TABLE finance_purchase_invoice_lines
ADD COLUMN tax_profile_id TEXT;

ALTER TABLE finance_purchase_invoice_lines
ADD COLUMN hsn_sac_code TEXT;

ALTER TABLE finance_purchase_invoice_lines
ADD COLUMN tax_treatment TEXT DEFAULT 'TAXABLE';

ALTER TABLE finance_purchase_invoice_lines
ADD COLUMN reverse_charge INTEGER NOT NULL DEFAULT 0;

ALTER TABLE finance_purchase_invoice_lines
ADD COLUMN itc_eligible INTEGER NOT NULL DEFAULT 1;