-- ===========================================================
-- AllianceOS Finance
-- Direct Tax Certificate Management
-- Package : DTX-044A
-- Migration
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_direct_tax_certificates (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    financial_year_id TEXT NOT NULL,

    certificate_number TEXT NOT NULL,

    certificate_type TEXT NOT NULL
        CHECK (certificate_type IN ('LOWER', 'NIL')),

    authority_name TEXT,
    authority_reference TEXT,
    authority_order_number TEXT,

    party_id TEXT,
    party_code TEXT,
    party_name TEXT NOT NULL,
    pan TEXT,
    tan TEXT,
    residency TEXT,

    withholding_code TEXT NOT NULL,
    payment_nature_code TEXT NOT NULL,
    section_reference TEXT,
    tax_mechanism TEXT NOT NULL,

    issue_date TEXT,
    effective_from TEXT NOT NULL,
    effective_to TEXT NOT NULL,

    approved_rate_percent REAL,
    approved_amount_limit REAL,
    consumed_amount REAL NOT NULL DEFAULT 0,
    remaining_amount REAL,

    currency_code TEXT NOT NULL DEFAULT 'INR',

    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (
            status IN (
                'DRAFT',
                'ACTIVE',
                'EXPIRED',
                'CANCELLED',
                'FULLY_UTILIZED'
            )
        ),

    cancelled_at TEXT,
    expired_at TEXT,
    remarks TEXT,

    certificate_document_id TEXT,
    certificate_document_name TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    created_by TEXT,
    updated_by TEXT,

    metadata_json TEXT
);

CREATE TABLE IF NOT EXISTS finance_direct_tax_certificate_consumptions (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    financial_year_id TEXT NOT NULL,

    certificate_id TEXT NOT NULL,

    source_module TEXT,
    source_document_id TEXT,
    source_document_number TEXT,
    source_document_date TEXT,

    party_id TEXT,
    party_name TEXT,
    pan TEXT,

    withholding_code TEXT,
    payment_nature_code TEXT,

    transaction_amount REAL NOT NULL DEFAULT 0,
    eligible_amount REAL NOT NULL DEFAULT 0,
    consumed_amount REAL NOT NULL DEFAULT 0,

    currency_code TEXT NOT NULL DEFAULT 'INR',

    consumption_status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (
            consumption_status IN (
                'ACTIVE',
                'REVERSED',
                'CANCELLED'
            )
        ),

    reversed_at TEXT,
    reversal_reason TEXT,

    created_at TEXT NOT NULL,
    created_by TEXT,

    metadata_json TEXT,

    FOREIGN KEY (certificate_id)
        REFERENCES finance_direct_tax_certificates(id)
);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_tenant
ON finance_direct_tax_certificates(tenant_id, finance_tenant_id);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_party
ON finance_direct_tax_certificates(party_id);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_pan
ON finance_direct_tax_certificates(pan);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_number
ON finance_direct_tax_certificates(certificate_number);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_status
ON finance_direct_tax_certificates(status);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_withholding
ON finance_direct_tax_certificates(withholding_code);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_payment_nature
ON finance_direct_tax_certificates(payment_nature_code);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_dates
ON finance_direct_tax_certificates(effective_from, effective_to);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_consumption_cert
ON finance_direct_tax_certificate_consumptions(certificate_id);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_consumption_source
ON finance_direct_tax_certificate_consumptions(source_module, source_document_id);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_consumption_party
ON finance_direct_tax_certificate_consumptions(party_id);

CREATE INDEX IF NOT EXISTS idx_dtx_cert_consumption_status
ON finance_direct_tax_certificate_consumptions(consumption_status);