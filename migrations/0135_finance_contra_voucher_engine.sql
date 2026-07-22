CREATE TABLE IF NOT EXISTS finance_contra_vouchers (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  voucher_number TEXT,
  voucher_date TEXT NOT NULL,
  reference_number TEXT,
  narration TEXT,

  from_account_id TEXT NOT NULL,
  to_account_id TEXT NOT NULL,

  transfer_mode TEXT NOT NULL DEFAULT 'CASH_TO_BANK' CHECK (
    transfer_mode IN (
      'CASH_TO_BANK',
      'BANK_TO_CASH',
      'BANK_TO_BANK',
      'CASH_TO_CASH'
    )
  ),

  instrument_number TEXT,
  instrument_date TEXT,
  bank_reference_number TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN ('DRAFT', 'VALIDATED', 'POSTED', 'CANCELLED')
  ),

  amount REAL NOT NULL DEFAULT 0,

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

  FOREIGN KEY (from_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (to_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (posting_request_id)
    REFERENCES finance_posting_requests(id)
);

CREATE INDEX IF NOT EXISTS idx_fcv_tenant_org
ON finance_contra_vouchers (
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_fcv_financial_year
ON finance_contra_vouchers (
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_fcv_status
ON finance_contra_vouchers (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_fcv_voucher_date
ON finance_contra_vouchers (
  finance_tenant_id,
  organization_id,
  voucher_date
);

CREATE INDEX IF NOT EXISTS idx_fcv_from_account
ON finance_contra_vouchers (
  finance_tenant_id,
  organization_id,
  from_account_id
);

CREATE INDEX IF NOT EXISTS idx_fcv_to_account
ON finance_contra_vouchers (
  finance_tenant_id,
  organization_id,
  to_account_id
);

CREATE TABLE IF NOT EXISTS finance_contra_voucher_events (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  contra_voucher_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (contra_voucher_id)
    REFERENCES finance_contra_vouchers(id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_fcve_voucher
ON finance_contra_voucher_events (
  finance_tenant_id,
  organization_id,
  contra_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_fcve_event_type
ON finance_contra_voucher_events (
  finance_tenant_id,
  organization_id,
  event_type
);