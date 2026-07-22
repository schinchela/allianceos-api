CREATE TABLE IF NOT EXISTS core_communications (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  communication_type TEXT NOT NULL,

  subject TEXT,

  direction TEXT NOT NULL DEFAULT 'OUTBOUND',

  sender_name TEXT,
  sender_email TEXT,
  sender_phone TEXT,

  recipient_name TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,

  communication_date TEXT NOT NULL,

  reference_type TEXT,
  reference_id TEXT,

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
    communication_type IN (
      'EMAIL',
      'SMS',
      'PHONE',
      'WHATSAPP',
      'LETTER',
      'MEETING',
      'OTHER'
    )
  ),

  CHECK (
    direction IN (
      'INBOUND',
      'OUTBOUND'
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

CREATE INDEX IF NOT EXISTS idx_core_communications_tenant
ON core_communications (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_communications_owner
ON core_communications (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_core_communications_type
ON core_communications (tenant_id, communication_type);

CREATE INDEX IF NOT EXISTS idx_core_communications_date
ON core_communications (tenant_id, communication_date);

CREATE INDEX IF NOT EXISTS idx_core_communications_reference
ON core_communications (tenant_id, reference_type, reference_id);

CREATE INDEX IF NOT EXISTS idx_core_communications_status
ON core_communications (tenant_id, status);