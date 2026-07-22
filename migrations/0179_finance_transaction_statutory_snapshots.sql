-- AllianceOS Finance v2
-- Immutable transaction-line statutory determination snapshots.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_transaction_statutory_snapshots (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  document_type TEXT NOT NULL CHECK (
    document_type IN (
      'SALES_INVOICE',
      'TAX_DEBIT_NOTE',
      'TAX_CREDIT_NOTE'
    )
  ),
  document_id TEXT NOT NULL,
  document_line_id TEXT NOT NULL,
  document_line_number INTEGER NOT NULL,

  provider_code TEXT NOT NULL,
  country_code TEXT NOT NULL,
  law_code TEXT NOT NULL,
  law_version TEXT NOT NULL,

  transaction_date TEXT NOT NULL,
  classification_system TEXT NOT NULL CHECK (
    classification_system IN ('HSN', 'SAC')
  ),
  requested_classification_code TEXT NOT NULL,

  resolved_classification_id TEXT NOT NULL,
  resolved_classification_code TEXT NOT NULL,
  resolved_classification_description TEXT NOT NULL,
  resolved_classification_effective_from TEXT NOT NULL,
  resolved_classification_effective_to TEXT,

  selected_rate_id TEXT NOT NULL,
  selected_rate_effective_from TEXT NOT NULL,
  selected_rate_effective_to TEXT,

  taxability TEXT NOT NULL,
  rate_entry_type TEXT NOT NULL,

  total_gst_rate REAL NOT NULL,
  cgst_rate REAL NOT NULL,
  sgst_rate REAL NOT NULL,
  igst_rate REAL NOT NULL,
  utgst_rate REAL NOT NULL,

  cess_rate REAL,
  cess_amount REAL,
  cess_unit_code TEXT,
  cess_calculation_basis TEXT,

  reverse_charge_applicable INTEGER NOT NULL CHECK (
    reverse_charge_applicable IN (0, 1)
  ),
  reverse_charge_category TEXT,
  input_tax_credit_allowed INTEGER CHECK (
    input_tax_credit_allowed IS NULL
    OR input_tax_credit_allowed IN (0, 1)
  ),

  notification_number TEXT NOT NULL,
  notification_date TEXT,
  notification_serial_number TEXT,

  determination_version TEXT NOT NULL,
  determination_json TEXT NOT NULL,
  determination_hash TEXT NOT NULL,

  snapshot_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    snapshot_status IN (
      'ACTIVE',
      'SUPERSEDED',
      'REVERSED'
    )
  ),

  created_at TEXT NOT NULL,
  created_by TEXT,

  UNIQUE (
    tenant_id,
    finance_tenant_id,
    organization_id,
    document_type,
    document_id,
    document_line_id,
    snapshot_status
  )
);

CREATE INDEX IF NOT EXISTS idx_fin_txn_stat_snapshot_document
  ON finance_transaction_statutory_snapshots (
    tenant_id,
    finance_tenant_id,
    organization_id,
    document_type,
    document_id,
    snapshot_status
  );

CREATE INDEX IF NOT EXISTS idx_fin_txn_stat_snapshot_classification
  ON finance_transaction_statutory_snapshots (
    resolved_classification_id,
    resolved_classification_code
  );

CREATE INDEX IF NOT EXISTS idx_fin_txn_stat_snapshot_rate
  ON finance_transaction_statutory_snapshots (
    selected_rate_id
  );

CREATE INDEX IF NOT EXISTS idx_fin_txn_stat_snapshot_notification
  ON finance_transaction_statutory_snapshots (
    notification_number,
    notification_serial_number
  );
