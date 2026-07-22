CREATE TABLE IF NOT EXISTS core_notes (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  note_title TEXT,
  note_body TEXT NOT NULL,

  note_type TEXT NOT NULL DEFAULT 'GENERAL',
  visibility TEXT NOT NULL DEFAULT 'INTERNAL',

  pinned INTEGER NOT NULL DEFAULT 0,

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
    visibility IN (
      'INTERNAL',
      'PRIVATE',
      'PUBLIC'
    )
  ),

  CHECK (pinned IN (0,1)),

  CHECK (
    status IN (
      'ACTIVE',
      'INACTIVE',
      'ARCHIVED'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_core_notes_tenant
ON core_notes (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_notes_owner
ON core_notes (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_core_notes_type
ON core_notes (tenant_id, note_type);

CREATE INDEX IF NOT EXISTS idx_core_notes_status
ON core_notes (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_core_notes_created
ON core_notes (tenant_id, created_at);