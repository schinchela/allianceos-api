PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_reason_codes (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('REVERSAL','CANCELLATION','WRITE_OFF','ADJUSTMENT','REFUND','PAYMENT_DIFFERENCE','DEBIT_NOTE','CREDIT_NOTE','SETTLEMENT_EXCEPTION','MANUAL_OVERRIDE','OTHER')),
  allowed_transaction_types_json TEXT,
  remarks_required INTEGER NOT NULL DEFAULT 0 CHECK (remarks_required IN (0,1)),
  approval_required INTEGER NOT NULL DEFAULT 0 CHECK (approval_required IN (0,1)),
  supporting_document_required INTEGER NOT NULL DEFAULT 0 CHECK (supporting_document_required IN (0,1)),
  accounting_impact INTEGER NOT NULL DEFAULT 0 CHECK (accounting_impact IN (0,1)),
  effective_from TEXT,
  effective_to TEXT,
  metadata_json TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TEXT NOT NULL, created_by TEXT, updated_at TEXT NOT NULL, updated_by TEXT, deleted_at TEXT, deleted_by TEXT, version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_reason_codes_live_code ON finance_reason_codes(finance_tenant_id, organization_id, code) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS ix_finance_reason_codes_lookup ON finance_reason_codes(finance_tenant_id, organization_id, status, category, name);
