CREATE TABLE IF NOT EXISTS finance_document_outstanding (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    financial_year_id TEXT,

    document_type TEXT NOT NULL,
    document_id TEXT NOT NULL,
    document_line_id TEXT,

    party_id TEXT,
    account_id TEXT,
    currency_code TEXT,

    original_amount REAL NOT NULL,
    allocated_amount REAL NOT NULL DEFAULT 0,
    outstanding_amount REAL NOT NULL,

    outstanding_status TEXT NOT NULL
        CHECK (
            outstanding_status IN (
                'OPEN',
                'PARTIALLY_SETTLED',
                'SETTLED',
                'OVERPAID',
                'WRITTEN_OFF'
            )
        ),

    last_allocation_id TEXT,
    last_allocation_at TEXT,

    age_bucket TEXT,

    metadata_json TEXT,

    created_at TEXT NOT NULL,
    created_by TEXT,
    updated_at TEXT NOT NULL,
    updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_document_outstanding_document
ON finance_document_outstanding (
    tenant_id,
    finance_tenant_id,
    organization_id,
    document_type,
    document_id,
    COALESCE(document_line_id, '')
);

CREATE INDEX IF NOT EXISTS idx_finance_document_outstanding_status
ON finance_document_outstanding (
    outstanding_status
);

CREATE INDEX IF NOT EXISTS idx_finance_document_outstanding_party
ON finance_document_outstanding (
    party_id
);

CREATE INDEX IF NOT EXISTS idx_finance_document_outstanding_account
ON finance_document_outstanding (
    account_id
);