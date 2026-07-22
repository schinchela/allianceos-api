CREATE TABLE IF NOT EXISTS finance_journal_vouchers (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  voucher_number TEXT,
  voucher_date TEXT NOT NULL,
  reference_number TEXT,
  narration TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN ('DRAFT', 'VALIDATED', 'POSTED', 'CANCELLED')
  ),

  total_debit REAL NOT NULL DEFAULT 0,
  total_credit REAL NOT NULL DEFAULT 0,
  difference REAL NOT NULL DEFAULT 0,

  posting_request_id TEXT,

  posted_at TEXT,
  posted_by TEXT,

  cancelled_at TEXT,
  cancelled_by TEXT,
  cancellation_reason TEXT,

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

  FOREIGN KEY (financial_year_id)
    REFERENCES finance_financial_years(id),

  FOREIGN KEY (posting_request_id)
    REFERENCES finance_posting_requests(id)
);

CREATE INDEX IF NOT EXISTS idx_fjv_tenant_org
ON finance_journal_vouchers (
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_fjv_financial_year
ON finance_journal_vouchers (
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_fjv_status
ON finance_journal_vouchers (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_fjv_voucher_date
ON finance_journal_vouchers (
  finance_tenant_id,
  organization_id,
  voucher_date
);

CREATE INDEX IF NOT EXISTS idx_fjv_voucher_number
ON finance_journal_vouchers (
  finance_tenant_id,
  organization_id,
  voucher_number
);

CREATE TABLE IF NOT EXISTS finance_journal_voucher_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  journal_voucher_id TEXT NOT NULL,

  line_number INTEGER NOT NULL,
  account_id TEXT NOT NULL,

  line_type TEXT NOT NULL CHECK (
    line_type IN ('DEBIT', 'CREDIT')
  ),

  debit REAL NOT NULL DEFAULT 0,
  credit REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,

  narration TEXT,
  party_id TEXT,
  cost_center_id TEXT,
  project_id TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (journal_voucher_id)
    REFERENCES finance_journal_vouchers(id)
    ON DELETE CASCADE,

  FOREIGN KEY (account_id)
    REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_fjvl_voucher
ON finance_journal_voucher_lines (
  finance_tenant_id,
  organization_id,
  journal_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_fjvl_account
ON finance_journal_voucher_lines (
  finance_tenant_id,
  organization_id,
  account_id
);

CREATE TABLE IF NOT EXISTS finance_journal_voucher_events (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  journal_voucher_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (journal_voucher_id)
    REFERENCES finance_journal_vouchers(id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_fjve_voucher
ON finance_journal_voucher_events (
  finance_tenant_id,
  organization_id,
  journal_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_fjve_event_type
ON finance_journal_voucher_events (
  finance_tenant_id,
  organization_id,
  event_type
);