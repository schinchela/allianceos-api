CREATE TABLE IF NOT EXISTS renewal_rules (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  category_id TEXT,
  category_name TEXT NOT NULL,

  renewal_frequency_months INTEGER NOT NULL DEFAULT 12,
  grace_period_days INTEGER NOT NULL DEFAULT 30,

  reminder_1_days_before INTEGER NOT NULL DEFAULT 90,
  reminder_2_days_before INTEGER NOT NULL DEFAULT 30,
  reminder_3_days_before INTEGER NOT NULL DEFAULT 7,

  late_fee_amount REAL NOT NULL DEFAULT 0,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_renewal_rules_association
ON renewal_rules(association_id);

INSERT OR IGNORE INTO renewal_rules (
  id,
  association_id,
  category_name,
  renewal_frequency_months,
  grace_period_days,
  reminder_1_days_before,
  reminder_2_days_before,
  reminder_3_days_before,
  late_fee_amount,
  is_active,
  created_at,
  updated_at
)
VALUES
(
  'rule_corporate',
  'assoc_utkal_chamber',
  'Corporate',
  12,
  30,
  90,
  30,
  7,
  0,
  1,
  datetime('now'),
  datetime('now')
),
(
  'rule_msme',
  'assoc_utkal_chamber',
  'MSME',
  12,
  30,
  90,
  30,
  7,
  0,
  1,
  datetime('now'),
  datetime('now')
),
(
  'rule_associate',
  'assoc_utkal_chamber',
  'Associate',
  12,
  30,
  90,
  30,
  7,
  0,
  1,
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0032_renewal_rules',
  datetime('now')
);