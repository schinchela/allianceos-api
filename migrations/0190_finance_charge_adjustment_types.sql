PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_charge_adjustment_types (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  effect TEXT NOT NULL CHECK (effect IN ('ADDITION', 'DEDUCTION')),
  applicability_level TEXT NOT NULL CHECK (applicability_level IN ('HEADER', 'LINE', 'BOTH')),
  calculation_basis TEXT NOT NULL CHECK (calculation_basis IN ('PERCENTAGE', 'FIXED_AMOUNT', 'FORMULA')),
  taxable_value_impact INTEGER NOT NULL DEFAULT 0 CHECK (taxable_value_impact IN (0, 1)),
  tax_sequence TEXT NOT NULL DEFAULT 'NON_TAXABLE' CHECK (tax_sequence IN ('BEFORE_TAX', 'AFTER_TAX', 'NON_TAXABLE')),
  default_posting_account_id TEXT,
  posting_orientation TEXT NOT NULL DEFAULT 'CONTEXTUAL' CHECK (posting_orientation IN ('DEBIT', 'CREDIT', 'CONTEXTUAL')),
  allowed_transaction_types_json TEXT NOT NULL DEFAULT '[]',
  tax_code TEXT,
  approval_required INTEGER NOT NULL DEFAULT 0 CHECK (approval_required IN (0, 1)),
  effective_from TEXT,
  effective_to TEXT,
  metadata_json TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (default_posting_account_id) REFERENCES finance_accounts(id),
  CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from),
  CHECK (
    (taxable_value_impact = 0 AND tax_sequence = 'NON_TAXABLE') OR
    (taxable_value_impact = 1 AND tax_sequence IN ('BEFORE_TAX', 'AFTER_TAX'))
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_charge_adjustment_types_code
  ON finance_charge_adjustment_types (
    finance_tenant_id,
    organization_id,
    code
  )
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_charge_adjustment_types_lookup
  ON finance_charge_adjustment_types (
    finance_tenant_id,
    organization_id,
    status,
    effect,
    name
  )
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_charge_adjustment_types_posting_account
  ON finance_charge_adjustment_types (
    finance_tenant_id,
    organization_id,
    default_posting_account_id
  )
  WHERE deleted_at IS NULL
    AND default_posting_account_id IS NOT NULL;
