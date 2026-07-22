-- =========================================================
-- 0093_system_monitoring_center.sql
-- AllianceOS System Monitoring Center
-- Safe additive migration only.
-- =========================================================

CREATE TABLE IF NOT EXISTS system_health_checks (
  id TEXT PRIMARY KEY,
  check_key TEXT NOT NULL UNIQUE,
  check_name TEXT NOT NULL,
  check_group TEXT NOT NULL DEFAULT 'SYSTEM',
  status TEXT NOT NULL DEFAULT 'UNKNOWN',
  severity TEXT NOT NULL DEFAULT 'INFO',
  message TEXT,
  last_checked_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_system_health_checks_group
ON system_health_checks (check_group);

CREATE INDEX IF NOT EXISTS idx_system_health_checks_status
ON system_health_checks (status);

CREATE TABLE IF NOT EXISTS system_monitoring_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  event_group TEXT NOT NULL DEFAULT 'SYSTEM',
  severity TEXT NOT NULL DEFAULT 'INFO',
  status TEXT NOT NULL DEFAULT 'OPEN',
  title TEXT NOT NULL,
  message TEXT,
  source TEXT,
  association_id TEXT,
  resolved_at TEXT,
  resolved_by_user_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_system_monitoring_events_group
ON system_monitoring_events (event_group);

CREATE INDEX IF NOT EXISTS idx_system_monitoring_events_status
ON system_monitoring_events (status);

CREATE INDEX IF NOT EXISTS idx_system_monitoring_events_severity
ON system_monitoring_events (severity);

CREATE TABLE IF NOT EXISTS system_job_runs (
  id TEXT PRIMARY KEY,
  job_key TEXT NOT NULL,
  job_name TEXT NOT NULL,
  job_group TEXT NOT NULL DEFAULT 'SYSTEM',
  status TEXT NOT NULL DEFAULT 'STARTED',
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  duration_ms INTEGER,
  total_records INTEGER NOT NULL DEFAULT 0,
  success_records INTEGER NOT NULL DEFAULT 0,
  failed_records INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_system_job_runs_job
ON system_job_runs (job_key);

CREATE INDEX IF NOT EXISTS idx_system_job_runs_status
ON system_job_runs (status);

CREATE INDEX IF NOT EXISTS idx_system_job_runs_started
ON system_job_runs (started_at);

INSERT OR IGNORE INTO system_health_checks (
  id,
  check_key,
  check_name,
  check_group,
  status,
  severity,
  message,
  is_active
)
VALUES
  (
    'health_platform_db',
    'PLATFORM_DB',
    'Platform Database',
    'DATABASE',
    'OK',
    'INFO',
    'Platform database reachable.',
    1
  ),
  (
    'health_access_matrix',
    'ACCESS_MATRIX',
    'Access Matrix',
    'SECURITY',
    'OK',
    'INFO',
    'Access matrix tables available.',
    1
  ),
  (
    'health_database_doctor',
    'DATABASE_DOCTOR',
    'Database Doctor',
    'DATABASE',
    'OK',
    'INFO',
    'Database Doctor is available.',
    1
  ),
  (
    'health_tenant_migration',
    'TENANT_MIGRATION',
    'Tenant Migration Center',
    'DATABASE',
    'OK',
    'INFO',
    'Tenant Migration Center is available.',
    1
  ),
  (
    'health_subscription_center',
    'SUBSCRIPTION_CENTER',
    'Subscription Center',
    'COMMERCIAL',
    'OK',
    'INFO',
    'Subscription Center is available.',
    1
  );

INSERT OR IGNORE INTO permissions (
  id,
  permission_key,
  permission_name,
  module_key,
  created_at
)
VALUES
  (
    'perm_system_monitoring_view',
    'system_monitoring.view',
    'View System Monitoring Center',
    'core',
    CURRENT_TIMESTAMP
  ),
  (
    'perm_system_monitoring_manage',
    'system_monitoring.manage',
    'Manage System Monitoring Center',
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
    'rp_super_system_monitoring_view',
    'role_super_admin',
    'system_monitoring.view',
    CURRENT_TIMESTAMP
  ),
  (
    'rp_super_system_monitoring_manage',
    'role_super_admin',
    'system_monitoring.manage',
    CURRENT_TIMESTAMP
  );