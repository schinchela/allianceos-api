CREATE TABLE IF NOT EXISTS finance_direct_tax_account_mappings (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  withholding_code TEXT NOT NULL,
  section_reference TEXT NOT NULL,
  payment_nature_code TEXT NOT NULL,

  tax_mechanism TEXT NOT NULL CHECK (
    tax_mechanism IN ('WITHHOLDING', 'COLLECTION')
  ),

  payable_account_id TEXT NOT NULL,
  payable_account_name TEXT NOT NULL,

  receivable_account_id TEXT,
  receivable_account_name TEXT,

  effective_from TEXT NOT NULL,
  effective_to TEXT,

  active INTEGER NOT NULL DEFAULT 1,
  priority INTEGER NOT NULL DEFAULT 100,

  metadata_json TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  created_by TEXT,
  updated_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_dtx_account_mappings_lookup
ON finance_direct_tax_account_mappings (
  tenant_id,
  finance_tenant_id,
  organization_id,
  withholding_code,
  section_reference,
  payment_nature_code,
  tax_mechanism,
  active,
  effective_from,
  effective_to,
  priority
);