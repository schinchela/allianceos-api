CREATE TABLE IF NOT EXISTS incorporation_types (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);


-- Repair legacy incorporation type table created in 0012_incorporation_types.
ALTER TABLE incorporation_types ADD COLUMN association_id TEXT;
ALTER TABLE incorporation_types ADD COLUMN name TEXT;
ALTER TABLE incorporation_types ADD COLUMN status TEXT DEFAULT 'ACTIVE';
UPDATE incorporation_types SET name = type_name WHERE name IS NULL AND type_name IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_incorporation_types_association
ON incorporation_types(association_id);

INSERT OR IGNORE INTO incorporation_types (
  id,
  association_id,
  name,
  status,
  sort_order,
  created_at,
  updated_at
)
VALUES
('inc_private_limited','assoc_utkal_chamber','Private Limited','ACTIVE',1,datetime('now'),datetime('now')),
('inc_public_limited','assoc_utkal_chamber','Public Limited','ACTIVE',2,datetime('now'),datetime('now')),
('inc_llp','assoc_utkal_chamber','Limited Liability Partnership','ACTIVE',3,datetime('now'),datetime('now')),
('inc_partnership','assoc_utkal_chamber','Partnership','ACTIVE',4,datetime('now'),datetime('now')),
('inc_proprietorship','assoc_utkal_chamber','Proprietorship','ACTIVE',5,datetime('now'),datetime('now')),
('inc_trust','assoc_utkal_chamber','Trust','ACTIVE',6,datetime('now'),datetime('now')),
('inc_society','assoc_utkal_chamber','Society','ACTIVE',7,datetime('now'),datetime('now')),
('inc_section_8','assoc_utkal_chamber','Section 8 Company','ACTIVE',8,datetime('now'),datetime('now')),
('inc_government','assoc_utkal_chamber','Government Entity','ACTIVE',9,datetime('now'),datetime('now')),
('inc_psu','assoc_utkal_chamber','Public Sector Undertaking','ACTIVE',10,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0030_incorporation_types',
  datetime('now')
);