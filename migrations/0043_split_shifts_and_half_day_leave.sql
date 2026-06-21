ALTER TABLE hr_shifts
ADD COLUMN shift_type TEXT NOT NULL DEFAULT 'STANDARD';

CREATE TABLE IF NOT EXISTS hr_shift_sessions (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  shift_id TEXT NOT NULL,

  session_number INTEGER NOT NULL DEFAULT 1,
  session_name TEXT,

  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_shift_sessions_association
ON hr_shift_sessions(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_shift_sessions_shift
ON hr_shift_sessions(shift_id);

INSERT OR IGNORE INTO hr_shift_sessions (
  id,
  association_id,
  shift_id,
  session_number,
  session_name,
  start_time,
  end_time,
  is_active,
  created_at,
  updated_at
)
SELECT
  'session_' || id || '_1',
  association_id,
  id,
  1,
  'Main Session',
  start_time,
  end_time,
  1,
  datetime('now'),
  datetime('now')
FROM hr_shifts;

ALTER TABLE hr_leave_requests
ADD COLUMN leave_duration_type TEXT NOT NULL DEFAULT 'FULL_DAY';

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0043_split_shifts_and_half_day_leave',
  datetime('now')
);