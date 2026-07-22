PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_payment_methods (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,

  method_family TEXT NOT NULL CHECK (
    method_family IN (
      'CASH',
      'BANK_TRANSFER',
      'CHEQUE',
      'CARD',
      'UPI',
      'DIRECT_DEBIT',
      'WALLET',
      'CLEARING',
      'OTHER'
    )
  ),

  direction TEXT NOT NULL DEFAULT 'BOTH' CHECK (
    direction IN ('INBOUND', 'OUTBOUND', 'BOTH')
  ),

  default_settlement_account_id TEXT,

  requires_instrument_number INTEGER NOT NULL DEFAULT 0 CHECK (
    requires_instrument_number IN (0, 1)
  ),

  requires_instrument_date INTEGER NOT NULL DEFAULT 0 CHECK (
    requires_instrument_date IN (0, 1)
  ),

  requires_maturity_date INTEGER NOT NULL DEFAULT 0 CHECK (
    requires_maturity_date IN (0, 1)
  ),

  requires_bank_reference INTEGER NOT NULL DEFAULT 0 CHECK (
    requires_bank_reference IN (0, 1)
  ),

  requires_transaction_reference INTEGER NOT NULL DEFAULT 0 CHECK (
    requires_transaction_reference IN (0, 1)
  ),

  clearing_required INTEGER NOT NULL DEFAULT 0 CHECK (
    clearing_required IN (0, 1)
  ),

  reconciliation_required INTEGER NOT NULL DEFAULT 0 CHECK (
    reconciliation_required IN (0, 1)
  ),

  cash_equivalent INTEGER NOT NULL DEFAULT 0 CHECK (
    cash_equivalent IN (0, 1)
  ),

  supported_transaction_types_json TEXT,
  metadata_json TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'INACTIVE')
  ),

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (default_settlement_account_id)
    REFERENCES finance_accounts(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_payment_methods_code_live
  ON finance_payment_methods (
    finance_tenant_id,
    organization_id,
    code
  )
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_payment_methods_list
  ON finance_payment_methods (
    finance_tenant_id,
    organization_id,
    status,
    name
  )
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_payment_methods_family
  ON finance_payment_methods (
    finance_tenant_id,
    organization_id,
    method_family,
    direction,
    status
  )
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_payment_methods_account
  ON finance_payment_methods (
    finance_tenant_id,
    organization_id,
    default_settlement_account_id
  )
  WHERE deleted_at IS NULL;
