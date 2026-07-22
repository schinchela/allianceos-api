CREATE TABLE IF NOT EXISTS platform_backup_settings (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  backup_frequency_hours INTEGER NOT NULL DEFAULT 24,
  retention_days INTEGER NOT NULL DEFAULT 30,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  last_backup_at TEXT,
  next_backup_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS platform_backup_runs (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  backup_type TEXT NOT NULL,
  status TEXT NOT NULL,
  storage_key TEXT,
  file_name TEXT,
  file_size INTEGER,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  error_message TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS platform_restore_runs (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  backup_run_id TEXT NOT NULL,
  safety_backup_run_id TEXT,
  status TEXT NOT NULL,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  error_message TEXT,
  restored_by TEXT,
  confirmation_text TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_platform_backup_settings_assoc
ON platform_backup_settings (association_id);

CREATE INDEX IF NOT EXISTS idx_platform_backup_runs_assoc
ON platform_backup_runs (association_id, created_at);

CREATE INDEX IF NOT EXISTS idx_platform_restore_runs_assoc
ON platform_restore_runs (association_id, created_at);