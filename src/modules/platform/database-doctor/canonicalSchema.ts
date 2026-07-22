export type CanonicalColumn = {
  name: string;
  definition: string;
};

export type CanonicalIndex = {
  name: string;
  tableName: string;
  sql: string;
};

export type CanonicalTable = {
  name: string;
  createSql: string;
  columns: CanonicalColumn[];
  indexes?: CanonicalIndex[];
};

export const PLATFORM_ACCESS_CANONICAL_TABLES: CanonicalTable[] = [
  {
    name: "user_module_access",
    createSql: `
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
      )
    `,
    columns: [
      { name: "id", definition: "TEXT PRIMARY KEY" },
      { name: "association_id", definition: "TEXT NOT NULL" },
      { name: "user_id", definition: "TEXT NOT NULL" },
      { name: "module_key", definition: "TEXT NOT NULL" },
      { name: "can_view", definition: "INTEGER NOT NULL DEFAULT 1" },
      { name: "can_manage", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "granted_by_user_id", definition: "TEXT" },
      { name: "granted_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "is_active", definition: "INTEGER NOT NULL DEFAULT 1" },
      { name: "created_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "updated_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
    ],
    indexes: [
      {
        name: "idx_user_module_access_assoc",
        tableName: "user_module_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_module_access_assoc ON user_module_access (association_id)",
      },
      {
        name: "idx_user_module_access_user",
        tableName: "user_module_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_module_access_user ON user_module_access (association_id, user_id)",
      },
      {
        name: "idx_user_module_access_module",
        tableName: "user_module_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_module_access_module ON user_module_access (association_id, module_key)",
      },
    ],
  },

  {
    name: "user_governance_access",
    createSql: `
      CREATE TABLE IF NOT EXISTS user_governance_access (
        id TEXT PRIMARY KEY,
        association_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        governance_domain TEXT NOT NULL,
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
      )
    `,
    columns: [
      { name: "id", definition: "TEXT PRIMARY KEY" },
      { name: "association_id", definition: "TEXT NOT NULL" },
      { name: "user_id", definition: "TEXT NOT NULL" },
      { name: "governance_domain", definition: "TEXT NOT NULL" },
      { name: "can_view_tasks", definition: "INTEGER NOT NULL DEFAULT 1" },
      { name: "can_approve", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "can_reject", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "can_escalate", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "granted_by_user_id", definition: "TEXT" },
      { name: "granted_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "is_active", definition: "INTEGER NOT NULL DEFAULT 1" },
      { name: "created_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "updated_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
    ],
    indexes: [
      {
        name: "idx_user_governance_access_assoc",
        tableName: "user_governance_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_governance_access_assoc ON user_governance_access (association_id)",
      },
      {
        name: "idx_user_governance_access_user",
        tableName: "user_governance_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_governance_access_user ON user_governance_access (association_id, user_id)",
      },
      {
        name: "idx_user_governance_access_domain",
        tableName: "user_governance_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_governance_access_domain ON user_governance_access (association_id, governance_domain)",
      },
    ],
  },

  {
    name: "user_admin_function_access",
    createSql: `
      CREATE TABLE IF NOT EXISTS user_admin_function_access (
        id TEXT PRIMARY KEY,
        association_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        function_key TEXT NOT NULL,
        can_access INTEGER NOT NULL DEFAULT 1,
        can_configure INTEGER NOT NULL DEFAULT 0,
        granted_by_user_id TEXT,
        granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (association_id, user_id, function_key)
      )
    `,
    columns: [
      { name: "id", definition: "TEXT PRIMARY KEY" },
      { name: "association_id", definition: "TEXT NOT NULL" },
      { name: "user_id", definition: "TEXT NOT NULL" },
      { name: "function_key", definition: "TEXT NOT NULL" },
      { name: "can_access", definition: "INTEGER NOT NULL DEFAULT 1" },
      { name: "can_configure", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "granted_by_user_id", definition: "TEXT" },
      { name: "granted_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "is_active", definition: "INTEGER NOT NULL DEFAULT 1" },
      { name: "created_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "updated_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
    ],
    indexes: [
      {
        name: "idx_user_admin_function_access_assoc",
        tableName: "user_admin_function_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_admin_function_access_assoc ON user_admin_function_access (association_id)",
      },
      {
        name: "idx_user_admin_function_access_user",
        tableName: "user_admin_function_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_admin_function_access_user ON user_admin_function_access (association_id, user_id)",
      },
      {
        name: "idx_user_admin_function_access_function",
        tableName: "user_admin_function_access",
        sql: "CREATE INDEX IF NOT EXISTS idx_user_admin_function_access_function ON user_admin_function_access (association_id, function_key)",
      },
    ],
  },
];

export const DATABASE_DOCTOR_CANONICAL_TABLES: CanonicalTable[] = [
  {
    name: "database_doctor_runs",
    createSql: `
      CREATE TABLE IF NOT EXISTS database_doctor_runs (
        id TEXT PRIMARY KEY,
        association_id TEXT,
        database_scope TEXT NOT NULL DEFAULT 'ASSOCIATION',
        database_name TEXT,
        run_type TEXT NOT NULL DEFAULT 'INSPECT',
        status TEXT NOT NULL DEFAULT 'STARTED',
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
      )
    `,
    columns: [
      { name: "id", definition: "TEXT PRIMARY KEY" },
      { name: "association_id", definition: "TEXT" },
      { name: "database_scope", definition: "TEXT NOT NULL DEFAULT 'ASSOCIATION'" },
      { name: "database_name", definition: "TEXT" },
      { name: "run_type", definition: "TEXT NOT NULL DEFAULT 'INSPECT'" },
      { name: "status", definition: "TEXT NOT NULL DEFAULT 'STARTED'" },
      { name: "started_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "completed_at", definition: "TEXT" },
      { name: "started_by_user_id", definition: "TEXT" },
      { name: "total_findings", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "total_repairs", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "total_errors", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "summary", definition: "TEXT" },
      { name: "error_message", definition: "TEXT" },
      { name: "created_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
      { name: "updated_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
    ],
  },
  {
    name: "database_doctor_findings",
    createSql: `
      CREATE TABLE IF NOT EXISTS database_doctor_findings (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        association_id TEXT,
        severity TEXT NOT NULL DEFAULT 'INFO',
        finding_type TEXT NOT NULL,
        object_type TEXT NOT NULL,
        object_name TEXT NOT NULL,
        parent_object_name TEXT,
        expected_definition TEXT,
        actual_definition TEXT,
        repair_available INTEGER NOT NULL DEFAULT 0,
        repair_status TEXT NOT NULL DEFAULT 'NOT_ATTEMPTED',
        message TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `,
    columns: [
      { name: "id", definition: "TEXT PRIMARY KEY" },
      { name: "run_id", definition: "TEXT NOT NULL" },
      { name: "association_id", definition: "TEXT" },
      { name: "severity", definition: "TEXT NOT NULL DEFAULT 'INFO'" },
      { name: "finding_type", definition: "TEXT NOT NULL" },
      { name: "object_type", definition: "TEXT NOT NULL" },
      { name: "object_name", definition: "TEXT NOT NULL" },
      { name: "parent_object_name", definition: "TEXT" },
      { name: "expected_definition", definition: "TEXT" },
      { name: "actual_definition", definition: "TEXT" },
      { name: "repair_available", definition: "INTEGER NOT NULL DEFAULT 0" },
      { name: "repair_status", definition: "TEXT NOT NULL DEFAULT 'NOT_ATTEMPTED'" },
      { name: "message", definition: "TEXT" },
      { name: "created_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
    ],
  },
  {
    name: "database_doctor_repairs",
    createSql: `
      CREATE TABLE IF NOT EXISTS database_doctor_repairs (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        finding_id TEXT,
        association_id TEXT,
        repair_type TEXT NOT NULL,
        object_name TEXT NOT NULL,
        sql_statement TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING',
        executed_at TEXT,
        error_message TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `,
    columns: [
      { name: "id", definition: "TEXT PRIMARY KEY" },
      { name: "run_id", definition: "TEXT NOT NULL" },
      { name: "finding_id", definition: "TEXT" },
      { name: "association_id", definition: "TEXT" },
      { name: "repair_type", definition: "TEXT NOT NULL" },
      { name: "object_name", definition: "TEXT NOT NULL" },
      { name: "sql_statement", definition: "TEXT NOT NULL" },
      { name: "status", definition: "TEXT NOT NULL DEFAULT 'PENDING'" },
      { name: "executed_at", definition: "TEXT" },
      { name: "error_message", definition: "TEXT" },
      { name: "created_at", definition: "TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP" },
    ],
  },
];

export const ALL_CANONICAL_TABLES: CanonicalTable[] = [
  ...PLATFORM_ACCESS_CANONICAL_TABLES,
  ...DATABASE_DOCTOR_CANONICAL_TABLES,
];