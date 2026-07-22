CREATE TABLE IF NOT EXISTS core_bank_accounts (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  owner_type TEXT NOT NULL,
  owner_id TEXT NOT NULL,

  account_holder_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  branch_name TEXT,

  account_number TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'CURRENT',

  ifsc_code TEXT,
  swift_code TEXT,
  iban TEXT,

  currency_code TEXT NOT NULL DEFAULT 'INR',

  is_default INTEGER NOT NULL DEFAULT 0,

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
    account_type IN (
      'CURRENT',
      'SAVINGS',
      'CASH_CREDIT',
      'OVERDRAFT',
      'LOAN',
      'OTHER'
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

CREATE INDEX IF NOT EXISTS idx_core_bank_accounts_tenant
ON core_bank_accounts (tenant_id);

CREATE INDEX IF NOT EXISTS idx_core_bank_accounts_owner
ON core_bank_accounts (tenant_id, owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_core_bank_accounts_default
ON core_bank_accounts (tenant_id, owner_type, owner_id, is_default);

CREATE INDEX IF NOT EXISTS idx_core_bank_accounts_status
ON core_bank_accounts (tenant_id, status);