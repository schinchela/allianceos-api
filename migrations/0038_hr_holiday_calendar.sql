CREATE TABLE IF NOT EXISTS hr_holidays (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  holiday_name TEXT NOT NULL,
  holiday_date TEXT NOT NULL,
  holiday_type TEXT NOT NULL DEFAULT 'PUBLIC',

  description TEXT,
  is_optional INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_holidays_association
ON hr_holidays(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_holidays_date
ON hr_holidays(holiday_date);

INSERT OR IGNORE INTO hr_holidays (
  id,
  association_id,
  holiday_name,
  holiday_date,
  holiday_type,
  description,
  is_optional,
  is_active,
  created_at,
  updated_at
)
VALUES
('holiday_republic_day_2026','assoc_utkal_chamber','Republic Day','2026-01-26','PUBLIC','National holiday',0,1,datetime('now'),datetime('now')),
('holiday_independence_day_2026','assoc_utkal_chamber','Independence Day','2026-08-15','PUBLIC','National holiday',0,1,datetime('now'),datetime('now')),
('holiday_gandhi_jayanti_2026','assoc_utkal_chamber','Gandhi Jayanti','2026-10-02','PUBLIC','National holiday',0,1,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0038_hr_holiday_calendar',
  datetime('now')
);