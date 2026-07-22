PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS finance_accounts;
DROP TABLE IF EXISTS finance_account_groups;

CREATE TABLE finance_account_groups (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  parent_group_id TEXT,
  group_code TEXT NOT NULL,
  group_name TEXT NOT NULL,
  group_type TEXT NOT NULL CHECK (
    group_type IN (
      'ASSET',
      'LIABILITY',
      'EQUITY',
      'INCOME',
      'EXPENSE'
    )
  ),
  natural_balance TEXT NOT NULL CHECK (
    natural_balance IN ('DEBIT', 'CREDIT')
  ),
  level INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_system INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'INACTIVE')
  ),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (parent_group_id)
    REFERENCES finance_account_groups(id)
);

CREATE UNIQUE INDEX idx_finance_account_groups_unique_code
ON finance_account_groups (
  finance_tenant_id,
  organization_id,
  group_code
)
WHERE deleted_at IS NULL;

CREATE INDEX idx_finance_account_groups_tenant_org
ON finance_account_groups (
  finance_tenant_id,
  organization_id
);

CREATE INDEX idx_finance_account_groups_parent
ON finance_account_groups (
  finance_tenant_id,
  organization_id,
  parent_group_id
);

CREATE INDEX idx_finance_account_groups_type
ON finance_account_groups (
  finance_tenant_id,
  organization_id,
  group_type
);

CREATE INDEX idx_finance_account_groups_status
ON finance_account_groups (
  finance_tenant_id,
  organization_id,
  status
);

CREATE TABLE finance_accounts (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  group_id TEXT NOT NULL,
  parent_account_id TEXT,
  account_code TEXT NOT NULL,
  account_name TEXT NOT NULL,
  short_name TEXT,
  account_type TEXT NOT NULL CHECK (
    account_type IN (
      'ASSET',
      'LIABILITY',
      'EQUITY',
      'INCOME',
      'EXPENSE'
    )
  ),
  natural_balance TEXT NOT NULL CHECK (
    natural_balance IN ('DEBIT', 'CREDIT')
  ),
  posting_allowed INTEGER NOT NULL DEFAULT 1,
  control_account INTEGER NOT NULL DEFAULT 0,
  reconciliation_required INTEGER NOT NULL DEFAULT 0,
  cash_account INTEGER NOT NULL DEFAULT 0,
  bank_account INTEGER NOT NULL DEFAULT 0,
  opening_balance NUMERIC NOT NULL DEFAULT 0,
  opening_balance_type TEXT NOT NULL DEFAULT 'DEBIT' CHECK (
    opening_balance_type IN ('DEBIT', 'CREDIT')
  ),
  is_system INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'INACTIVE')
  ),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (group_id)
    REFERENCES finance_account_groups(id),

  FOREIGN KEY (parent_account_id)
    REFERENCES finance_accounts(id)
);

CREATE UNIQUE INDEX idx_finance_accounts_unique_code
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  account_code
)
WHERE deleted_at IS NULL;

CREATE INDEX idx_finance_accounts_tenant_org
ON finance_accounts (
  finance_tenant_id,
  organization_id
);

CREATE INDEX idx_finance_accounts_group
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  group_id
);

CREATE INDEX idx_finance_accounts_parent
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  parent_account_id
);

CREATE INDEX idx_finance_accounts_type
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  account_type
);

CREATE INDEX idx_finance_accounts_status
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX idx_finance_accounts_posting
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  posting_allowed
);

CREATE INDEX idx_finance_accounts_control
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  control_account
);

CREATE INDEX idx_finance_accounts_cash_bank
ON finance_accounts (
  finance_tenant_id,
  organization_id,
  cash_account,
  bank_account
);