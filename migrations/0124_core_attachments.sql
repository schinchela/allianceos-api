CREATE TABLE IF NOT EXISTS core_attachments (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  file_name TEXT NOT NULL,
  original_file_name TEXT NOT NULL,

  mime_type TEXT NOT NULL,

  file_extension TEXT,

  file_size INTEGER NOT NULL,

  storage_provider TEXT NOT NULL DEFAULT 'R2',

  storage_path TEXT NOT NULL,

  checksum TEXT,

  version_number INTEGER NOT NULL DEFAULT 1,

  remarks TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  uploaded_by TEXT,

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
    storage_provider IN (
      'R2',
      'S3',
      'LOCAL'
    )
  ),

  CHECK (
    status IN (
      'ACTIVE',
      'INACTIVE',
      'ARCHIVED'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_core_attachments_tenant
ON core_attachments (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_attachments_owner
ON core_attachments (
  tenant_id,
  owner_type,
  owner_id
);

CREATE INDEX IF NOT EXISTS idx_core_attachments_storage
ON core_attachments (
  storage_provider,
  storage_path
);

CREATE INDEX IF NOT EXISTS idx_core_attachments_status
ON core_attachments (
  tenant_id,
  status
);