CREATE TABLE IF NOT EXISTS hr_salary_structures (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  structure_code TEXT NOT NULL,
  structure_name TEXT NOT NULL,

  description TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  UNIQUE (association_id, structure_code)
);

CREATE TABLE IF NOT EXISTS hr_salary_structure_components (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  salary_structure_id TEXT NOT NULL,
  salary_component_id TEXT NOT NULL,

  calculation_type TEXT NOT NULL DEFAULT 'FIXED',

  amount REAL NOT NULL DEFAULT 0,
  percentage REAL NOT NULL DEFAULT 0,
  formula_expression TEXT,

  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (salary_structure_id)
    REFERENCES hr_salary_structures(id),

  FOREIGN KEY (salary_component_id)
    REFERENCES hr_salary_components(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_salary_structures_association
ON hr_salary_structures (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_salary_structures_status
ON hr_salary_structures (association_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_salary_structure_components_structure
ON hr_salary_structure_components (salary_structure_id);

CREATE INDEX IF NOT EXISTS idx_hr_salary_structure_components_component
ON hr_salary_structure_components (salary_component_id);