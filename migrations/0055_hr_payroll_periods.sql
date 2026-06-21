CREATE TABLE IF NOT EXISTS hr_payroll_periods (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  payroll_year INTEGER NOT NULL,
  payroll_month INTEGER NOT NULL,

  period_name TEXT NOT NULL,

  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,

  payroll_date TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  total_employees INTEGER NOT NULL DEFAULT 0,
  processed_employees INTEGER NOT NULL DEFAULT 0,

  total_gross_salary REAL NOT NULL DEFAULT 0,
  total_deductions REAL NOT NULL DEFAULT 0,
  total_net_salary REAL NOT NULL DEFAULT 0,

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  UNIQUE (
    association_id,
    payroll_year,
    payroll_month
  )
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_periods_association
ON hr_payroll_periods (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_periods_status
ON hr_payroll_periods (
  association_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_periods_year_month
ON hr_payroll_periods (
  association_id,
  payroll_year,
  payroll_month
);