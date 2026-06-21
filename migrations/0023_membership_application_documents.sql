CREATE TABLE IF NOT EXISTS membership_application_documents (
  id TEXT PRIMARY KEY,

  application_id TEXT NOT NULL,

  document_name TEXT NOT NULL,
  document_type TEXT,
  file_url TEXT,

  status TEXT NOT NULL DEFAULT 'UPLOADED',
  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (application_id)
    REFERENCES membership_applications(id)
);

CREATE INDEX IF NOT EXISTS idx_membership_application_documents_application
ON membership_application_documents(application_id);

CREATE INDEX IF NOT EXISTS idx_membership_application_documents_status
ON membership_application_documents(status);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0023_membership_application_documents', datetime('now'));