CREATE TABLE IF NOT EXISTS administration_committees (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  committee_code TEXT NOT NULL,
  committee_name TEXT NOT NULL,
  committee_type TEXT NOT NULL DEFAULT 'STANDING',
  description TEXT,
  chairperson_user_id TEXT,
  vice_chairperson_user_id TEXT,
  secretary_user_id TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_committees_code
ON administration_committees (association_id, committee_code);

CREATE INDEX IF NOT EXISTS idx_admin_committees_association
ON administration_committees (association_id);

CREATE TABLE IF NOT EXISTS administration_committee_members (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  committee_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'MEMBER',
  voting_rights INTEGER NOT NULL DEFAULT 1,
  start_date TEXT,
  end_date TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_committee_members_committee
ON administration_committee_members (association_id, committee_id);

CREATE INDEX IF NOT EXISTS idx_admin_committee_members_user
ON administration_committee_members (association_id, user_id);