-- =========================================================
-- 0091_tenant_migration_center.sql
-- AllianceOS Tenant Migration Center
-- Safe additive migration only.
-- =========================================================

CREATE TABLE IF NOT EXISTS migration_catalog (
  id TEXT PRIMARY KEY,
  migration_key TEXT NOT NULL UNIQUE,
  migration_name TEXT NOT NULL,
  module_key TEXT NOT NULL DEFAULT 'core',
  version TEXT,
  checksum TEXT,
  file_name TEXT,
  description TEXT,
  is_required INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_migration_catalog_module
ON migration_catalog (module_key);

CREATE INDEX IF NOT EXISTS idx_migration_catalog_active
ON migration_catalog (is_active);

CREATE TABLE IF NOT EXISTS tenant_schema_snapshots (
  id TEXT PRIMARY KEY,
  association_id TEXT,
  database_scope TEXT NOT NULL DEFAULT 'ASSOCIATION',
  database_name TEXT,
  snapshot_json TEXT NOT NULL,
  captured_by_user_id TEXT,
  captured_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenant_schema_snapshots_assoc
ON tenant_schema_snapshots (association_id);

CREATE INDEX IF NOT EXISTS idx_tenant_schema_snapshots_captured
ON tenant_schema_snapshots (captured_at);

CREATE TABLE IF NOT EXISTS tenant_migration_history (
  id TEXT PRIMARY KEY,
  association_id TEXT,
  migration_key TEXT NOT NULL,
  migration_name TEXT,
  module_key TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  started_at TEXT,
  completed_at TEXT,
  executed_by_user_id TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenant_migration_history_assoc
ON tenant_migration_history (association_id);

CREATE INDEX IF NOT EXISTS idx_tenant_migration_history_key
ON tenant_migration_history (migration_key);

CREATE INDEX IF NOT EXISTS idx_tenant_migration_history_status
ON tenant_migration_history (status);

CREATE TABLE IF NOT EXISTS tenant_repair_history (
  id TEXT PRIMARY KEY,
  association_id TEXT,
  database_doctor_run_id TEXT,
  repair_type TEXT NOT NULL,
  repair_summary TEXT,
  repair_details_json TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  executed_by_user_id TEXT,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenant_repair_history_assoc
ON tenant_repair_history (association_id);

CREATE INDEX IF NOT EXISTS idx_tenant_repair_history_status
ON tenant_repair_history (status);

CREATE INDEX IF NOT EXISTS idx_tenant_repair_history_doctor
ON tenant_repair_history (database_doctor_run_id);

INSERT OR IGNORE INTO permissions (
  id,
  permission_key,
  permission_name,
  module_key,
  created_at
)
VALUES
  (
    'perm_tenant_migration_view',
    'tenant_migration.view',
    'View Tenant Migration Center',
    'core',
    CURRENT_TIMESTAMP
  ),
  (
    'perm_tenant_migration_repair',
    'tenant_migration.repair',
    'Run Tenant Migration Repair',
    'core',
    CURRENT_TIMESTAMP
  );

INSERT OR IGNORE INTO role_permissions (
  id,
  role_id,
  permission_key,
  created_at
)
VALUES
  (
    'rp_super_tenant_migration_view',
    'role_super_admin',
    'tenant_migration.view',
    CURRENT_TIMESTAMP
  ),
  (
    'rp_super_tenant_migration_repair',
    'role_super_admin',
    'tenant_migration.repair',
    CURRENT_TIMESTAMP
  );