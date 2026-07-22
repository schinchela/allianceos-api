CREATE TABLE IF NOT EXISTS core_signatories (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  signatory_name TEXT NOT NULL,
  designation TEXT,
  department TEXT,

  email TEXT,
  phone TEXT,

  document_scope TEXT NOT NULL DEFAULT 'ALL',

  signature_file_id TEXT,
  seal_file_id TEXT,

  is_default INTEGER NOT NULL DEFAULT 0,

  valid_from TEXT,
  valid_to TEXT,

  remarks TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  CHECK (
    owner_type IN (
      'ASSOCIATION',
      'PARTY',
      'COMPANY',
      'BRANCH',
      'EMPLOYEE',
      'MEMBER',
      'CUSTOMER',
      'VENDOR',
      'PROJECT',
      'WAREHOUSE',
      'ASSET'
    )
  ),

  CHECK (
    document_scope IN (
      'ALL',
      'FINANCE',
      'HR',
      'MEMBERSHIP',
      'LEGAL',
      'PROCUREMENT',
      'SALES',
      'PROJECTS'
    )
  ),

  CHECK (is_default IN (0, 1)),

  CHECK (
    status IN (
      'ACTIVE',
      'INACTIVE',
      'ARCHIVED'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_core_signatories_tenant
ON core_signatories (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_signatories_owner
ON core_signatories (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_core_signatories_scope
ON core_signatories (tenant_id, document_scope);

CREATE INDEX IF NOT EXISTS idx_core_signatories_default
ON core_signatories (tenant_id, owner_type, owner_id, document_scope, is_default);

CREATE INDEX IF NOT EXISTS idx_core_signatories_status
ON core_signatories (tenant_id, status);