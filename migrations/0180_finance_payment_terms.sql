CREATE TABLE IF NOT EXISTS finance_payment_terms (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  due_basis TEXT NOT NULL DEFAULT 'INVOICE_DATE'
    CHECK (due_basis IN ('INVOICE_DATE', 'END_OF_MONTH')),
  credit_days INTEGER NOT NULL DEFAULT 0 CHECK (credit_days >= 0),
  grace_days INTEGER NOT NULL DEFAULT 0 CHECK (grace_days >= 0),
  early_discount_percent REAL NOT NULL DEFAULT 0 CHECK (early_discount_percent >= 0 AND early_discount_percent <= 100),
  early_discount_days INTEGER NOT NULL DEFAULT 0 CHECK (early_discount_days >= 0),
  applicability TEXT NOT NULL DEFAULT 'BOTH'
    CHECK (applicability IN ('CUSTOMER', 'VENDOR', 'BOTH')),
  installment_enabled INTEGER NOT NULL DEFAULT 0 CHECK (installment_enabled IN (0, 1)),
  installment_metadata_json TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_payment_terms_code_live
ON finance_payment_terms(finance_tenant_id, organization_id, code)
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_payment_terms_list
ON finance_payment_terms(finance_tenant_id, organization_id, status, name)
WHERE deleted_at IS NULL;
