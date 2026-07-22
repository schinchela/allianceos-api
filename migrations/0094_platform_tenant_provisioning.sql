ALTER TABLE associations ADD COLUMN database_name TEXT;
ALTER TABLE associations ADD COLUMN database_identifier TEXT;

CREATE TABLE IF NOT EXISTS tenant_provisioning (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL UNIQUE,
  database_name TEXT,
  database_identifier TEXT,
  database_type TEXT NOT NULL DEFAULT 'D1',
  status TEXT NOT NULL DEFAULT 'PENDING',
  last_migration_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenant_provisioning_association
ON tenant_provisioning (association_id);

INSERT OR IGNORE INTO tenant_provisioning (
  id,
  association_id,
  database_name,
  database_identifier,
  database_type,
  status
)
SELECT
  'tp_' || id,
  id,
  'allianceos_' || slug,
  NULL,
  'D1',
  'ACTIVE'
FROM associations;

UPDATE associations
SET database_name = 'allianceos_' || slug
WHERE database_name IS NULL;