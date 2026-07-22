-- ===========================================================
-- AllianceOS Finance
-- Direct Tax Mapping Engine
-- Package : DTX-045A
-- Migration
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_direct_tax_mappings (
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,

    mapping_name TEXT NOT NULL,
    mapping_code TEXT,

    mapping_type TEXT NOT NULL
        CHECK (
            mapping_type IN (
                'VENDOR',
                'CUSTOMER',
                'LEDGER',
                'LEDGER_GROUP',
                'EXPENSE_HEAD',
                'INVENTORY_GROUP',
                'GST',
                'PAN',
                'NARRATION',
                'VOUCHER_TYPE',
                'TRANSACTION_TYPE',
                'DEFAULT'
            )
        ),

    priority INTEGER NOT NULL DEFAULT 100,

    enabled INTEGER NOT NULL DEFAULT 1,

    ledger_id TEXT,
    ledger_name TEXT,
    ledger_group_id TEXT,
    ledger_group_name TEXT,

    vendor_id TEXT,
    vendor_name TEXT,

    customer_id TEXT,
    customer_name TEXT,

    party_id TEXT,
    party_name TEXT,

    expense_head TEXT,

    inventory_group_id TEXT,
    inventory_group_name TEXT,

    gst_taxability TEXT,
    gst_hsn TEXT,
    gst_sac TEXT,

    pan_status TEXT,
    pan_category TEXT,

    residency TEXT,

    transaction_type TEXT,
    voucher_type TEXT,

    narration_contains TEXT,

    amount_min REAL,
    amount_max REAL,

    tax_direction TEXT
        CHECK (
            tax_direction IS NULL OR
            tax_direction IN (
                'WITHHOLDING',
                'COLLECTION'
            )
        ),

    withholding_code TEXT NOT NULL,

    payment_nature_code TEXT NOT NULL,

    category TEXT,

    confidence REAL NOT NULL DEFAULT 1,

    effective_from TEXT,
    effective_to TEXT,

    notes TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    created_by TEXT,
    updated_by TEXT,

    metadata_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_tenant
ON finance_direct_tax_mappings(
    tenant_id,
    finance_tenant_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_org
ON finance_direct_tax_mappings(
    organization_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_type
ON finance_direct_tax_mappings(
    mapping_type
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_enabled_priority
ON finance_direct_tax_mappings(
    enabled,
    priority
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_ledger
ON finance_direct_tax_mappings(
    ledger_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_vendor
ON finance_direct_tax_mappings(
    vendor_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_customer
ON finance_direct_tax_mappings(
    customer_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_party
ON finance_direct_tax_mappings(
    party_id
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_payment_nature
ON finance_direct_tax_mappings(
    payment_nature_code
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_withholding
ON finance_direct_tax_mappings(
    withholding_code
);

CREATE INDEX IF NOT EXISTS idx_dtx_mapping_dates
ON finance_direct_tax_mappings(
    effective_from,
    effective_to
);