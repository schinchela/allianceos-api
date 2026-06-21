ALTER TABLE hr_employee_documents
ADD COLUMN file_storage_id TEXT;

CREATE INDEX IF NOT EXISTS idx_hr_employee_documents_file_storage
ON hr_employee_documents (file_storage_id);