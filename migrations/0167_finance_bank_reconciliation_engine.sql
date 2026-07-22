CREATE TABLE IF NOT EXISTS finance_bank_reconciliation_sessions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,
  bank_account_id TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  provider_code TEXT,
  provider_version TEXT,
  document_id TEXT,

  statement_from_date TEXT,
  statement_to_date TEXT,
  opening_balance REAL,
  closing_balance REAL,

  imported_line_count INTEGER NOT NULL DEFAULT 0,
  matched_line_count INTEGER NOT NULL DEFAULT 0,
  suggested_line_count INTEGER NOT NULL DEFAULT 0,
  reconciled_line_count INTEGER NOT NULL DEFAULT 0,
  exception_line_count INTEGER NOT NULL DEFAULT 0,

  metadata_json TEXT,

  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  closed_by TEXT,
  closed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_sessions_tenant
ON finance_bank_reconciliation_sessions (
  tenant_id,
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_sessions_fy
ON finance_bank_reconciliation_sessions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_sessions_bank
ON finance_bank_reconciliation_sessions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  bank_account_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_sessions_status
ON finance_bank_reconciliation_sessions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  status
);

CREATE TABLE IF NOT EXISTS finance_bank_statement_lines (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  bank_account_id TEXT NOT NULL,

  transaction_date TEXT NOT NULL,
  value_date TEXT,
  description TEXT NOT NULL,
  reference_number TEXT,
  cheque_number TEXT,

  direction TEXT NOT NULL,
  amount REAL NOT NULL,
  running_balance REAL,

  raw_text TEXT,
  status TEXT NOT NULL DEFAULT 'IMPORTED',
  confidence REAL,
  metadata_json TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_statement_lines_session
ON finance_bank_statement_lines (
  tenant_id,
  finance_tenant_id,
  organization_id,
  session_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_statement_lines_bank_date
ON finance_bank_statement_lines (
  tenant_id,
  finance_tenant_id,
  organization_id,
  bank_account_id,
  transaction_date
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_statement_lines_status
ON finance_bank_statement_lines (
  tenant_id,
  finance_tenant_id,
  organization_id,
  session_id,
  status
);

CREATE TABLE IF NOT EXISTS finance_bank_reconciliation_matches (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  statement_line_id TEXT NOT NULL,

  ledger_entry_id TEXT,
  posting_request_id TEXT,

  match_status TEXT NOT NULL,
  match_score REAL NOT NULL DEFAULT 0,
  match_reason TEXT,

  matched_by TEXT,
  matched_at TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_matches_session
ON finance_bank_reconciliation_matches (
  tenant_id,
  finance_tenant_id,
  organization_id,
  session_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_matches_line
ON finance_bank_reconciliation_matches (
  tenant_id,
  finance_tenant_id,
  organization_id,
  statement_line_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_matches_ledger
ON finance_bank_reconciliation_matches (
  tenant_id,
  finance_tenant_id,
  organization_id,
  ledger_entry_id
);

CREATE TABLE IF NOT EXISTS finance_bank_voucher_suggestions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  statement_line_id TEXT NOT NULL,

  suggestion_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  confidence REAL NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,

  voucher_engine TEXT,
  voucher_payload_json TEXT,

  approval_required INTEGER NOT NULL DEFAULT 1,

  approved_by TEXT,
  approved_at TEXT,

  rejected_by TEXT,
  rejected_at TEXT,
  rejection_reason TEXT,

  created_voucher_id TEXT,
  created_posting_request_id TEXT,
  error_message TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_voucher_suggestions_session
ON finance_bank_voucher_suggestions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  session_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_voucher_suggestions_line
ON finance_bank_voucher_suggestions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  statement_line_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_voucher_suggestions_status
ON finance_bank_voucher_suggestions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  session_id,
  status
);

CREATE TABLE IF NOT EXISTS finance_bank_reconciliation_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  statement_line_id TEXT,
  suggestion_id TEXT,

  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  message TEXT,
  metadata_json TEXT,

  performed_by TEXT,
  performed_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_events_session
ON finance_bank_reconciliation_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  session_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_events_line
ON finance_bank_reconciliation_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  statement_line_id
);

CREATE INDEX IF NOT EXISTS idx_finance_bank_reco_events_suggestion
ON finance_bank_reconciliation_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  suggestion_id
);