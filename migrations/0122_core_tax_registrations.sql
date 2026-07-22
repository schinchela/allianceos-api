CREATE TABLE IF NOT EXISTS core_tax_registrations (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  registration_type TEXT NOT NULL,
  registration_number TEXT NOT NULL,

  registration_name TEXT,
  issuing_authority TEXT,

  country_code TEXT NOT NULL,

  issue_date TEXT,
  valid_from TEXT,
  valid_to TEXT,

  is_default INTEGER NOT NULL DEFAULT 0,
  is_verified INTEGER NOT NULL DEFAULT 0,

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

  CHECK (is_default IN (0,1)),

  CHECK (is_verified IN (0,1)),

  CHECK (
    status IN (
      'ACTIVE',
      'INACTIVE',
      'ARCHIVED'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_core_tax_registrations_tenant
ON core_tax_registrations (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_tax_registrations_owner
ON core_tax_registrations (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_core_tax_registrations_type
ON core_tax_registrations (tenant_id, registration_type);

CREATE INDEX IF NOT EXISTS idx_core_tax_registrations_country
ON core_tax_registrations (tenant_id, country_code);

CREATE INDEX IF NOT EXISTS idx_core_tax_registrations_default
ON core_tax_registrations (
    tenant_id,
    owner_type,
    owner_id,
    registration_type,
    is_default
);

CREATE INDEX IF NOT EXISTS idx_core_tax_registrations_status
ON core_tax_registrations (tenant_id, status);