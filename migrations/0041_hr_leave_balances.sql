CREATE TABLE IF NOT EXISTS hr_leave_balances (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,
  leave_type_id TEXT NOT NULL,

  year INTEGER NOT NULL,

  opening_balance REAL NOT NULL DEFAULT 0,
  allocated_days REAL NOT NULL DEFAULT 0,
  used_days REAL NOT NULL DEFAULT 0,
  pending_days REAL NOT NULL DEFAULT 0,
  adjusted_days REAL NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_leave_balances_association
ON hr_leave_balances(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_leave_balances_employee
ON hr_leave_balances(employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_leave_balances_leave_type
ON hr_leave_balances(leave_type_id);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0041_hr_leave_balances',
  datetime('now')
);