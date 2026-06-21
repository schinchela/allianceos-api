CREATE TABLE IF NOT EXISTS hr_attendance_rules (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  rule_code TEXT NOT NULL,
  rule_name TEXT NOT NULL,

  default_shift_id TEXT,

  mark_absent_if_no_checkin INTEGER NOT NULL DEFAULT 1,
  auto_half_day_enabled INTEGER NOT NULL DEFAULT 1,
  auto_late_enabled INTEGER NOT NULL DEFAULT 1,

  allow_manual_correction INTEGER NOT NULL DEFAULT 1,
  correction_requires_approval INTEGER NOT NULL DEFAULT 1,

  weekly_off_days TEXT DEFAULT 'SUNDAY',

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_rules_association
ON hr_attendance_rules(association_id);

INSERT OR IGNORE INTO hr_attendance_rules (
  id,
  association_id,
  rule_code,
  rule_name,
  default_shift_id,
  mark_absent_if_no_checkin,
  auto_half_day_enabled,
  auto_late_enabled,
  allow_manual_correction,
  correction_requires_approval,
  weekly_off_days,
  is_active,
  created_at,
  updated_at
)
VALUES (
  'attendance_rule_default',
  'assoc_utkal_chamber',
  'DEFAULT',
  'Default Attendance Rule',
  'shift_general',
  1,
  1,
  1,
  1,
  1,
  'SUNDAY',
  1,
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0042_hr_attendance_rules',
  datetime('now')
);