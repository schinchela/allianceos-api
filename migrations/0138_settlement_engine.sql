CREATE TABLE IF NOT EXISTS finance_allocations (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  source_engine TEXT NOT NULL,
  source_document_type TEXT NOT NULL,
  source_document_id TEXT NOT NULL,
  source_document_line_id TEXT,

  target_document_type TEXT NOT NULL,
  target_document_id TEXT NOT NULL,
  target_document_line_id TEXT,

  party_id TEXT,
  account_id TEXT,

  allocation_date TEXT NOT NULL,

  allocated_amount REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  write_off_amount REAL NOT NULL DEFAULT 0,
  tax_adjustment_amount REAL NOT NULL DEFAULT 0,
  exchange_difference_amount REAL NOT NULL DEFAULT 0,

  total_adjustment_amount REAL NOT NULL DEFAULT 0,

  currency_code TEXT DEFAULT 'INR',
  exchange_rate REAL NOT NULL DEFAULT 1,

  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'REVERSED', 'CANCELLED')
  ),

  reversal_allocation_id TEXT,
  reversal_reason TEXT,

  remarks TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  reversed_at TEXT,
  reversed_by TEXT,

  cancelled_at TEXT,
  cancelled_by TEXT,
  cancellation_reason TEXT,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id),
  FOREIGN KEY (account_id) REFERENCES finance_accounts(id),
  FOREIGN KEY (reversal_allocation_id) REFERENCES finance_allocations(id)
);

CREATE INDEX IF NOT EXISTS idx_fa_tenant_org
ON finance_allocations (
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_fa_source
ON finance_allocations (
  finance_tenant_id,
  organization_id,
  source_document_type,
  source_document_id
);

CREATE INDEX IF NOT EXISTS idx_fa_target
ON finance_allocations (
  finance_tenant_id,
  organization_id,
  target_document_type,
  target_document_id
);

CREATE INDEX IF NOT EXISTS idx_fa_party
ON finance_allocations (
  finance_tenant_id,
  organization_id,
  party_id
);

CREATE INDEX IF NOT EXISTS idx_fa_account
ON finance_allocations (
  finance_tenant_id,
  organization_id,
  account_id
);

CREATE INDEX IF NOT EXISTS idx_fa_status
ON finance_allocations (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_fa_date
ON finance_allocations (
  finance_tenant_id,
  organization_id,
  allocation_date
);

CREATE TABLE IF NOT EXISTS finance_document_outstandings (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  document_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  document_line_id TEXT,
  document_line_key TEXT GENERATED ALWAYS AS (
    COALESCE(document_line_id, '')
  ) STORED,

  party_id TEXT,
  account_id TEXT,

  document_date TEXT NOT NULL,
  due_date TEXT,

  original_amount REAL NOT NULL DEFAULT 0,
  allocated_amount REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  write_off_amount REAL NOT NULL DEFAULT 0,
  tax_adjustment_amount REAL NOT NULL DEFAULT 0,
  exchange_difference_amount REAL NOT NULL DEFAULT 0,

  outstanding_amount REAL NOT NULL DEFAULT 0,

  currency_code TEXT DEFAULT 'INR',

  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (
    status IN ('OPEN', 'PARTIALLY_ALLOCATED', 'CLOSED', 'CANCELLED')
  ),

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  UNIQUE (
    finance_tenant_id,
    organization_id,
    document_type,
    document_id,
    document_line_key
  ),

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id),
  FOREIGN KEY (account_id) REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_fdo_document
ON finance_document_outstandings (
  finance_tenant_id,
  organization_id,
  document_type,
  document_id
);

CREATE INDEX IF NOT EXISTS idx_fdo_party
ON finance_document_outstandings (
  finance_tenant_id,
  organization_id,
  party_id
);

CREATE INDEX IF NOT EXISTS idx_fdo_account
ON finance_document_outstandings (
  finance_tenant_id,
  organization_id,
  account_id
);

CREATE INDEX IF NOT EXISTS idx_fdo_status
ON finance_document_outstandings (
  finance_tenant_id,
  organization_id,
  status
);

CREATE TABLE IF NOT EXISTS finance_allocation_events (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  allocation_id TEXT,

  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (allocation_id) REFERENCES finance_allocations(id)
);

CREATE INDEX IF NOT EXISTS idx_fae_allocation
ON finance_allocation_events (
  finance_tenant_id,
  organization_id,
  allocation_id
);