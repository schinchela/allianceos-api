CREATE TABLE IF NOT EXISTS core_timeline (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_title TEXT NOT NULL,
  event_description TEXT,

  event_date TEXT NOT NULL,

  reference_type TEXT,
  reference_id TEXT,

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
    status IN (
      'ACTIVE',
      'INACTIVE',
      'ARCHIVED'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_core_timeline_tenant
ON core_timeline (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_timeline_owner
ON core_timeline (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_core_timeline_event_date
ON core_timeline (tenant_id, event_date);

CREATE INDEX IF NOT EXISTS idx_core_timeline_reference
ON core_timeline (tenant_id, reference_type, reference_id);

CREATE INDEX IF NOT EXISTS idx_core_timeline_status
ON core_timeline (tenant_id, status);