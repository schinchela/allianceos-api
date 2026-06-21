CREATE TABLE IF NOT EXISTS hr_attendance_corrections (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  attendance_record_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,

  requested_attendance_date TEXT NOT NULL,
  requested_check_in_time TEXT,
  requested_check_out_time TEXT,
  requested_source TEXT DEFAULT 'MANUAL_CORRECTION',

  reason TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',

  requested_by TEXT,
  requested_at TEXT NOT NULL,

  approved_by TEXT,
  approved_at TEXT,
  rejection_reason TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_corrections_association
ON hr_attendance_corrections(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_corrections_employee
ON hr_attendance_corrections(employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_corrections_record
ON hr_attendance_corrections(attendance_record_id);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0045_hr_attendance_corrections',
  datetime('now')
);