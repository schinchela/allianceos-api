CREATE TABLE IF NOT EXISTS expert_members (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  company_id TEXT NOT NULL,

  first_name TEXT NOT NULL,
  last_name TEXT,

  designation TEXT,
  department TEXT,
  expertise_area TEXT,

  email TEXT,
  phone TEXT,

  is_primary INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',

  start_date TEXT,
  end_date TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

CREATE INDEX IF NOT EXISTS idx_expert_members_association
ON expert_members(association_id);

CREATE INDEX IF NOT EXISTS idx_expert_members_company
ON expert_members(company_id);

CREATE INDEX IF NOT EXISTS idx_expert_members_status
ON expert_members(status);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0013_expert_members', datetime('now'));