-- 0174_finance_tax_note_engine_foundation.sql
-- Separate statutory Tax Debit Notes and Tax Credit Notes.
-- Accounting Debit/Credit Memos remain in their existing non-tax tables.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_tax_notes (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  tax_note_type TEXT NOT NULL
    CHECK (tax_note_type IN ('TAX_DEBIT_NOTE', 'TAX_CREDIT_NOTE')),

  tax_note_number TEXT,
  tax_note_date TEXT NOT NULL,

  original_document_type TEXT NOT NULL
    CHECK (
      original_document_type IN (
        'SALES_INVOICE',
        'PURCHASE_INVOICE',
        'TAX_DEBIT_NOTE',
        'TAX_CREDIT_NOTE'
      )
    ),

  original_document_id TEXT NOT NULL,
  original_document_number TEXT,
  original_document_date TEXT,

  party_id TEXT NOT NULL,

  statutory_reason_code TEXT NOT NULL,
  statutory_reason_description TEXT,

  reference_number TEXT,
  narration TEXT,

  jurisdiction_code TEXT NOT NULL DEFAULT 'IN',
  tax_regime_code TEXT NOT NULL DEFAULT 'GST',

  place_of_supply_code TEXT,
  supply_type TEXT
    CHECK (
      supply_type IS NULL OR
      supply_type IN (
        'INTRA_STATE',
        'INTER_STATE',
        'EXPORT',
        'SEZ',
        'DEEMED_EXPORT',
        'OUTSIDE_SCOPE'
      )
    ),

  original_taxable_amount REAL NOT NULL DEFAULT 0,
  revised_taxable_amount REAL NOT NULL DEFAULT 0,
  taxable_amount_difference REAL NOT NULL DEFAULT 0,

  original_tax_amount REAL NOT NULL DEFAULT 0,
  revised_tax_amount REAL NOT NULL DEFAULT 0,
  tax_amount_difference REAL NOT NULL DEFAULT 0,

  original_gross_amount REAL NOT NULL DEFAULT 0,
  revised_gross_amount REAL NOT NULL DEFAULT 0,
  gross_amount_difference REAL NOT NULL DEFAULT 0,

  currency_code TEXT NOT NULL DEFAULT 'INR',

  legislative_version_id TEXT,
  determination_snapshot_id TEXT,

  return_period_id TEXT,
  return_period_code TEXT,

  reporting_status TEXT NOT NULL DEFAULT 'NOT_READY'
    CHECK (
      reporting_status IN (
        'NOT_READY',
        'READY',
        'REPORTED',
        'AMENDED',
        'EXCLUDED'
      )
    ),

  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (
      status IN (
        'DRAFT',
        'VALIDATED',
        'APPROVED',
        'POSTED',
        'CANCELLED'
      )
    ),

  posting_request_id TEXT,

  approved_at TEXT,
  approved_by TEXT,

  posted_at TEXT,
  posted_by TEXT,

  cancelled_at TEXT,
  cancelled_by TEXT,
  cancellation_reason TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  updated_at TEXT,
  updated_by TEXT,

  UNIQUE (
    finance_tenant_id,
    organization_id,
    tax_note_number
  )
);

CREATE TABLE IF NOT EXISTS finance_tax_note_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  tax_note_id TEXT NOT NULL,
  line_number INTEGER NOT NULL,

  original_document_line_id TEXT,

  item_type TEXT NOT NULL
    CHECK (
      item_type IN (
        'GOODS',
        'SERVICE',
        'CHARGE',
        'DISCOUNT',
        'OTHER'
      )
    ),

  item_source_id TEXT,
  description TEXT NOT NULL,

  classification_system TEXT
    CHECK (
      classification_system IS NULL OR
      classification_system IN (
        'HSN',
        'SAC',
        'CUSTOMS_TARIFF',
        'VAT_CATEGORY'
      )
    ),

  classification_id TEXT,
  classification_code TEXT,
  classification_description TEXT,

  quantity REAL NOT NULL DEFAULT 1,
  unit_code TEXT,

  original_unit_rate REAL NOT NULL DEFAULT 0,
  revised_unit_rate REAL NOT NULL DEFAULT 0,

  original_taxable_amount REAL NOT NULL DEFAULT 0,
  revised_taxable_amount REAL NOT NULL DEFAULT 0,
  taxable_amount_difference REAL NOT NULL DEFAULT 0,

  original_tax_rate REAL NOT NULL DEFAULT 0,
  revised_tax_rate REAL NOT NULL DEFAULT 0,

  original_tax_amount REAL NOT NULL DEFAULT 0,
  revised_tax_amount REAL NOT NULL DEFAULT 0,
  tax_amount_difference REAL NOT NULL DEFAULT 0,

  original_gross_amount REAL NOT NULL DEFAULT 0,
  revised_gross_amount REAL NOT NULL DEFAULT 0,
  gross_amount_difference REAL NOT NULL DEFAULT 0,

  tax_treatment_code TEXT,
  tax_profile_id TEXT,

  reverse_charge_applicable INTEGER NOT NULL DEFAULT 0
    CHECK (reverse_charge_applicable IN (0, 1)),

  cess_applicable INTEGER NOT NULL DEFAULT 0
    CHECK (cess_applicable IN (0, 1)),

  revenue_or_expense_account_id TEXT,
  party_control_account_id TEXT,

  cgst_account_id TEXT,
  sgst_account_id TEXT,
  igst_account_id TEXT,
  cess_account_id TEXT,

  legislative_version_id TEXT,
  determination_snapshot_id TEXT,
  reporting_mapping_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  updated_at TEXT,
  updated_by TEXT,

  FOREIGN KEY (tax_note_id)
    REFERENCES finance_tax_notes(id)
    ON DELETE CASCADE,

  UNIQUE (tax_note_id, line_number)
);

CREATE TABLE IF NOT EXISTS finance_tax_note_tax_components (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  tax_note_id TEXT NOT NULL,
  tax_note_line_id TEXT NOT NULL,

  component_code TEXT NOT NULL
    CHECK (
      component_code IN (
        'CGST',
        'SGST',
        'IGST',
        'UTGST',
        'CESS',
        'OTHER'
      )
    ),

  original_rate REAL NOT NULL DEFAULT 0,
  revised_rate REAL NOT NULL DEFAULT 0,

  original_amount REAL NOT NULL DEFAULT 0,
  revised_amount REAL NOT NULL DEFAULT 0,
  amount_difference REAL NOT NULL DEFAULT 0,

  tax_account_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (tax_note_id)
    REFERENCES finance_tax_notes(id)
    ON DELETE CASCADE,

  FOREIGN KEY (tax_note_line_id)
    REFERENCES finance_tax_note_lines(id)
    ON DELETE CASCADE,

  UNIQUE (
    tax_note_line_id,
    component_code
  )
);

CREATE TABLE IF NOT EXISTS finance_tax_note_events (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  tax_note_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_payload TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (tax_note_id)
    REFERENCES finance_tax_notes(id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_finance_tax_notes_scope
  ON finance_tax_notes (
    tenant_id,
    finance_tenant_id,
    organization_id,
    financial_year_id
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_notes_type_status_date
  ON finance_tax_notes (
    tax_note_type,
    status,
    tax_note_date
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_notes_party
  ON finance_tax_notes (
    organization_id,
    party_id,
    tax_note_date
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_notes_original_document
  ON finance_tax_notes (
    original_document_type,
    original_document_id
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_notes_reporting
  ON finance_tax_notes (
    return_period_id,
    reporting_status
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_note_lines_note
  ON finance_tax_note_lines (
    tax_note_id,
    line_number
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_note_lines_classification
  ON finance_tax_note_lines (
    classification_system,
    classification_code
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_note_components_line
  ON finance_tax_note_tax_components (
    tax_note_line_id,
    component_code
  );

CREATE INDEX IF NOT EXISTS idx_finance_tax_note_events_note
  ON finance_tax_note_events (
    tax_note_id,
    created_at
  );

