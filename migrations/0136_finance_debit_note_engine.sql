CREATE TABLE IF NOT EXISTS finance_debit_notes (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  debit_note_number TEXT,
  debit_note_date TEXT NOT NULL,

  reference_number TEXT,
  narration TEXT,

  party_id TEXT,
  debit_account_id TEXT NOT NULL,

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

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id),
  FOREIGN KEY (debit_account_id) REFERENCES finance_accounts(id),
  FOREIGN KEY (posting_request_id) REFERENCES finance_posting_requests(id)
);

CREATE INDEX IF NOT EXISTS idx_fdn_tenant_org
ON finance_debit_notes (finance_tenant_id, organization_id);

CREATE INDEX IF NOT EXISTS idx_fdn_financial_year
ON finance_debit_notes (finance_tenant_id, organization_id, financial_year_id);

CREATE INDEX IF NOT EXISTS idx_fdn_status
ON finance_debit_notes (finance_tenant_id, organization_id, status);

CREATE INDEX IF NOT EXISTS idx_fdn_date
ON finance_debit_notes (finance_tenant_id, organization_id, debit_note_date);

CREATE TABLE IF NOT EXISTS finance_debit_note_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  debit_note_id TEXT NOT NULL,
  line_number INTEGER NOT NULL,

  credit_account_id TEXT NOT NULL,
  amount REAL NOT NULL,

  narration TEXT,
  party_id TEXT,
  cost_center_id TEXT,
  project_id TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (debit_note_id)
    REFERENCES finance_debit_notes(id)
    ON DELETE CASCADE,

  FOREIGN KEY (credit_account_id)
    REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_fdnl_note
ON finance_debit_note_lines (
  finance_tenant_id,
  organization_id,
  debit_note_id
);

CREATE TABLE IF NOT EXISTS finance_debit_note_events (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  debit_note_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  FOREIGN KEY (debit_note_id)
    REFERENCES finance_debit_notes(id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_fdne_note
ON finance_debit_note_events (
  finance_tenant_id,
  organization_id,
  debit_note_id
);