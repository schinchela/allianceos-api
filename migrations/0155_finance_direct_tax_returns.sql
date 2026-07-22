CREATE TABLE IF NOT EXISTS finance_direct_tax_returns (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    financial_year_id TEXT NOT NULL,

    return_number TEXT NOT NULL,
    return_type TEXT NOT NULL,
    form_code TEXT NOT NULL,

    section_reference TEXT NOT NULL,
    legacy_section_reference TEXT,

    assessment_year TEXT,
    quarter TEXT,
    period_from TEXT NOT NULL,
    period_to TEXT NOT NULL,

    status TEXT NOT NULL
        CHECK (
            status IN (
                'DRAFT',
                'READY',
                'FILED',
                'REVISED',
                'CANCELLED'
            )
        ),

    filed_at TEXT,
    acknowledgement_number TEXT,
    filing_reference_number TEXT,

    total_challans INTEGER NOT NULL DEFAULT 0,
    total_deductees INTEGER NOT NULL DEFAULT 0,
    total_taxable_amount REAL NOT NULL DEFAULT 0,
    total_tax_amount REAL NOT NULL DEFAULT 0,
    total_surcharge_amount REAL NOT NULL DEFAULT 0,
    total_cess_amount REAL NOT NULL DEFAULT 0,
    total_interest_amount REAL NOT NULL DEFAULT 0,
    total_fee_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,

    remarks TEXT,
    metadata_json TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    created_by TEXT,
    updated_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_direct_tax_return_challans (
    id TEXT PRIMARY KEY,

    return_id TEXT NOT NULL,
    challan_id TEXT NOT NULL,

    challan_number TEXT NOT NULL,
    challan_code TEXT NOT NULL,
    section_reference TEXT NOT NULL,
    legacy_section_reference TEXT,

    total_amount REAL NOT NULL DEFAULT 0,

    created_at TEXT NOT NULL,
    created_by TEXT,

    FOREIGN KEY (return_id)
        REFERENCES finance_direct_tax_returns(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_dtx_returns_tenant
ON finance_direct_tax_returns(tenant_id, finance_tenant_id);

CREATE INDEX IF NOT EXISTS idx_dtx_returns_org
ON finance_direct_tax_returns(organization_id);

CREATE INDEX IF NOT EXISTS idx_dtx_returns_fy
ON finance_direct_tax_returns(financial_year_id);

CREATE INDEX IF NOT EXISTS idx_dtx_returns_type_period
ON finance_direct_tax_returns(return_type, period_from, period_to);

CREATE INDEX IF NOT EXISTS idx_dtx_return_challans_return
ON finance_direct_tax_return_challans(return_id);

CREATE INDEX IF NOT EXISTS idx_dtx_return_challans_challan
ON finance_direct_tax_return_challans(challan_id);