ALTER TABLE member_documents
ADD COLUMN file_storage_id TEXT;

CREATE INDEX IF NOT EXISTS idx_member_documents_file_storage
ON member_documents (file_storage_id);

ALTER TABLE membership_application_documents
ADD COLUMN file_storage_id TEXT;

CREATE INDEX IF NOT EXISTS idx_membership_application_documents_file_storage
ON membership_application_documents (file_storage_id);