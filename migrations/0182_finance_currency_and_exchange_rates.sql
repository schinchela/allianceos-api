CREATE TABLE IF NOT EXISTS finance_currencies (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  symbol TEXT,
  decimal_precision INTEGER NOT NULL DEFAULT 2 CHECK (decimal_precision BETWEEN 0 AND 6),
  rounding_mode TEXT NOT NULL DEFAULT 'HALF_UP'
    CHECK (rounding_mode IN ('HALF_UP', 'HALF_EVEN', 'DOWN', 'UP')),
  is_base_currency INTEGER NOT NULL DEFAULT 0 CHECK (is_base_currency IN (0, 1)),
  is_reporting_currency INTEGER NOT NULL DEFAULT 0 CHECK (is_reporting_currency IN (0, 1)),
  allow_transactions INTEGER NOT NULL DEFAULT 1 CHECK (allow_transactions IN (0, 1)),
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

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_currencies_code_live
ON finance_currencies(finance_tenant_id, organization_id, code)
WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_currencies_one_base
ON finance_currencies(finance_tenant_id, organization_id)
WHERE is_base_currency = 1 AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_currencies_list
ON finance_currencies(finance_tenant_id, organization_id, status, name)
WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS finance_exchange_rates (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  from_currency_id TEXT NOT NULL,
  to_currency_id TEXT NOT NULL,
  effective_date TEXT NOT NULL,
  rate REAL NOT NULL CHECK (rate > 0),
  source TEXT NOT NULL,
  source_reference TEXT,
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
  FOREIGN KEY (from_currency_id) REFERENCES finance_currencies(id),
  FOREIGN KEY (to_currency_id) REFERENCES finance_currencies(id),
  CHECK (from_currency_id <> to_currency_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_exchange_rates_pair_date_live
ON finance_exchange_rates(
  finance_tenant_id,
  organization_id,
  from_currency_id,
  to_currency_id,
  effective_date
)
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_exchange_rates_lookup
ON finance_exchange_rates(
  finance_tenant_id,
  organization_id,
  from_currency_id,
  to_currency_id,
  effective_date DESC,
  status
)
WHERE deleted_at IS NULL;

INSERT INTO finance_currencies (
  id,
  finance_tenant_id,
  organization_id,
  code,
  name,
  symbol,
  decimal_precision,
  rounding_mode,
  is_base_currency,
  is_reporting_currency,
  allow_transactions,
  status,
  created_at,
  updated_at,
  version
)
SELECT
  'fcur_' || lower(hex(randomblob(16))),
  organization.finance_tenant_id,
  organization.id,
  'INR',
  'Indian Rupee',
  '₹',
  2,
  'HALF_UP',
  1,
  1,
  1,
  'ACTIVE',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  1
FROM finance_organizations organization
WHERE organization.deleted_at IS NULL
  AND NOT EXISTS (
    SELECT 1
    FROM finance_currencies currency
    WHERE currency.finance_tenant_id = organization.finance_tenant_id
      AND currency.organization_id = organization.id
      AND currency.code = 'INR'
      AND currency.deleted_at IS NULL
  );
