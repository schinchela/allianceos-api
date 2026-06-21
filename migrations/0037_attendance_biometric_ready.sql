ALTER TABLE hr_attendance_records
ADD COLUMN working_hours REAL;

ALTER TABLE hr_attendance_records
ADD COLUMN late_minutes INTEGER DEFAULT 0;

ALTER TABLE hr_attendance_records
ADD COLUMN device_name TEXT;

ALTER TABLE hr_attendance_records
ADD COLUMN external_log_id TEXT;

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0037_attendance_biometric_ready',
  datetime('now')
);