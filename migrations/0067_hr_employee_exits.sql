CREATE TABLE IF NOT EXISTS hr_employee_exits (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,

  exit_type TEXT NOT NULL,
  exit_reason TEXT,

  resignation_date TEXT,
  last_working_date TEXT,
  notice_period_days INTEGER DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  manager_clearance_status TEXT NOT NULL DEFAULT 'PENDING',
  hr_clearance_status TEXT NOT NULL DEFAULT 'PENDING',
  asset_clearance_status TEXT NOT NULL DEFAULT 'PENDING',
  document_clearance_status TEXT NOT NULL DEFAULT 'PENDING',
  payroll_clearance_status TEXT NOT NULL DEFAULT 'PENDING',

  exit_interview_notes TEXT,
  clearance_notes TEXT,

  approved_by TEXT,
  approved_at TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_employee_exits_association
ON hr_employee_exits (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_exits_employee
ON hr_employee_exits (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_exits_status
ON hr_employee_exits (association_id, status);