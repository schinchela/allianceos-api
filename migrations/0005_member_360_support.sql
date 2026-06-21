CREATE TABLE IF NOT EXISTS member_addresses (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,

  address_type TEXT NOT NULL DEFAULT 'REGISTERED',

  line1 TEXT,
  line2 TEXT,
  city TEXT,
  district TEXT,
  state TEXT,
  country TEXT NOT NULL DEFAULT 'India',
  pincode TEXT,

  is_primary INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (organization_id)
    REFERENCES member_organizations(id)
);

CREATE TABLE IF NOT EXISTS member_documents (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,

  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,

  file_url TEXT,
  file_key TEXT,
  file_mime_type TEXT,
  file_size INTEGER,

  uploaded_by TEXT,
  uploaded_at TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  FOREIGN KEY (organization_id)
    REFERENCES member_organizations(id)
);

CREATE TABLE IF NOT EXISTS member_notes (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,

  note_type TEXT NOT NULL DEFAULT 'GENERAL',
  note_text TEXT NOT NULL,

  is_private INTEGER NOT NULL DEFAULT 0,

  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (organization_id)
    REFERENCES member_organizations(id)
);

CREATE TABLE IF NOT EXISTS member_timeline (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_title TEXT NOT NULL,
  event_description TEXT,

  source_module TEXT NOT NULL DEFAULT 'membership',
  source_record_id TEXT,

  created_by TEXT,
  created_at TEXT NOT NULL,

  FOREIGN KEY (organization_id)
    REFERENCES member_organizations(id)
);

CREATE INDEX IF NOT EXISTS idx_member_addresses_org
ON member_addresses(organization_id);

CREATE INDEX IF NOT EXISTS idx_member_documents_org
ON member_documents(organization_id);

CREATE INDEX IF NOT EXISTS idx_member_notes_org
ON member_notes(organization_id);

CREATE INDEX IF NOT EXISTS idx_member_timeline_org
ON member_timeline(organization_id);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0005_member_360_support', datetime('now'));
