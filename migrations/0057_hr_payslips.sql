CREATE TABLE IF NOT EXISTS hr_payslips (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  payroll_run_id TEXT NOT NULL,
  payroll_run_detail_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,

  payroll_year INTEGER NOT NULL,
  payroll_month INTEGER NOT NULL,
  period_name TEXT NOT NULL,

  gross_salary REAL NOT NULL DEFAULT 0,
  total_earnings REAL NOT NULL DEFAULT 0,
  total_deductions REAL NOT NULL DEFAULT 0,
  net_salary REAL NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'GENERATED',

  generated_at TEXT NOT NULL,
  emailed_at TEXT,
  downloaded_at TEXT,

  pdf_file_url TEXT,

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (payroll_run_id)
    REFERENCES hr_payroll_runs(id),

  FOREIGN KEY (payroll_run_detail_id)
    REFERENCES hr_payroll_run_details(id),

  FOREIGN KEY (employee_id)
    REFERENCES hr_employees(id),

  UNIQUE (
    association_id,
    payroll_run_detail_id
  )
);

CREATE INDEX IF NOT EXISTS idx_hr_payslips_association
ON hr_payslips (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_payslips_run
ON hr_payslips (payroll_run_id);

CREATE INDEX IF NOT EXISTS idx_hr_payslips_employee
ON hr_payslips (employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_payslips_period
ON hr_payslips (
  association_id,
  payroll_year,
  payroll_month
);

CREATE INDEX IF NOT EXISTS idx_hr_payslips_status
ON hr_payslips (
  association_id,
  status
);