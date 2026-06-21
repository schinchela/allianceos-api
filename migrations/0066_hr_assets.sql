CREATE TABLE IF NOT EXISTS hr_assets (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  asset_code TEXT NOT NULL,
  asset_name TEXT NOT NULL,
  asset_type TEXT NOT NULL,

  serial_number TEXT,
  manufacturer TEXT,
  model_number TEXT,

  purchase_date TEXT,
  purchase_value REAL,

  status TEXT NOT NULL DEFAULT 'AVAILABLE',
  notes TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_asset_assignments (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  asset_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,

  assigned_date TEXT NOT NULL,
  returned_date TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',
  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_assets_association
ON hr_assets (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_assets_status
ON hr_assets (association_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_assets_type
ON hr_assets (association_id, asset_type);

CREATE INDEX IF NOT EXISTS idx_hr_asset_assignments_association
ON hr_asset_assignments (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_asset_assignments_asset
ON hr_asset_assignments (association_id, asset_id);

CREATE INDEX IF NOT EXISTS idx_hr_asset_assignments_employee
ON hr_asset_assignments (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_asset_assignments_status
ON hr_asset_assignments (association_id, status);