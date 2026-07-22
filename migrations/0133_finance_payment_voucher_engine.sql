CREATE TABLE IF NOT EXISTS finance_payment_vouchers (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  voucher_number TEXT,
  voucher_date TEXT NOT NULL,
  reference_number TEXT,
  narration TEXT,

  payment_mode TEXT NOT NULL DEFAULT 'CASH' CHECK (
    payment_mode IN ('CASH', 'BANK', 'CHEQUE', 'UPI', 'CARD', 'NEFT', 'RTGS', 'IMPS', 'OTHER')
  ),

  payment_account_id TEXT NOT NULL,
  payee_party_id TEXT,

  instrument_number TEXT,
  instrument_date TEXT,
  bank_reference_number TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN ('DRAFT', 'VALIDATED', 'POSTED', 'CANCELLED')
  ),

  total_amount REAL NOT NULL DEFAULT 0,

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

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (financial_year_id)
    REFERENCES finance_financial_years(id),

  FOREIGN KEY (payment_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (posting_request_id)
    REFERENCES finance_posting_requests(id)
);

CREATE INDEX IF NOT EXISTS idx_fpv_tenant_org
ON finance_payment_vouchers (
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_fpv_financial_year
ON finance_payment_vouchers (
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_fpv_status
ON finance_payment_vouchers (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_fpv_voucher_date
ON finance_payment_vouchers (
  finance_tenant_id,
  organization_id,
  voucher_date
);

CREATE INDEX IF NOT EXISTS idx_fpv_payment_account
ON finance_payment_vouchers (
  finance_tenant_id,
  organization_id,
  payment_account_id
);

CREATE TABLE IF NOT EXISTS finance_payment_voucher_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  payment_voucher_id TEXT NOT NULL,

  line_number INTEGER NOT NULL,
  expense_account_id TEXT NOT NULL,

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

  FOREIGN KEY (payment_voucher_id)
    REFERENCES finance_payment_vouchers(id)
    ON DELETE CASCADE,

  FOREIGN KEY (expense_account_id)
    REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_fpvl_voucher
ON finance_payment_voucher_lines (
  finance_tenant_id,
  organization_id,
  payment_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_fpvl_expense_account
ON finance_payment_voucher_lines (
  finance_tenant_id,
  organization_id,
  expense_account_id
);

CREATE TABLE IF NOT EXISTS finance_payment_voucher_events (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  payment_voucher_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (payment_voucher_id)
    REFERENCES finance_payment_vouchers(id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_fpve_voucher
ON finance_payment_voucher_events (
  finance_tenant_id,
  organization_id,
  payment_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_fpve_event_type
ON finance_payment_voucher_events (
  finance_tenant_id,
  organization_id,
  event_type
);