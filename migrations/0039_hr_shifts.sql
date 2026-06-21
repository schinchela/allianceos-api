CREATE TABLE IF NOT EXISTS hr_shifts (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  shift_code TEXT NOT NULL,
  shift_name TEXT NOT NULL,

  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,

  grace_minutes INTEGER NOT NULL DEFAULT 0,
  half_day_after_minutes INTEGER NOT NULL DEFAULT 240,
  full_day_minutes INTEGER NOT NULL DEFAULT 480,

  is_night_shift INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_shifts_association
ON hr_shifts(association_id);

INSERT OR IGNORE INTO hr_shifts (
  id,
  association_id,
  shift_code,
  shift_name,
  start_time,
  end_time,
  grace_minutes,
  half_day_after_minutes,
  full_day_minutes,
  is_night_shift,
  is_active,
  sort_order,
  created_at,
  updated_at
)
VALUES
(
  'shift_general',
  'assoc_utkal_chamber',
  'GENERAL',
  'General Shift',
  '09:30',
  '18:00',
  10,
  240,
  480,
  0,
  1,
  1,
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0039_hr_shifts',
  datetime('now')
);