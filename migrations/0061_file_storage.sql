CREATE TABLE IF NOT EXISTS file_storage (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  provider TEXT NOT NULL,

  module_name TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,

  storage_key TEXT NOT NULL,

  original_file_name TEXT NOT NULL,

  mime_type TEXT,
  file_size INTEGER,

  checksum TEXT,

  uploaded_by TEXT,

  uploaded_at TEXT NOT NULL,

  is_deleted INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_file_storage_association
ON file_storage (association_id);

CREATE INDEX IF NOT EXISTS idx_file_storage_entity
ON file_storage (
  association_id,
  module_name,
  entity_type,
  entity_id
);

CREATE INDEX IF NOT EXISTS idx_file_storage_deleted
ON file_storage (
  association_id,
  is_deleted
);