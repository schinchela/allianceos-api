CREATE TABLE IF NOT EXISTS membership_applications (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  application_number TEXT NOT NULL UNIQUE,

  organization_name TEXT NOT NULL,
  trade_name TEXT,

  membership_category_id TEXT,
  incorporation_type TEXT,

  registration_number TEXT,
  gstin TEXT,
  pan TEXT,
  website TEXT,

  email TEXT,
  phone TEXT,

  turnover_amount REAL,
  employee_count INTEGER,

  address_line_1 TEXT,
  address_line_2 TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  postal_code TEXT,

  contact_person_name TEXT,
  contact_person_designation TEXT,
  contact_person_email TEXT,
  contact_person_phone TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  review_notes TEXT,
  approved_company_id TEXT,

  submitted_at TEXT,
  reviewed_at TEXT,
  approved_at TEXT,
  rejected_at TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (membership_category_id) REFERENCES membership_categories(id),
  FOREIGN KEY (approved_company_id) REFERENCES companies(id)
);

CREATE INDEX IF NOT EXISTS idx_membership_applications_association
ON membership_applications(association_id);

CREATE INDEX IF NOT EXISTS idx_membership_applications_status
ON membership_applications(status);

CREATE INDEX IF NOT EXISTS idx_membership_applications_category
ON membership_applications(membership_category_id);

CREATE INDEX IF NOT EXISTS idx_membership_applications_number
ON membership_applications(application_number);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0014_membership_applications', datetime('now'));