CREATE TABLE IF NOT EXISTS obligations (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 1,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  owner_engine TEXT NOT NULL,
  owner_document_type TEXT NOT NULL,
  owner_document_id TEXT NOT NULL,

  source_engine TEXT NOT NULL,
  source_document_type TEXT NOT NULL,
  source_document_id TEXT NOT NULL,
  source_document_line_id TEXT,

  obligation_type TEXT NOT NULL CHECK (
    obligation_type IN (
      'RECEIVABLE',
      'PAYABLE',
      'MEMBERSHIP_DUE',
      'ADVANCE',
      'DEPOSIT',
      'LOAN',
      'REFUND',
      'RETENTION',
      'TAX',
      'CUSTOM'
    )
  ),

  party_id TEXT,
  account_id TEXT,

  document_date TEXT NOT NULL,
  due_date TEXT,

  currency_code TEXT NOT NULL DEFAULT 'INR',
  exchange_rate REAL NOT NULL DEFAULT 1,

  original_amount REAL NOT NULL DEFAULT 0,
  settled_amount REAL NOT NULL DEFAULT 0,
  outstanding_amount REAL NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (
    status IN (
      'OPEN',
      'PARTIALLY_SETTLED',
      'SETTLED',
      'CANCELLED'
    )
  ),

  metadata TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  updated_at TEXT,
  updated_by TEXT,

  closed_at TEXT,
  closed_by TEXT,

  cancelled_at TEXT,
  cancelled_by TEXT,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id),
  FOREIGN KEY (account_id) REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_obligations_tenant_org
ON obligations (
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_obligations_source
ON obligations (
  finance_tenant_id,
  organization_id,
  source_document_type,
  source_document_id
);

CREATE INDEX IF NOT EXISTS idx_obligations_owner
ON obligations (
  finance_tenant_id,
  organization_id,
  owner_document_type,
  owner_document_id
);

CREATE INDEX IF NOT EXISTS idx_obligations_party
ON obligations (
  finance_tenant_id,
  organization_id,
  party_id
);

CREATE INDEX IF NOT EXISTS idx_obligations_account
ON obligations (
  finance_tenant_id,
  organization_id,
  account_id
);

CREATE INDEX IF NOT EXISTS idx_obligations_status
ON obligations (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_obligations_due_date
ON obligations (
  finance_tenant_id,
  organization_id,
  due_date
);

CREATE TABLE IF NOT EXISTS settlements (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 1,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  owner_engine TEXT NOT NULL,
  owner_document_type TEXT NOT NULL,
  owner_document_id TEXT NOT NULL,

  source_engine TEXT NOT NULL,
  source_document_type TEXT NOT NULL,
  source_document_id TEXT NOT NULL,

  settlement_type TEXT NOT NULL CHECK (
    settlement_type IN (
      'RECEIPT',
      'PAYMENT',
      'CREDIT_NOTE',
      'DEBIT_NOTE',
      'ADVANCE',
      'REFUND',
      'WRITE_OFF',
      'DISCOUNT',
      'EXCHANGE_DIFFERENCE',
      'TAX_ADJUSTMENT',
      'MANUAL'
    )
  ),

  matching_strategy TEXT NOT NULL DEFAULT 'MANUAL' CHECK (
    matching_strategy IN (
      'MANUAL',
      'FIFO',
      'LIFO',
      'DUE_DATE',
      'REFERENCE_NUMBER',
      'EXACT_AMOUNT',
      'CUSTOM'
    )
  ),

  party_id TEXT,
  account_id TEXT,

  settlement_date TEXT NOT NULL,

  currency_code TEXT NOT NULL DEFAULT 'INR',
  exchange_rate REAL NOT NULL DEFAULT 1,

  gross_amount REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  write_off_amount REAL NOT NULL DEFAULT 0,
  tax_adjustment_amount REAL NOT NULL DEFAULT 0,
  exchange_difference_amount REAL NOT NULL DEFAULT 0,
  net_settlement_amount REAL NOT NULL DEFAULT 0,

  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'REVERSED', 'CANCELLED')
  ),
  metadata TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  updated_at TEXT,
  updated_by TEXT,

  reversed_at TEXT,
  reversed_by TEXT,

  cancelled_at TEXT,
  cancelled_by TEXT,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id),
  FOREIGN KEY (account_id) REFERENCES finance_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_settlements_tenant_org
ON settlements (
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_settlements_source
ON settlements (
  finance_tenant_id,
  organization_id,
  source_document_type,
  source_document_id
);

CREATE INDEX IF NOT EXISTS idx_settlements_owner
ON settlements (
  finance_tenant_id,
  organization_id,
  owner_document_type,
  owner_document_id
);

CREATE INDEX IF NOT EXISTS idx_settlements_party
ON settlements (
  finance_tenant_id,
  organization_id,
  party_id
);

CREATE INDEX IF NOT EXISTS idx_settlements_account
ON settlements (
  finance_tenant_id,
  organization_id,
  account_id
);

CREATE INDEX IF NOT EXISTS idx_settlements_status
ON settlements (
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_settlements_date
ON settlements (
  finance_tenant_id,
  organization_id,
  settlement_date
);

CREATE TABLE IF NOT EXISTS settlement_matches (
  id TEXT PRIMARY KEY,

  settlement_id TEXT NOT NULL,
  obligation_id TEXT NOT NULL,

  sequence_number INTEGER NOT NULL,

  allocated_amount REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  write_off_amount REAL NOT NULL DEFAULT 0,
  tax_adjustment_amount REAL NOT NULL DEFAULT 0,
  exchange_difference_amount REAL NOT NULL DEFAULT 0,
  net_amount REAL NOT NULL DEFAULT 0,

  remarks TEXT,
  metadata TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (settlement_id) REFERENCES settlements(id),
  FOREIGN KEY (obligation_id) REFERENCES obligations(id)
);

CREATE INDEX IF NOT EXISTS idx_settlement_matches_settlement
ON settlement_matches (
  settlement_id
);

CREATE INDEX IF NOT EXISTS idx_settlement_matches_obligation
ON settlement_matches (
  obligation_id
);

CREATE TABLE IF NOT EXISTS settlement_events (
  id TEXT PRIMARY KEY,

  settlement_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (settlement_id) REFERENCES settlements(id)
);

CREATE INDEX IF NOT EXISTS idx_settlement_events_settlement
ON settlement_events (
  settlement_id
);