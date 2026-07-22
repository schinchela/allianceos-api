CREATE TABLE IF NOT EXISTS finance_credit_notes (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  credit_note_number TEXT,
  credit_note_date TEXT NOT NULL,
  credit_note_type TEXT NOT NULL CHECK (
    credit_note_type IN ('CUSTOMER', 'VENDOR')
  ),

  reference_number TEXT,
  narration TEXT,

  party_id TEXT,
  credit_account_id TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN ('DRAFT', 'VALIDATED', 'POSTED', 'CANCELLED')
  ),

  total_amount NUMERIC NOT NULL DEFAULT 0,

  posting_request_id TEXT,

  posted_at TEXT,
  posted_by TEXT,

  cancelled_at TEXT,
  cancelled_by TEXT,
  cancellation_reason TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  updated_at TEXT,
  updated_by TEXT,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id),
  FOREIGN KEY (credit_account_id) REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_fcn_tenant_org
ON finance_credit_notes (
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_fcn_financial_year
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_fcn_date
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  credit_note_date
);

CREATE INDEX IF NOT EXISTS idx_fcn_status
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_fcn_type
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  credit_note_type
);

CREATE INDEX IF NOT EXISTS idx_fcn_party
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  party_id
);

CREATE INDEX IF NOT EXISTS idx_fcn_credit_account
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  credit_account_id
);

CREATE INDEX IF NOT EXISTS idx_fcn_posting_request
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  posting_request_id
);

CREATE TABLE IF NOT EXISTS finance_credit_note_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  credit_note_id TEXT NOT NULL,

  line_number INTEGER NOT NULL,

  debit_account_id TEXT NOT NULL,

  amount NUMERIC NOT NULL DEFAULT 0,

  tax_profile_id TEXT,
  tax_amount NUMERIC NOT NULL DEFAULT 0,
  gross_amount NUMERIC NOT NULL DEFAULT 0,

  narration TEXT,

  party_id TEXT,
  cost_center_id TEXT,
  project_id TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (credit_note_id) REFERENCES finance_credit_notes(id),
  FOREIGN KEY (debit_account_id) REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_fcnl_note
ON finance_credit_note_lines (
  finance_tenant_id,
  organization_id,
  credit_note_id
);

CREATE INDEX IF NOT EXISTS idx_fcnl_debit_account
ON finance_credit_note_lines (
  finance_tenant_id,
  organization_id,
  debit_account_id
);

CREATE INDEX IF NOT EXISTS idx_fcnl_party
ON finance_credit_note_lines (
  finance_tenant_id,
  organization_id,
  party_id
);

CREATE TABLE IF NOT EXISTS finance_credit_note_events (
  id TEXT PRIMARY KEY,

  credit_note_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (credit_note_id) REFERENCES finance_credit_notes(id)
);

CREATE INDEX IF NOT EXISTS idx_fcne_note
ON finance_credit_note_events (
  credit_note_id
);