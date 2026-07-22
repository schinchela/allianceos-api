CREATE TABLE IF NOT EXISTS geography_regions (
  id TEXT PRIMARY KEY,

  country_code TEXT NOT NULL,

  region_type TEXT NOT NULL,
  region_code TEXT NOT NULL,
  region_name TEXT NOT NULL,

  parent_region_id TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (parent_region_id)
    REFERENCES geography_regions(id)
    ON DELETE CASCADE,

  CHECK (
    region_type IN (
      'COUNTRY',
      'STATE',
      'PROVINCE',
      'DISTRICT',
      'COUNTY',
      'CITY',
      'POSTAL_CODE'
    )
  ),

  CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_geography_region_unique
ON geography_regions (
  country_code,
  region_type,
  region_code
);

CREATE INDEX IF NOT EXISTS idx_geography_region_country_type
ON geography_regions (
  country_code,
  region_type
);

CREATE INDEX IF NOT EXISTS idx_geography_region_parent
ON geography_regions (
  parent_region_id
);