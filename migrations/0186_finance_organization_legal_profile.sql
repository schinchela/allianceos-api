PRAGMA foreign_keys = ON;
ALTER TABLE finance_organizations ADD COLUMN canonical_party_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_organizations_canonical_party
ON finance_organizations(finance_tenant_id, canonical_party_id)
WHERE canonical_party_id IS NOT NULL AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS finance_organization_legal_profiles (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  canonical_party_id TEXT NOT NULL,
  trade_name TEXT,
  registered_address_id TEXT,
  principal_address_id TEXT,
  primary_contact_id TEXT,
  pan_registration_id TEXT,
  incorporation_registration_id TEXT,
  remittance_bank_account_id TEXT,
  authorized_signatory_id TEXT,
  logo_attachment_id TEXT,
  invoice_footer TEXT,
  metadata_json TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','INACTIVE')),
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  UNIQUE(finance_tenant_id, organization_id),
  FOREIGN KEY(finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY(organization_id) REFERENCES finance_organizations(id)
);
CREATE INDEX IF NOT EXISTS idx_finance_org_legal_party ON finance_organization_legal_profiles(finance_tenant_id, canonical_party_id);
