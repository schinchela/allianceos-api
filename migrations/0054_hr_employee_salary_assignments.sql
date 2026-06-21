CREATE TABLE IF NOT EXISTS hr_employee_salary_assignments (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,
  salary_structure_id TEXT NOT NULL,

  effective_from TEXT NOT NULL,
  effective_to TEXT,

  monthly_ctc REAL NOT NULL DEFAULT 0,
  annual_ctc REAL NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (employee_id)
    REFERENCES hr_employees(id),

  FOREIGN KEY (salary_structure_id)
    REFERENCES hr_salary_structures(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_employee_salary_assignments_association
ON hr_employee_salary_assignments (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_salary_assignments_employee
ON hr_employee_salary_assignments (employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_salary_assignments_structure
ON hr_employee_salary_assignments (salary_structure_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_salary_assignments_active
ON hr_employee_salary_assignments (association_id, employee_id, status, effective_from);