-- =========================================================
-- 0090_platform_access_and_database_doctor.sql
-- AllianceOS Platform Access Matrix + Database Doctor
-- Safe additive migration only. No destructive changes.
-- =========================================================

-- =========================================================
-- USER MODULE ACCESS
-- Controls which operational ERP modules a user can see/use.
-- =========================================================

CREATE TABLE IF NOT EXISTS user_module_access (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,
  user_id TEXT NOT NULL,

  module_key TEXT NOT NULL,

  can_view INTEGER NOT NULL DEFAULT 1,
  can_manage INTEGER NOT NULL DEFAULT 0,

  granted_by_user_id TEXT,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE (association_id, user_id, module_key)
);

CREATE INDEX IF NOT EXISTS idx_user_module_access_assoc
ON user_module_access (association_id);

CREATE INDEX IF NOT EXISTS idx_user_module_access_user
ON user_module_access (association_id, user_id);

CREATE INDEX IF NOT EXISTS idx_user_module_access_module
ON user_module_access (association_id, module_key);

-- =========================================================
-- USER GOVERNANCE ACCESS
-- Controls governance domain access: HR, Membership, Finance, etc.
-- =========================================================

CREATE TABLE IF NOT EXISTS user_governance_access (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,
  user_id TEXT NOT NULL,

  governance_domain TEXT NOT NULL,
  -- Examples: HRM, MEMBERSHIP, FINANCE, ADMINISTRATION, EVENTS

  can_view_tasks INTEGER NOT NULL DEFAULT 1,
  can_approve INTEGER NOT NULL DEFAULT 0,
  can_reject INTEGER NOT NULL DEFAULT 0,
  can_escalate INTEGER NOT NULL DEFAULT 0,

  granted_by_user_id TEXT,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE (association_id, user_id, governance_domain)
);

CREATE INDEX IF NOT EXISTS idx_user_governance_access_assoc
ON user_governance_access (association_id);

CREATE INDEX IF NOT EXISTS idx_user_governance_access_user
ON user_governance_access (association_id, user_id);

CREATE INDEX IF NOT EXISTS idx_user_governance_access_domain
ON user_governance_access (association_id, governance_domain);

-- =========================================================
-- USER ADMIN FUNCTION ACCESS
-- Controls which Administration/Governance tools user can access.
-- =========================================================

CREATE TABLE IF NOT EXISTS user_admin_function_access (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,
  user_id TEXT NOT NULL,

  function_key TEXT NOT NULL,
  -- Examples:
  -- MY_TASKS
  -- APPROVAL_CENTER
  -- WORKFLOW_DESIGNER
  -- DELEGATION_MATRIX
  -- ESCALATION_ENGINE
  -- AUDIT_CENTER
  -- ADMIN_SETTINGS

  can_access INTEGER NOT NULL DEFAULT 1,
  can_configure INTEGER NOT NULL DEFAULT 0,

  granted_by_user_id TEXT,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE (association_id, user_id, function_key)
);

CREATE INDEX IF NOT EXISTS idx_user_admin_function_access_assoc
ON user_admin_function_access (association_id);

CREATE INDEX IF NOT EXISTS idx_user_admin_function_access_user
ON user_admin_function_access (association_id, user_id);

CREATE INDEX IF NOT EXISTS idx_user_admin_function_access_function
ON user_admin_function_access (association_id, function_key);

-- =========================================================
-- DATABASE DOCTOR RUNS
-- Stores every database inspection / repair run.
-- =========================================================

CREATE TABLE IF NOT EXISTS database_doctor_runs (
  id TEXT PRIMARY KEY,

  association_id TEXT,
  database_scope TEXT NOT NULL DEFAULT 'ASSOCIATION',
  -- PLATFORM / ASSOCIATION / MODULE

  database_name TEXT,
  run_type TEXT NOT NULL DEFAULT 'INSPECT',
  -- INSPECT / REPAIR / SEED / FULL

  status TEXT NOT NULL DEFAULT 'STARTED',
  -- STARTED / COMPLETED / FAILED / PARTIAL

  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,

  started_by_user_id TEXT,

  total_findings INTEGER NOT NULL DEFAULT 0,
  total_repairs INTEGER NOT NULL DEFAULT 0,
  total_errors INTEGER NOT NULL DEFAULT 0,

  summary TEXT,
  error_message TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_database_doctor_runs_assoc
ON database_doctor_runs (association_id);

CREATE INDEX IF NOT EXISTS idx_database_doctor_runs_scope
ON database_doctor_runs (database_scope);

CREATE INDEX IF NOT EXISTS idx_database_doctor_runs_status
ON database_doctor_runs (status);

CREATE INDEX IF NOT EXISTS idx_database_doctor_runs_started
ON database_doctor_runs (started_at);

-- =========================================================
-- DATABASE DOCTOR FINDINGS
-- Missing tables, columns, indexes, seed records, etc.
-- =========================================================

CREATE TABLE IF NOT EXISTS database_doctor_findings (
  id TEXT PRIMARY KEY,

  run_id TEXT NOT NULL,

  association_id TEXT,

  severity TEXT NOT NULL DEFAULT 'INFO',
  -- INFO / WARNING / ERROR / CRITICAL

  finding_type TEXT NOT NULL,
  -- MISSING_TABLE / MISSING_COLUMN / MISSING_INDEX / MISSING_SEED
  -- INVALID_SCHEMA / MIGRATION_GAP / UNSAFE_DIFFERENCE

  object_type TEXT NOT NULL,
  -- TABLE / COLUMN / INDEX / SEED / MIGRATION / DATABASE

  object_name TEXT NOT NULL,
  parent_object_name TEXT,

  expected_definition TEXT,
  actual_definition TEXT,

  repair_available INTEGER NOT NULL DEFAULT 0,
  repair_status TEXT NOT NULL DEFAULT 'NOT_ATTEMPTED',
  -- NOT_ATTEMPTED / REPAIRED / FAILED / SKIPPED

  message TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (run_id)
    REFERENCES database_doctor_runs(id)
);

CREATE INDEX IF NOT EXISTS idx_database_doctor_findings_run
ON database_doctor_findings (run_id);

CREATE INDEX IF NOT EXISTS idx_database_doctor_findings_assoc
ON database_doctor_findings (association_id);

CREATE INDEX IF NOT EXISTS idx_database_doctor_findings_type
ON database_doctor_findings (finding_type);

CREATE INDEX IF NOT EXISTS idx_database_doctor_findings_repair
ON database_doctor_findings (repair_status);

-- =========================================================
-- DATABASE DOCTOR REPAIRS
-- Stores repair statements attempted/applied by the doctor.
-- =========================================================

CREATE TABLE IF NOT EXISTS database_doctor_repairs (
  id TEXT PRIMARY KEY,

  run_id TEXT NOT NULL,
  finding_id TEXT,

  association_id TEXT,

  repair_type TEXT NOT NULL,
  -- CREATE_TABLE / ADD_COLUMN / CREATE_INDEX / INSERT_SEED

  object_name TEXT NOT NULL,

  sql_statement TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'PENDING',
  -- PENDING / APPLIED / FAILED / SKIPPED

  executed_at TEXT,
  error_message TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (run_id)
    REFERENCES database_doctor_runs(id),

  FOREIGN KEY (finding_id)
    REFERENCES database_doctor_findings(id)
);

CREATE INDEX IF NOT EXISTS idx_database_doctor_repairs_run
ON database_doctor_repairs (run_id);

CREATE INDEX IF NOT EXISTS idx_database_doctor_repairs_finding
ON database_doctor_repairs (finding_id);

CREATE INDEX IF NOT EXISTS idx_database_doctor_repairs_status
ON database_doctor_repairs (status);

-- =========================================================
-- SEED PLATFORM ACCESS PERMISSIONS
-- Existing RBAC can protect the new platform tools.
-- =========================================================

INSERT OR IGNORE INTO permissions (
  id,
  permission_key,
  permission_name,
  module_key,
  created_at
)
VALUES
  (
    'perm_access_matrix_manage',
    'access_matrix.manage',
    'Manage Access Matrix',
    'core',
    CURRENT_TIMESTAMP
  ),
  (
    'perm_database_doctor_view',
    'database_doctor.view',
    'View Database Doctor',
    'core',
    CURRENT_TIMESTAMP
  ),
  (
    'perm_database_doctor_repair',
    'database_doctor.repair',
    'Run Database Doctor Repairs',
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
    'rp_super_access_matrix_manage',
    'role_super_admin',
    'access_matrix.manage',
    CURRENT_TIMESTAMP
  ),
  (
    'rp_super_database_doctor_view',
    'role_super_admin',
    'database_doctor.view',
    CURRENT_TIMESTAMP
  ),
  (
    'rp_super_database_doctor_repair',
    'role_super_admin',
    'database_doctor.repair',
    CURRENT_TIMESTAMP
  );