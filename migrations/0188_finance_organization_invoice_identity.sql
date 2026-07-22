PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS finance_invoice_identity_snapshots (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  branch_id TEXT,
  source_document_type TEXT,
  source_document_id TEXT,
  seller_legal_name TEXT NOT NULL,
  seller_trade_name TEXT,
  seller_address_json TEXT NOT NULL,
  seller_tax_registration_json TEXT,
  seller_pan TEXT,
  seller_state_code TEXT,
  seller_contact_json TEXT,
  remittance_bank_json TEXT,
  authorized_signatory_json TEXT,
  logo_attachment_id TEXT,
  invoice_footer TEXT,
  snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT,
  FOREIGN KEY(finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY(organization_id) REFERENCES finance_organizations(id)
);
CREATE INDEX IF NOT EXISTS idx_invoice_identity_source ON finance_invoice_identity_snapshots(finance_tenant_id,organization_id,source_document_type,source_document_id);
