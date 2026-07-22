CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  address_type TEXT NOT NULL,

  line1 TEXT NOT NULL,
  line2 TEXT,
  landmark TEXT,

  locality TEXT,
  city TEXT,
  district TEXT,
  state TEXT,

  postal_code TEXT,

  country_code TEXT NOT NULL DEFAULT 'IN',

  latitude REAL,
  longitude REAL,

  is_default INTEGER NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  version INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  CHECK (
    owner_type IN (
      'PARTY',
      'EMPLOYEE',
      'MEMBER',
      'WAREHOUSE',
      'PROJECT',
      'BANK',
      'ASSET',
      'OTHER'
    )
  ),

  CHECK (
    address_type IN (
      'REGISTERED_OFFICE',
      'CORPORATE_OFFICE',
      'HEAD_OFFICE',
      'BRANCH',
      'FACTORY',
      'PLANT',
      'WAREHOUSE',
      'SHOP',
      'PRINCIPAL_PLACE_OF_BUSINESS',
      'PLACE_OF_BUSINESS',
      'BILLING',
      'SHIPPING',
      'COMMUNICATION',
      'RESIDENTIAL',
      'TEMPORARY',
      'SITE',
      'OTHER'
    )
  ),

  CHECK (status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED')),

  CHECK (is_default IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_addresses_tenant
ON addresses (tenant_id);

CREATE INDEX IF NOT EXISTS idx_addresses_owner
ON addresses (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_addresses_type
ON addresses (tenant_id, address_type);

CREATE INDEX IF NOT EXISTS idx_addresses_status
ON addresses (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_addresses_country_state
ON addresses (tenant_id, country_code, state);

CREATE INDEX IF NOT EXISTS idx_addresses_postal_code
ON addresses (tenant_id, postal_code);