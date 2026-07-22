-- ===============================================================
-- AllianceOS Enterprise ERP
-- Production Migration
--
-- Migration : 0101
-- Name      : Finance Foundation
-- Module    : Finance
-- Purpose   : Creates the foundational Finance tenancy,
--             organization, and settings tables.
-- ===============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_tenants (
  id TEXT PRIMARY KEY,

  tenant_code TEXT NOT NULL,
  tenant_type TEXT NOT NULL CHECK (
    tenant_type IN ('ASSOCIATION', 'STANDALONE', 'ENTERPRISE')
  ),

  source_association_id TEXT,

  display_name TEXT NOT NULL,
  legal_name TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')
  ),

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  deleted_at TEXT,
  deleted_by TEXT,

  version INTEGER NOT NULL DEFAULT 1,

  CHECK (
    (tenant_type = 'ASSOCIATION' AND source_association_id IS NOT NULL)
    OR
    (tenant_type IN ('STANDALONE', 'ENTERPRISE') AND source_association_id IS NULL)
  ),

  UNIQUE (tenant_code),
  UNIQUE (tenant_type, source_association_id)
);

CREATE TABLE IF NOT EXISTS finance_organizations (
  id TEXT PRIMARY KEY,

  finance_tenant_id TEXT NOT NULL,

  organization_code TEXT NOT NULL,
  organization_name TEXT NOT NULL,
  legal_name TEXT,

  registration_number TEXT,
  tax_registration_number TEXT,

  country_code TEXT NOT NULL DEFAULT 'IN',
  base_currency TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',

  phone TEXT,
  email TEXT,
  website TEXT,

  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,

  is_primary INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'INACTIVE')
  ),

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  deleted_at TEXT,
  deleted_by TEXT,

  version INTEGER NOT NULL DEFAULT 1,

  UNIQUE (finance_tenant_id, organization_code),

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id)
);

CREATE TABLE IF NOT EXISTS finance_settings (
  id TEXT PRIMARY KEY,

  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT,

  base_currency TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',

  country_code TEXT NOT NULL DEFAULT 'IN',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  locale TEXT NOT NULL DEFAULT 'en-IN',
  date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',

  accounting_standard TEXT NOT NULL DEFAULT 'INDIAN_GAAP',
  decimal_precision INTEGER NOT NULL DEFAULT 2 CHECK (
    decimal_precision BETWEEN 0 AND 6
  ),

  financial_year_start_month INTEGER NOT NULL DEFAULT 4 CHECK (
    financial_year_start_month BETWEEN 1 AND 12
  ),

  financial_year_start_day INTEGER NOT NULL DEFAULT 1 CHECK (
    financial_year_start_day BETWEEN 1 AND 31
  ),

  default_number_length INTEGER NOT NULL DEFAULT 6 CHECK (
    default_number_length BETWEEN 3 AND 12
  ),

  voucher_number_reset_policy TEXT NOT NULL DEFAULT 'FINANCIAL_YEAR' CHECK (
    voucher_number_reset_policy IN (
      'NEVER',
      'MONTHLY',
      'FINANCIAL_YEAR',
      'CALENDAR_YEAR'
    )
  ),

  allow_negative_cash INTEGER NOT NULL DEFAULT 0,
  allow_manual_voucher_number INTEGER NOT NULL DEFAULT 0,
  require_approval_before_posting INTEGER NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'INACTIVE')
  ),

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,

  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  deleted_at TEXT,
  deleted_by TEXT,

  version INTEGER NOT NULL DEFAULT 1,

  UNIQUE (finance_tenant_id),

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id)
);

CREATE INDEX IF NOT EXISTS idx_finance_tenants_code
  ON finance_tenants (tenant_code);

CREATE INDEX IF NOT EXISTS idx_finance_tenants_type
  ON finance_tenants (tenant_type);

CREATE INDEX IF NOT EXISTS idx_finance_tenants_status
  ON finance_tenants (status);

CREATE INDEX IF NOT EXISTS idx_finance_tenants_source_association
  ON finance_tenants (source_association_id);

CREATE INDEX IF NOT EXISTS idx_finance_organizations_tenant
  ON finance_organizations (finance_tenant_id);

CREATE INDEX IF NOT EXISTS idx_finance_organizations_code
  ON finance_organizations (finance_tenant_id, organization_code);

CREATE INDEX IF NOT EXISTS idx_finance_organizations_status
  ON finance_organizations (finance_tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_finance_organizations_primary
  ON finance_organizations (finance_tenant_id, is_primary);

CREATE INDEX IF NOT EXISTS idx_finance_settings_tenant
  ON finance_settings (finance_tenant_id);

CREATE INDEX IF NOT EXISTS idx_finance_settings_organization
  ON finance_settings (organization_id);

CREATE TRIGGER IF NOT EXISTS trg_finance_tenants_updated_at
AFTER UPDATE ON finance_tenants
FOR EACH ROW
BEGIN
  UPDATE finance_tenants
  SET
    updated_at = CURRENT_TIMESTAMP,
    version = OLD.version + 1
  WHERE id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_finance_organizations_updated_at
AFTER UPDATE ON finance_organizations
FOR EACH ROW
BEGIN
  UPDATE finance_organizations
  SET
    updated_at = CURRENT_TIMESTAMP,
    version = OLD.version + 1
  WHERE id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_finance_settings_updated_at
AFTER UPDATE ON finance_settings
FOR EACH ROW
BEGIN
  UPDATE finance_settings
  SET
    updated_at = CURRENT_TIMESTAMP,
    version = OLD.version + 1
  WHERE id = OLD.id;
END;

-- ===============================================================
-- END OF MIGRATION 0101
-- ===============================================================