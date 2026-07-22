CREATE TABLE IF NOT EXISTS finance_direct_tax_certificate_usage (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,

    certificate_id TEXT NOT NULL,

    reservation_reference TEXT NOT NULL,

    source_document_type TEXT NOT NULL,
    source_document_id TEXT NOT NULL,

    source_line_id TEXT,

    posting_request_id TEXT,

    usage_type TEXT NOT NULL
        CHECK (
            usage_type IN (
                'RESERVED',
                'CONSUMED',
                'RELEASED'
            )
        ),

    reserved_amount REAL NOT NULL DEFAULT 0,
    consumed_amount REAL NOT NULL DEFAULT 0,

    status TEXT NOT NULL
        CHECK (
            status IN (
                'ACTIVE',
                'CLOSED'
            )
        ),

    metadata_json TEXT,

    created_at TEXT NOT NULL,
    created_by TEXT,

    updated_at TEXT NOT NULL,
    updated_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_dtx_certificate_usage_certificate
ON finance_direct_tax_certificate_usage(
    certificate_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_certificate_usage_reference
ON finance_direct_tax_certificate_usage(
    reservation_reference
);

CREATE INDEX IF NOT EXISTS idx_dtx_certificate_usage_document
ON finance_direct_tax_certificate_usage(
    source_document_type,
    source_document_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_certificate_usage_posting
ON finance_direct_tax_certificate_usage(
    posting_request_id
);