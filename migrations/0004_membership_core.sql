CREATE TABLE IF NOT EXISTS member_organizations (
  id TEXT PRIMARY KEY,
  membership_number TEXT UNIQUE,

  membership_category_id TEXT NOT NULL,

  organization_name TEXT NOT NULL,
  trade_name TEXT,

  industry_category_id TEXT,
  industry_subcategory_id TEXT,
  industry_activity_id TEXT,

  incorporation_type TEXT,
  registration_number TEXT,
  gstin TEXT,
  pan TEXT,
  website TEXT,

  turnover_amount REAL,
  employee_count INTEGER,

  membership_start_date TEXT,
  membership_end_date TEXT,

  entrance_fee REAL DEFAULT 0,
  annual_subscription REAL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (membership_category_id)
    REFERENCES membership_categories(id),

  FOREIGN KEY (industry_category_id)
    REFERENCES industry_categories(id),

  FOREIGN KEY (industry_subcategory_id)
    REFERENCES industry_subcategories(id),

  FOREIGN KEY (industry_activity_id)
    REFERENCES industry_activities(id)
);

CREATE TABLE IF NOT EXISTS member_contacts (
  id TEXT PRIMARY KEY,

  organization_id TEXT NOT NULL,

  contact_type TEXT NOT NULL,

  first_name TEXT NOT NULL,
  last_name TEXT,

  designation TEXT,

  email TEXT,
  mobile TEXT,
  phone TEXT,

  is_primary INTEGER NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (organization_id)
    REFERENCES member_organizations(id)
);

CREATE TABLE IF NOT EXISTS member_experts (
  id TEXT PRIMARY KEY,

  organization_id TEXT NOT NULL,

  first_name TEXT NOT NULL,
  last_name TEXT,

  designation TEXT,
  expertise_area TEXT,

  email TEXT,
  mobile TEXT,

  start_date TEXT,
  end_date TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (organization_id)
    REFERENCES member_organizations(id)
);

CREATE TABLE IF NOT EXISTS member_communications (
  id TEXT PRIMARY KEY,

  organization_id TEXT,

  communication_type TEXT NOT NULL,

  subject TEXT,
  message TEXT,

  sent_to TEXT,

  sent_at TEXT,

  status TEXT,

  created_by TEXT,

  created_at TEXT NOT NULL,

  FOREIGN KEY (organization_id)
    REFERENCES member_organizations(id)
);

CREATE TABLE IF NOT EXISTS member_saved_segments (
  id TEXT PRIMARY KEY,

  segment_name TEXT NOT NULL,

  filters_json TEXT NOT NULL,

  is_shared INTEGER NOT NULL DEFAULT 0,

  created_by TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_member_org_name
ON member_organizations(organization_name);

CREATE INDEX IF NOT EXISTS idx_member_org_status
ON member_organizations(status);

CREATE INDEX IF NOT EXISTS idx_member_org_category
ON member_organizations(membership_category_id);

CREATE INDEX IF NOT EXISTS idx_member_contacts_org
ON member_contacts(organization_id);

CREATE INDEX IF NOT EXISTS idx_member_experts_org
ON member_experts(organization_id);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0004_membership_core', datetime('now'));