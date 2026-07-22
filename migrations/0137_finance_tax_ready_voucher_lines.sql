ALTER TABLE finance_journal_voucher_lines
ADD COLUMN tax_profile_id TEXT;

ALTER TABLE finance_journal_voucher_lines
ADD COLUMN tax_amount REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_journal_voucher_lines
ADD COLUMN gross_amount REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_payment_voucher_lines
ADD COLUMN tax_profile_id TEXT;

ALTER TABLE finance_payment_voucher_lines
ADD COLUMN tax_amount REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_payment_voucher_lines
ADD COLUMN gross_amount REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_receipt_voucher_lines
ADD COLUMN tax_profile_id TEXT;

ALTER TABLE finance_receipt_voucher_lines
ADD COLUMN tax_amount REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_receipt_voucher_lines
ADD COLUMN gross_amount REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_debit_note_lines
ADD COLUMN tax_profile_id TEXT;

ALTER TABLE finance_debit_note_lines
ADD COLUMN tax_amount REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_debit_note_lines
ADD COLUMN gross_amount REAL NOT NULL DEFAULT 0;