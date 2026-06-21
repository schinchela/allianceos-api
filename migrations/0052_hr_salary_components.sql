CREATE TABLE IF NOT EXISTS hr_salary_components (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  component_code TEXT NOT NULL,
  component_name TEXT NOT NULL,

  component_type TEXT NOT NULL,
  calculation_type TEXT NOT NULL DEFAULT 'FIXED',

  default_amount REAL NOT NULL DEFAULT 0,
  default_percentage REAL NOT NULL DEFAULT 0,

  formula_expression TEXT,

  taxable INTEGER NOT NULL DEFAULT 1,
  affects_gross_salary INTEGER NOT NULL DEFAULT 1,
  affects_net_salary INTEGER NOT NULL DEFAULT 1,
  is_statutory INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,

  sort_order INTEGER NOT NULL DEFAULT 0,

  description TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  UNIQUE (association_id, component_code)
);

CREATE INDEX IF NOT EXISTS idx_hr_salary_components_association
ON hr_salary_components (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_salary_components_type
ON hr_salary_components (association_id, component_type);

CREATE INDEX IF NOT EXISTS idx_hr_salary_components_active
ON hr_salary_components (association_id, is_active);