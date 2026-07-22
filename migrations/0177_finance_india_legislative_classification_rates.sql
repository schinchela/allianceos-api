-- AllianceOS Finance v2
-- India Legislative Data Platform classification-rate foundation.
-- Stores effective-dated GST rate entries separately from HSN/SAC classifications.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_legislative_classification_rates (
  id TEXT PRIMARY KEY,
  import_batch_id TEXT NOT NULL,

  provider_code TEXT NOT NULL,
  country_code TEXT NOT NULL,
  law_code TEXT NOT NULL,
  law_version TEXT NOT NULL,

  classification_id TEXT,
  classification_system TEXT NOT NULL CHECK (
    classification_system IN (
      'HSN',
      'SAC',
      'CUSTOMS_TARIFF',
      'SERVICE_ACCOUNTING_CODE'
    )
  ),
  classification_code TEXT NOT NULL,
  normalized_classification_code TEXT NOT NULL,
  match_scope TEXT NOT NULL DEFAULT 'EXACT' CHECK (
    match_scope IN (
      'EXACT',
      'PREFIX',
      'CHAPTER',
      'HEADING',
      'SUBHEADING',
      'TARIFF_ITEM',
      'GROUP',
      'CLASS',
      'CODE'
    )
  ),

  rate_entry_type TEXT NOT NULL CHECK (
    rate_entry_type IN (
      'STANDARD',
      'CONCESSIONAL',
      'NIL_RATED',
      'EXEMPT',
      'NON_TAXABLE',
      'ZERO_RATED',
      'SPECIAL',
      'CESS_ONLY'
    )
  ),
  taxability TEXT NOT NULL CHECK (
    taxability IN (
      'TAXABLE',
      'NIL_RATED',
      'EXEMPT',
      'NON_TAXABLE',
      'ZERO_RATED',
      'OUTSIDE_SCOPE'
    )
  ),

  total_gst_rate REAL NOT NULL DEFAULT 0,
  cgst_rate REAL NOT NULL DEFAULT 0,
  sgst_rate REAL NOT NULL DEFAULT 0,
  igst_rate REAL NOT NULL DEFAULT 0,
  utgst_rate REAL NOT NULL DEFAULT 0,

  cess_rate REAL,
  cess_amount REAL,
  cess_unit_code TEXT,
  cess_calculation_basis TEXT CHECK (
    cess_calculation_basis IS NULL
    OR cess_calculation_basis IN (
      'PERCENTAGE_OF_VALUE',
      'FIXED_PER_UNIT',
      'PERCENTAGE_PLUS_FIXED',
      'OTHER'
    )
  ),

  reverse_charge_applicable INTEGER NOT NULL DEFAULT 0 CHECK (
    reverse_charge_applicable IN (0, 1)
  ),
  reverse_charge_category TEXT,
  input_tax_credit_allowed INTEGER CHECK (
    input_tax_credit_allowed IS NULL
    OR input_tax_credit_allowed IN (0, 1)
  ),

  schedule_code TEXT,
  schedule_name TEXT,
  notification_number TEXT NOT NULL,
  notification_date TEXT,
  notification_serial_number TEXT,
  notification_serial_key TEXT NOT NULL DEFAULT '',
  notification_entry_description TEXT,

  condition_expression_json TEXT,
  required_conditions_json TEXT,
  excluded_conditions_json TEXT,
  explanation TEXT,

  effective_from TEXT NOT NULL,
  effective_to TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN (
      'DRAFT',
      'ACTIVE',
      'INACTIVE',
      'SUPERSEDED',
      'WITHDRAWN'
    )
  ),

  amends_rate_id TEXT,
  supersedes_rate_id TEXT,
  superseded_by_rate_id TEXT,

  source_authority TEXT NOT NULL,
  source_document_reference TEXT,
  source_note TEXT,
  metadata_json TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT,

  FOREIGN KEY (import_batch_id)
    REFERENCES finance_legislative_import_batches(id),
  FOREIGN KEY (classification_id)
    REFERENCES finance_legislative_classifications(id),
  FOREIGN KEY (amends_rate_id)
    REFERENCES finance_legislative_classification_rates(id),
  FOREIGN KEY (supersedes_rate_id)
    REFERENCES finance_legislative_classification_rates(id),
  FOREIGN KEY (superseded_by_rate_id)
    REFERENCES finance_legislative_classification_rates(id),

  UNIQUE (
    provider_code,
    country_code,
    law_code,
    law_version,
    classification_system,
    normalized_classification_code,
    notification_number,
    notification_serial_key,
    effective_from
  )
);

CREATE INDEX IF NOT EXISTS idx_fin_leg_class_rate_exact
  ON finance_legislative_classification_rates (
    provider_code,
    country_code,
    law_code,
    law_version,
    classification_system,
    normalized_classification_code,
    status
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_class_rate_effective
  ON finance_legislative_classification_rates (
    status,
    effective_from,
    effective_to
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_class_rate_notification
  ON finance_legislative_classification_rates (
    notification_number,
    notification_serial_key
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_class_rate_classification
  ON finance_legislative_classification_rates (
    classification_id
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_class_rate_batch
  ON finance_legislative_classification_rates (
    import_batch_id
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_class_rate_taxability
  ON finance_legislative_classification_rates (
    taxability,
    rate_entry_type,
    reverse_charge_applicable
  );
