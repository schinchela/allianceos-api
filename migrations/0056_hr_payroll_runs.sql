CREATE TABLE IF NOT EXISTS hr_payroll_runs (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  payroll_period_id TEXT NOT NULL,

  run_name TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  total_employees INTEGER NOT NULL DEFAULT 0,

  total_gross_salary REAL NOT NULL DEFAULT 0,
  total_earnings REAL NOT NULL DEFAULT 0,
  total_deductions REAL NOT NULL DEFAULT 0,
  total_net_salary REAL NOT NULL DEFAULT 0,

  generated_at TEXT,
  approved_at TEXT,
  approved_by TEXT,

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (payroll_period_id)
    REFERENCES hr_payroll_periods(id)
);

CREATE TABLE IF NOT EXISTS hr_payroll_run_details (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  payroll_run_id TEXT NOT NULL,
  payroll_period_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,

  salary_assignment_id TEXT,
  salary_structure_id TEXT,

  working_days REAL NOT NULL DEFAULT 0,
  present_days REAL NOT NULL DEFAULT 0,
  leave_days REAL NOT NULL DEFAULT 0,
  absent_days REAL NOT NULL DEFAULT 0,

  gross_salary REAL NOT NULL DEFAULT 0,
  total_earnings REAL NOT NULL DEFAULT 0,
  total_deductions REAL NOT NULL DEFAULT 0,
  net_salary REAL NOT NULL DEFAULT 0,

  payroll_status TEXT NOT NULL DEFAULT 'PENDING',

  generated_at TEXT,

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (payroll_run_id)
    REFERENCES hr_payroll_runs(id),

  FOREIGN KEY (payroll_period_id)
    REFERENCES hr_payroll_periods(id),

  FOREIGN KEY (employee_id)
    REFERENCES hr_employees(id)
);

CREATE TABLE IF NOT EXISTS hr_payroll_run_components (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  payroll_run_detail_id TEXT NOT NULL,

  salary_component_id TEXT NOT NULL,

  component_code TEXT NOT NULL,
  component_name TEXT NOT NULL,

  component_type TEXT NOT NULL,

  amount REAL NOT NULL DEFAULT 0,

  calculation_type TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (payroll_run_detail_id)
    REFERENCES hr_payroll_run_details(id),

  FOREIGN KEY (salary_component_id)
    REFERENCES hr_salary_components(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_runs_association
ON hr_payroll_runs (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_runs_period
ON hr_payroll_runs (
  association_id,
  payroll_period_id
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_runs_status
ON hr_payroll_runs (
  association_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_run_details_run
ON hr_payroll_run_details (
  payroll_run_id
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_run_details_employee
ON hr_payroll_run_details (
  employee_id
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_run_details_period
ON hr_payroll_run_details (
  payroll_period_id
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_run_components_detail
ON hr_payroll_run_components (
  payroll_run_detail_id
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_run_components_component
ON hr_payroll_run_components (
  salary_component_id
);