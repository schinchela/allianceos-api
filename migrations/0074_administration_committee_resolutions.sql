CREATE TABLE IF NOT EXISTS administration_committee_resolutions (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  committee_id TEXT NOT NULL,
  resolution_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  resolution_type TEXT NOT NULL DEFAULT 'GENERAL',
  proposed_by_member_id TEXT,
  proposed_date TEXT,
  effective_date TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  decision_notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_committee_resolutions_number
ON administration_committee_resolutions (
  association_id,
  committee_id,
  resolution_number
);

CREATE INDEX IF NOT EXISTS idx_admin_committee_resolutions_committee
ON administration_committee_resolutions (
  association_id,
  committee_id
);

CREATE INDEX IF NOT EXISTS idx_admin_committee_resolutions_status
ON administration_committee_resolutions (
  association_id,
  status
);