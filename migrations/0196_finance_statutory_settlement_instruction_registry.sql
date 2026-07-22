PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_statutory_settlement_instructions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  instruction_number TEXT NOT NULL,
  country_code TEXT NOT NULL,
  regime TEXT NOT NULL,
  adapter_code TEXT NOT NULL,
  jurisdiction_code TEXT,

  status TEXT NOT NULL DEFAULT 'GENERATED'
    CHECK (
      status IN (
        'DRAFT',
        'GENERATED',
        'SUBMITTED',
        'PAID',
        'FAILED',
        'CANCELLED'
      )
    ),

  period_from TEXT NOT NULL,
  period_to TEXT NOT NULL,
  due_date TEXT,

  total_amount REAL NOT NULL DEFAULT 0,
  currency_code TEXT NOT NULL DEFAULT 'INR',

  payment_reference TEXT,
  provider_reason TEXT NOT NULL,
  provider_payload_json TEXT NOT NULL,
  metadata_json TEXT,

  payment_voucher_id TEXT,
  submitted_at TEXT,
  paid_at TEXT,
  failed_at TEXT,
  cancelled_at TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_statutory_settlement_allocations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  settlement_instruction_id TEXT NOT NULL,
  statutory_liability_id TEXT NOT NULL,
  allocated_amount REAL NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (settlement_instruction_id)
    REFERENCES finance_statutory_settlement_instructions(id),
  FOREIGN KEY (statutory_liability_id)
    REFERENCES finance_statutory_liabilities(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_statutory_settlement_instruction_number
ON finance_statutory_settlement_instructions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  instruction_number
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_statutory_settlement_allocation
ON finance_statutory_settlement_allocations (
  settlement_instruction_id,
  statutory_liability_id
);

CREATE INDEX IF NOT EXISTS ix_finance_statutory_settlement_registry
ON finance_statutory_settlement_instructions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  status,
  due_date
);
