CREATE TABLE IF NOT EXISTS finance_users (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  platform_user_id TEXT NOT NULL,
  employee_id TEXT,
  finance_code TEXT NOT NULL,
  display_name TEXT NOT NULL,
  default_organization_id TEXT,
  default_cost_center_id TEXT,
  default_currency TEXT,
  default_location TEXT,
  finance_role_code TEXT NOT NULL,
  approval_level INTEGER NOT NULL DEFAULT 0,
  posting_limit REAL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_users_platform_unique
ON finance_users (tenant_id, finance_tenant_id, platform_user_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_users_code_unique
ON finance_users (tenant_id, finance_tenant_id, finance_code);

CREATE INDEX IF NOT EXISTS idx_finance_users_status
ON finance_users (tenant_id, finance_tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_finance_users_default_org
ON finance_users (tenant_id, finance_tenant_id, default_organization_id);

CREATE TABLE IF NOT EXISTS finance_user_organization_access (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  finance_user_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  access_level TEXT NOT NULL DEFAULT 'FULL',
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_user_org_access_unique
ON finance_user_organization_access (tenant_id, finance_tenant_id, finance_user_id, organization_id);

CREATE INDEX IF NOT EXISTS idx_finance_user_org_access_user
ON finance_user_organization_access (tenant_id, finance_tenant_id, finance_user_id, status);

CREATE TABLE IF NOT EXISTS finance_roles (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  role_code TEXT NOT NULL,
  role_name TEXT NOT NULL,
  description TEXT,
  is_system INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_roles_unique
ON finance_roles (tenant_id, finance_tenant_id, role_code);

CREATE TABLE IF NOT EXISTS finance_role_permissions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  role_code TEXT NOT NULL,
  permission_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_role_permissions_unique
ON finance_role_permissions (tenant_id, finance_tenant_id, role_code, permission_code);

CREATE INDEX IF NOT EXISTS idx_finance_role_permissions_role
ON finance_role_permissions (tenant_id, finance_tenant_id, role_code, status);