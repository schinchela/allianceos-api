-- ===========================================================
-- AllianceOS Finance
-- Direct Tax Challan Engine
-- Package : DTX-CHL-001
-- Migration
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_direct_tax_challans (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    financial_year_id TEXT NOT NULL,

    challan_number TEXT NOT NULL,

    challan_code TEXT NOT NULL,
    section_reference TEXT NOT NULL,
    legacy_section_reference TEXT,

    assessment_year TEXT,

    tax_period_from TEXT NOT NULL,
    tax_period_to TEXT NOT NULL,
    due_date TEXT,
    payment_date TEXT,

    cin TEXT,
    bsr_code TEXT,
    bank_reference_number TEXT,

    status TEXT NOT NULL
        CHECK (
            status IN (
                'DRAFT',
                'READY',
                'SUBMITTED',
                'PAID',
                'CANCELLED'
            )
        ),

    total_taxable_amount REAL NOT NULL DEFAULT 0,
    total_tax_amount REAL NOT NULL DEFAULT 0,
    total_surcharge_amount REAL NOT NULL DEFAULT 0,
    total_cess_amount REAL NOT NULL DEFAULT 0,
    total_interest_amount REAL NOT NULL DEFAULT 0,
    total_penalty_amount REAL NOT NULL DEFAULT 0,
    total_fee_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,

    remarks TEXT,
    metadata_json TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    created_by TEXT,
    updated_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_direct_tax_challan_lines (
    id TEXT PRIMARY KEY,

    challan_id TEXT NOT NULL,
    line_number INTEGER NOT NULL,

    source_type TEXT NOT NULL
        CHECK (
            source_type IN (
                'DIRECT_TAX_DETERMINATION',
                'VOUCHER',
                'MANUAL'
            )
        ),

    source_document_id TEXT,
    source_line_id TEXT,

    party_id TEXT,
    party_name TEXT,
    pan TEXT,

    payment_nature_code TEXT NOT NULL,
    withholding_code TEXT NOT NULL,

    challan_code TEXT NOT NULL,
    section_reference TEXT NOT NULL,
    legacy_section_reference TEXT,

    taxable_amount REAL NOT NULL DEFAULT 0,
    tax_amount REAL NOT NULL DEFAULT 0,
    surcharge_amount REAL NOT NULL DEFAULT 0,
    cess_amount REAL NOT NULL DEFAULT 0,
    interest_amount REAL NOT NULL DEFAULT 0,
    penalty_amount REAL NOT NULL DEFAULT 0,
    fee_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,

    metadata_json TEXT,

    created_at TEXT NOT NULL,
    created_by TEXT,

    FOREIGN KEY (challan_id)
        REFERENCES finance_direct_tax_challans(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_tenant
ON finance_direct_tax_challans(tenant_id, finance_tenant_id);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_org
ON finance_direct_tax_challans(organization_id);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_fy
ON finance_direct_tax_challans(financial_year_id);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_code_section
ON finance_direct_tax_challans(challan_code, section_reference);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_status
ON finance_direct_tax_challans(status);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_period
ON finance_direct_tax_challans(tax_period_from, tax_period_to);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_lines_challan
ON finance_direct_tax_challan_lines(challan_id);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_lines_source
ON finance_direct_tax_challan_lines(source_document_id, source_line_id);

CREATE INDEX IF NOT EXISTS idx_dtx_challan_lines_party
ON finance_direct_tax_challan_lines(party_id);