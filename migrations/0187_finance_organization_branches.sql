PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS finance_organization_branches (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  branch_code TEXT NOT NULL,
  branch_name TEXT NOT NULL,
  branch_type TEXT NOT NULL DEFAULT 'PLACE_OF_BUSINESS' CHECK(branch_type IN ('REGISTERED_OFFICE','HEAD_OFFICE','BRANCH','FACTORY','PLANT','WAREHOUSE','SHOP','PRINCIPAL_PLACE_OF_BUSINESS','PLACE_OF_BUSINESS','OTHER')),
  address_id TEXT NOT NULL,
  tax_registration_id TEXT,
  contact_id TEXT,
  bank_account_id TEXT,
  signatory_id TEXT,
  is_default_invoicing_branch INTEGER NOT NULL DEFAULT 0 CHECK(is_default_invoicing_branch IN (0,1)),
  effective_from TEXT,
  effective_to TEXT,
  metadata_json TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','INACTIVE','ARCHIVED')),
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  UNIQUE(finance_tenant_id, organization_id, branch_code),
  FOREIGN KEY(finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY(organization_id) REFERENCES finance_organizations(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_org_default_invoice_branch
ON finance_organization_branches(finance_tenant_id, organization_id)
WHERE is_default_invoicing_branch=1 AND status='ACTIVE' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_finance_org_branches_org ON finance_organization_branches(finance_tenant_id,organization_id,status);
