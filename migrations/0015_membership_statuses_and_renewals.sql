CREATE TABLE IF NOT EXISTS membership_settings (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL UNIQUE,

  grace_period_days INTEGER NOT NULL DEFAULT 60,
  auto_inactivate_enabled INTEGER NOT NULL DEFAULT 1,
  renewal_cycle TEXT NOT NULL DEFAULT 'ANNUAL',

  reminder_90_days INTEGER NOT NULL DEFAULT 1,
  reminder_60_days INTEGER NOT NULL DEFAULT 1,
  reminder_30_days INTEGER NOT NULL DEFAULT 1,
  reminder_7_days INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id)
);

CREATE TABLE IF NOT EXISTS membership_renewals (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  company_id TEXT NOT NULL,

  renewal_year TEXT,
  due_date TEXT NOT NULL,
  paid_date TEXT,

  amount_due REAL NOT NULL DEFAULT 0,
  amount_paid REAL NOT NULL DEFAULT 0,

  payment_reference TEXT,
  payment_mode TEXT,

  status TEXT NOT NULL DEFAULT 'DUE',
  notes TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

CREATE TABLE IF NOT EXISTS membership_status_history (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  company_id TEXT NOT NULL,

  old_status TEXT,
  new_status TEXT NOT NULL,

  reason TEXT,
  changed_by_user_id TEXT,
  change_source TEXT NOT NULL DEFAULT 'MANUAL',

  created_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_membership_renewals_association
ON membership_renewals(association_id);

CREATE INDEX IF NOT EXISTS idx_membership_renewals_company
ON membership_renewals(company_id);

CREATE INDEX IF NOT EXISTS idx_membership_renewals_status
ON membership_renewals(status);

CREATE INDEX IF NOT EXISTS idx_membership_renewals_due_date
ON membership_renewals(due_date);

CREATE INDEX IF NOT EXISTS idx_membership_status_history_company
ON membership_status_history(company_id);

INSERT OR IGNORE INTO membership_settings
(
  id,
  association_id,
  grace_period_days,
  auto_inactivate_enabled,
  renewal_cycle,
  reminder_90_days,
  reminder_60_days,
  reminder_30_days,
  reminder_7_days,
  created_at,
  updated_at
)
VALUES
(
  'mset_utkal_chamber',
  'assoc_utkal_chamber',
  60,
  1,
  'ANNUAL',
  1,
  1,
  1,
  1,
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0015_membership_statuses_and_renewals', datetime('now'));