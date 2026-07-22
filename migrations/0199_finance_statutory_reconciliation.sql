PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_statutory_reconciliations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  settlement_instruction_id TEXT NOT NULL,
  payment_voucher_id TEXT,

  reconciliation_status TEXT NOT NULL
    CHECK (
      reconciliation_status IN (
        'PENDING',
        'MATCHED',
        'AMOUNT_MISMATCH',
        'REFERENCE_MISMATCH',
        'STATUS_MISMATCH',
        'MISSING_PAYMENT',
        'REVIEW_REQUIRED'
      )
    ),

  instruction_amount REAL NOT NULL DEFAULT 0,
  payment_amount REAL,
  amount_difference REAL,

  instruction_reference TEXT,
  payment_reference TEXT,

  expected_status TEXT,
  observed_status TEXT,

  matched_at TEXT,
  reviewed_at TEXT,
  reviewed_by TEXT,
  review_notes TEXT,

  evidence_json TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,

  FOREIGN KEY (settlement_instruction_id)
    REFERENCES finance_statutory_settlement_instructions(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_statutory_reconciliation_instruction
ON finance_statutory_reconciliations (
  tenant_id,
  finance_tenant_id,
  organization_id,
  settlement_instruction_id
);

CREATE INDEX IF NOT EXISTS ix_finance_statutory_reconciliation_registry
ON finance_statutory_reconciliations (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  reconciliation_status,
  updated_at
);
