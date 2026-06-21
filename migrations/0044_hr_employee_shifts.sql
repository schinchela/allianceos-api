CREATE TABLE IF NOT EXISTS hr_employee_shifts (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,
  shift_id TEXT NOT NULL,

  effective_from TEXT NOT NULL,
  effective_to TEXT,

  is_primary INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_employee_shifts_association
ON hr_employee_shifts(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_shifts_employee
ON hr_employee_shifts(employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_shifts_shift
ON hr_employee_shifts(shift_id);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0044_hr_employee_shifts',
  datetime('now')
);