CREATE TABLE IF NOT EXISTS core_documents (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,

  document_number TEXT,

  issuing_authority TEXT,

  issue_date TEXT,
  expiry_date TEXT,

  attachment_id TEXT,

  is_required INTEGER NOT NULL DEFAULT 0,
  is_verified INTEGER NOT NULL DEFAULT 0,

  verified_at TEXT,
  verified_by TEXT,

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

  CHECK (is_required IN (0,1)),
  CHECK (is_verified IN (0,1)),

  CHECK (
    status IN (
      'ACTIVE',
      'INACTIVE',
      'ARCHIVED'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_core_documents_tenant
ON core_documents (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_documents_owner
ON core_documents (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_core_documents_type
ON core_documents (tenant_id, document_type);

CREATE INDEX IF NOT EXISTS idx_core_documents_expiry
ON core_documents (tenant_id, expiry_date);

CREATE INDEX IF NOT EXISTS idx_core_documents_verified
ON core_documents (tenant_id, is_verified);

CREATE INDEX IF NOT EXISTS idx_core_documents_status
ON core_documents (tenant_id, status);