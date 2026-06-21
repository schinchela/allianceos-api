ALTER TABLE hr_payslips
ADD COLUMN file_storage_id TEXT;

CREATE INDEX IF NOT EXISTS idx_hr_payslips_file_storage
ON hr_payslips (file_storage_id);