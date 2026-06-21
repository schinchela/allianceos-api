CREATE TABLE IF NOT EXISTS hr_assets (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  asset_code TEXT NOT NULL,
  asset_name TEXT NOT NULL,
  asset_type TEXT NOT NULL,

  brand TEXT,
  model TEXT,
  serial_number TEXT,

  purchase_date TEXT,
  purchase_cost REAL,
  warranty_expiry_date TEXT,

  condition_status TEXT NOT NULL DEFAULT 'GOOD',
  ownership_status TEXT NOT NULL DEFAULT 'OWNED',

  location TEXT,
  notes TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  UNIQUE (association_id, asset_code)
);

CREATE TABLE IF NOT EXISTS hr_employee_assets (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,
  asset_id TEXT NOT NULL,

  assigned_date TEXT NOT NULL,
  expected_return_date TEXT,
  returned_date TEXT,

  assignment_status TEXT NOT NULL DEFAULT 'ASSIGNED',

  issue_condition TEXT,
  return_condition TEXT,

  issue_notes TEXT,
  return_notes TEXT,

  assigned_by TEXT,
  returned_to TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (employee_id)
    REFERENCES hr_employees(id),

  FOREIGN KEY (asset_id)
    REFERENCES hr_assets(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_assets_association
ON hr_assets (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_assets_type
ON hr_assets (association_id, asset_type);

CREATE INDEX IF NOT EXISTS idx_hr_assets_status
ON hr_assets (association_id, is_active);

CREATE INDEX IF NOT EXISTS idx_hr_employee_assets_association
ON hr_employee_assets (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_assets_employee
ON hr_employee_assets (employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_assets_asset
ON hr_employee_assets (asset_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_assets_status
ON hr_employee_assets (association_id, assignment_status);