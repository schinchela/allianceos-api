CREATE TABLE IF NOT EXISTS finance_voucher_types (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  voucher_code TEXT NOT NULL,
  voucher_name TEXT NOT NULL,
  short_name TEXT,

  transaction_category TEXT NOT NULL,
  voucher_group TEXT NOT NULL,
  voucher_nature TEXT NOT NULL,

  module_source TEXT NOT NULL DEFAULT 'FINANCE',

  description TEXT,
  notes TEXT,

  is_system INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,

  allow_manual_numbering INTEGER NOT NULL DEFAULT 0,
  auto_numbering_enabled INTEGER NOT NULL DEFAULT 1,

  allow_back_date INTEGER NOT NULL DEFAULT 1,
  back_date_limit_days INTEGER,

  allow_future_date INTEGER NOT NULL DEFAULT 0,
  future_date_limit_days INTEGER,

  approval_required INTEGER NOT NULL DEFAULT 0,
  approval_workflow_code TEXT,

  reverse_allowed INTEGER NOT NULL DEFAULT 1,
  cancellation_allowed INTEGER NOT NULL DEFAULT 1,
  edit_after_posting_allowed INTEGER NOT NULL DEFAULT 0,
  delete_before_posting_allowed INTEGER NOT NULL DEFAULT 1,

  narration_required INTEGER NOT NULL DEFAULT 0,
  reference_required INTEGER NOT NULL DEFAULT 0,

  cheque_details_required INTEGER NOT NULL DEFAULT 0,
  bank_account_required INTEGER NOT NULL DEFAULT 0,

  gst_applicable INTEGER NOT NULL DEFAULT 0,
  tds_applicable INTEGER NOT NULL DEFAULT 0,
  tcs_applicable INTEGER NOT NULL DEFAULT 0,

  cost_centre_required INTEGER NOT NULL DEFAULT 0,
  project_required INTEGER NOT NULL DEFAULT 0,
  department_required INTEGER NOT NULL DEFAULT 0,
  profit_centre_required INTEGER NOT NULL DEFAULT 0,

  default_status TEXT NOT NULL DEFAULT 'DRAFT',

  posting_rule_code TEXT,
  print_template_code TEXT,

  sequence_number INTEGER NOT NULL DEFAULT 0,
  color TEXT,
  icon TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_voucher_types_unique
ON finance_voucher_types (
  tenant_id,
  finance_tenant_id,
  organization_id,
  voucher_code
);

CREATE INDEX IF NOT EXISTS idx_finance_voucher_types_org_status
ON finance_voucher_types (
  tenant_id,
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_finance_voucher_types_category
ON finance_voucher_types (
  tenant_id,
  finance_tenant_id,
  organization_id,
  transaction_category
);

CREATE INDEX IF NOT EXISTS idx_finance_voucher_types_group
ON finance_voucher_types (
  tenant_id,
  finance_tenant_id,
  organization_id,
  voucher_group
);

CREATE INDEX IF NOT EXISTS idx_finance_voucher_types_active
ON finance_voucher_types (
  tenant_id,
  finance_tenant_id,
  organization_id,
  is_active
);