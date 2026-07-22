-- AllianceOS Finance v2
-- India Legislative Data Platform classification catalogue foundation.
-- Stores canonical HSN/SAC hierarchy and source import provenance.
-- Rates remain effective-dated in a separate package.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_legislative_import_batches (
  id TEXT PRIMARY KEY,
  provider_code TEXT NOT NULL,
  country_code TEXT NOT NULL,
  law_code TEXT NOT NULL,
  law_version TEXT NOT NULL,
  dataset_type TEXT NOT NULL CHECK (
    dataset_type IN (
      'HSN',
      'SAC',
      'CLASSIFICATION_RATE',
      'NOTIFICATION',
      'OTHER'
    )
  ),
  source_authority TEXT NOT NULL,
  source_document_name TEXT NOT NULL,
  source_document_reference TEXT,
  source_document_date TEXT,
  source_version TEXT NOT NULL,
  source_url TEXT,
  checksum_sha256 TEXT,
  imported_record_count INTEGER NOT NULL DEFAULT 0,
  rejected_record_count INTEGER NOT NULL DEFAULT 0,
  validation_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
    validation_status IN (
      'PENDING',
      'VALIDATING',
      'VALID',
      'VALID_WITH_WARNINGS',
      'INVALID',
      'SUPERSEDED'
    )
  ),
  validation_report_json TEXT,
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  activated_at TEXT,
  superseded_by_batch_id TEXT,
  metadata_json TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT,
  FOREIGN KEY (superseded_by_batch_id)
    REFERENCES finance_legislative_import_batches(id)
);

CREATE INDEX IF NOT EXISTS idx_fin_leg_import_batch_scope
  ON finance_legislative_import_batches (
    provider_code,
    country_code,
    law_code,
    law_version,
    dataset_type,
    validation_status
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_import_batch_effective
  ON finance_legislative_import_batches (
    effective_from,
    effective_to
  );

CREATE TABLE IF NOT EXISTS finance_legislative_classifications (
  id TEXT PRIMARY KEY,
  import_batch_id TEXT NOT NULL,
  provider_code TEXT NOT NULL,
  country_code TEXT NOT NULL,
  law_code TEXT NOT NULL,
  law_version TEXT NOT NULL,

  classification_system TEXT NOT NULL CHECK (
    classification_system IN (
      'HSN',
      'SAC',
      'CUSTOMS_TARIFF',
      'SERVICE_ACCOUNTING_CODE'
    )
  ),
  code TEXT NOT NULL,
  normalized_code TEXT NOT NULL,
  code_length INTEGER NOT NULL,

  hierarchy_level TEXT NOT NULL CHECK (
    hierarchy_level IN (
      'SECTION',
      'CHAPTER',
      'HEADING',
      'SUBHEADING',
      'TARIFF_ITEM',
      'GROUP',
      'CLASS',
      'SUBCLASS',
      'CODE'
    )
  ),
  parent_id TEXT,
  parent_code TEXT,
  section_code TEXT,
  chapter_code TEXT,
  heading_code TEXT,
  subheading_code TEXT,
  tariff_item_code TEXT,

  short_description TEXT,
  description TEXT NOT NULL,
  search_text TEXT NOT NULL,
  keywords_json TEXT,

  unit_of_quantity_code TEXT,
  is_leaf INTEGER NOT NULL DEFAULT 0 CHECK (
    is_leaf IN (0, 1)
  ),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN (
      'DRAFT',
      'ACTIVE',
      'INACTIVE',
      'SUPERSEDED',
      'WITHDRAWN'
    )
  ),

  effective_from TEXT NOT NULL,
  effective_to TEXT,

  source_authority TEXT NOT NULL,
  source_document_reference TEXT,
  source_serial_number TEXT,
  source_note TEXT,

  replaces_classification_id TEXT,
  replaced_by_classification_id TEXT,
  metadata_json TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT,

  FOREIGN KEY (import_batch_id)
    REFERENCES finance_legislative_import_batches(id),
  FOREIGN KEY (parent_id)
    REFERENCES finance_legislative_classifications(id),
  FOREIGN KEY (replaces_classification_id)
    REFERENCES finance_legislative_classifications(id),
  FOREIGN KEY (replaced_by_classification_id)
    REFERENCES finance_legislative_classifications(id),

  UNIQUE (
    provider_code,
    country_code,
    law_code,
    law_version,
    classification_system,
    normalized_code,
    effective_from
  )
);

CREATE INDEX IF NOT EXISTS idx_fin_leg_classification_exact
  ON finance_legislative_classifications (
    provider_code,
    country_code,
    law_code,
    law_version,
    classification_system,
    normalized_code,
    status
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_classification_prefix
  ON finance_legislative_classifications (
    provider_code,
    country_code,
    law_code,
    classification_system,
    normalized_code
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_classification_parent
  ON finance_legislative_classifications (
    parent_id,
    parent_code
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_classification_hierarchy
  ON finance_legislative_classifications (
    classification_system,
    section_code,
    chapter_code,
    heading_code,
    subheading_code,
    tariff_item_code
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_classification_effective
  ON finance_legislative_classifications (
    status,
    effective_from,
    effective_to
  );

CREATE INDEX IF NOT EXISTS idx_fin_leg_classification_batch
  ON finance_legislative_classifications (
    import_batch_id
  );
