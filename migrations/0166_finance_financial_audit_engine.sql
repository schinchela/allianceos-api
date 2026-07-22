CREATE TABLE IF NOT EXISTS finance_audit_engagements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  audit_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',

  population_source TEXT NOT NULL,
  source_engine TEXT,
  source_type TEXT,
  from_date TEXT,
  to_date TEXT,

  sampling_config_json TEXT NOT NULL,
  materiality_config_json TEXT,
  close_config_json TEXT NOT NULL,

  total_population_count INTEGER NOT NULL DEFAULT 0,
  required_sample_count INTEGER NOT NULL DEFAULT 0,
  selected_sample_count INTEGER NOT NULL DEFAULT 0,
  audited_sample_count INTEGER NOT NULL DEFAULT 0,
  exception_count INTEGER NOT NULL DEFAULT 0,
  open_exception_count INTEGER NOT NULL DEFAULT 0,

  final_opinion TEXT,
  final_conclusion TEXT,

  opened_at TEXT,
  closed_at TEXT,
  closed_by TEXT,

  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagements_tenant
ON finance_audit_engagements (
  tenant_id,
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagements_financial_year
ON finance_audit_engagements (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagements_status
ON finance_audit_engagements (
  tenant_id,
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagements_type
ON finance_audit_engagements (
  tenant_id,
  finance_tenant_id,
  organization_id,
  audit_type
);

CREATE TABLE IF NOT EXISTS finance_audit_engagement_vouchers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  engagement_id TEXT NOT NULL,

  source_engine TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,

  voucher_number TEXT,
  voucher_date TEXT,
  party_id TEXT,
  account_id TEXT,
  amount REAL NOT NULL DEFAULT 0,
  currency_code TEXT,

  posting_request_id TEXT,
  ledger_entry_count INTEGER NOT NULL DEFAULT 0,

  voucher_version_id TEXT,
  voucher_version_number INTEGER,

  risk_level TEXT NOT NULL DEFAULT 'LOW',
  risk_reason TEXT,

  review_status TEXT NOT NULL DEFAULT 'NOT_REVIEWED',

  selected_by TEXT,
  selected_at TEXT NOT NULL,

  reviewed_by TEXT,
  reviewed_at TEXT,

  audited_by TEXT,
  audited_at TEXT,

  latest_known_voucher_version_id TEXT,
  latest_known_voucher_version_number INTEGER,
  requires_re_review INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_audit_engagement_vouchers_source
ON finance_audit_engagement_vouchers (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id,
  source_engine,
  source_type,
  source_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagement_vouchers_engagement
ON finance_audit_engagement_vouchers (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagement_vouchers_status
ON finance_audit_engagement_vouchers (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id,
  review_status
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagement_vouchers_risk
ON finance_audit_engagement_vouchers (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id,
  risk_level
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_engagement_vouchers_source_lookup
ON finance_audit_engagement_vouchers (
  tenant_id,
  finance_tenant_id,
  organization_id,
  source_engine,
  source_type,
  source_id
);

CREATE TABLE IF NOT EXISTS finance_audit_reviews (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  engagement_id TEXT NOT NULL,
  engagement_voucher_id TEXT NOT NULL,

  source_engine TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,

  voucher_version_id TEXT,
  voucher_version_number INTEGER,

  review_status TEXT NOT NULL,
  review_notes TEXT,
  tick_marks_json TEXT,

  reviewed_by TEXT,
  reviewed_at TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_reviews_engagement
ON finance_audit_reviews (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_reviews_voucher
ON finance_audit_reviews (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_reviews_status
ON finance_audit_reviews (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id,
  review_status
);

CREATE TABLE IF NOT EXISTS finance_audit_exceptions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  engagement_id TEXT NOT NULL,
  engagement_voucher_id TEXT NOT NULL,
  review_id TEXT,

  severity TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',

  title TEXT NOT NULL,
  description TEXT NOT NULL,
  requested_correction TEXT,

  management_response TEXT,
  management_responded_by TEXT,
  management_responded_at TEXT,

  auditor_conclusion TEXT,

  closed_by TEXT,
  closed_at TEXT,

  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_exceptions_engagement
ON finance_audit_exceptions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_exceptions_voucher
ON finance_audit_exceptions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_exceptions_status
ON finance_audit_exceptions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_exceptions_severity
ON finance_audit_exceptions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id,
  severity
);

CREATE TABLE IF NOT EXISTS finance_audit_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  engagement_id TEXT NOT NULL,
  engagement_voucher_id TEXT,
  exception_id TEXT,

  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  message TEXT,
  metadata_json TEXT,

  performed_by TEXT,
  performed_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_events_engagement
ON finance_audit_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_events_voucher
ON finance_audit_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_voucher_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_events_exception
ON finance_audit_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  exception_id
);

CREATE INDEX IF NOT EXISTS idx_finance_audit_events_type
ON finance_audit_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  engagement_id,
  event_type
);