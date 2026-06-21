CREATE TABLE IF NOT EXISTS member_documents (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  company_id TEXT NOT NULL,

  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,

  file_url TEXT,
  file_name TEXT,
  file_size INTEGER,
  mime_type TEXT,

  issue_date TEXT,
  expiry_date TEXT,

  status TEXT NOT NULL DEFAULT 'UPLOADED',
  notes TEXT,

  uploaded_by_user_id TEXT,
  uploaded_at TEXT NOT NULL,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id)
);


-- Repair legacy table created by 0005_member_360_support before this migration runs.
ALTER TABLE member_documents ADD COLUMN association_id TEXT;
ALTER TABLE member_documents ADD COLUMN company_id TEXT;
ALTER TABLE member_documents ADD COLUMN file_name TEXT;
ALTER TABLE member_documents ADD COLUMN mime_type TEXT;
ALTER TABLE member_documents ADD COLUMN issue_date TEXT;
ALTER TABLE member_documents ADD COLUMN expiry_date TEXT;
ALTER TABLE member_documents ADD COLUMN notes TEXT;
ALTER TABLE member_documents ADD COLUMN uploaded_by_user_id TEXT;
ALTER TABLE member_documents ADD COLUMN created_at TEXT;
ALTER TABLE member_documents ADD COLUMN updated_at TEXT;

CREATE INDEX IF NOT EXISTS idx_member_documents_association
ON member_documents(association_id);

CREATE INDEX IF NOT EXISTS idx_member_documents_company
ON member_documents(company_id);

CREATE INDEX IF NOT EXISTS idx_member_documents_type
ON member_documents(document_type);

CREATE INDEX IF NOT EXISTS idx_member_documents_status
ON member_documents(status);

CREATE INDEX IF NOT EXISTS idx_member_documents_expiry
ON member_documents(expiry_date);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0016_member_documents', datetime('now'));