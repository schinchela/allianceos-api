CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  membership_number TEXT UNIQUE,
  membership_category_id TEXT,

  company_name TEXT NOT NULL,
  trade_name TEXT,

  industry_category_id TEXT,
  industry_subcategory_id TEXT,
  industry_activity_id TEXT,

  incorporation_type TEXT,
  registration_number TEXT,
  gstin TEXT,
  pan TEXT,
  website TEXT,

  email TEXT,
  phone TEXT,

  turnover_amount REAL,
  employee_count INTEGER,

  joined_date TEXT,
  renewal_date TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (membership_category_id) REFERENCES membership_categories(id),
  FOREIGN KEY (industry_category_id) REFERENCES industry_categories(id),
  FOREIGN KEY (industry_subcategory_id) REFERENCES industry_subcategories(id),
  FOREIGN KEY (industry_activity_id) REFERENCES industry_activities(id)
);

CREATE INDEX IF NOT EXISTS idx_companies_association
ON companies(association_id);

CREATE INDEX IF NOT EXISTS idx_companies_name
ON companies(company_name);

CREATE INDEX IF NOT EXISTS idx_companies_status
ON companies(status);

CREATE INDEX IF NOT EXISTS idx_companies_membership_category
ON companies(membership_category_id);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0009_companies_core', datetime('now'));