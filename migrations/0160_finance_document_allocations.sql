CREATE TABLE IF NOT EXISTS finance_document_allocations (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT,

  settlement_id TEXT,

  allocation_sequence INTEGER NOT NULL,

  source_document_type TEXT NOT NULL,
  source_document_id TEXT NOT NULL,
  source_document_line_id TEXT,

  target_document_type TEXT NOT NULL,
  target_document_id TEXT NOT NULL,
  target_document_line_id TEXT,

  allocation_type TEXT NOT NULL,
  allocated_amount REAL NOT NULL,

  source_balance_before REAL NOT NULL DEFAULT 0,
  source_balance_after REAL NOT NULL DEFAULT 0,

  target_balance_before REAL NOT NULL DEFAULT 0,
  target_balance_after REAL NOT NULL DEFAULT 0,

  allocation_reference TEXT,

  allocation_status TEXT NOT NULL
    CHECK (
      allocation_status IN (
        'ACTIVE',
        'REVERSED',
        'VOID'
      )
    ),

  reversal_of_allocation_id TEXT,

  metadata_json TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_finance_document_allocations_tenant
ON finance_document_allocations (
  tenant_id,
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_finance_document_allocations_settlement
ON finance_document_allocations (
  settlement_id
);

CREATE INDEX IF NOT EXISTS idx_finance_document_allocations_source
ON finance_document_allocations (
  source_document_type,
  source_document_id
);

CREATE INDEX IF NOT EXISTS idx_finance_document_allocations_target
ON finance_document_allocations (
  target_document_type,
  target_document_id
);

CREATE INDEX IF NOT EXISTS idx_finance_document_allocations_status
ON finance_document_allocations (
  allocation_status
);