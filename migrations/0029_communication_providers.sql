CREATE TABLE IF NOT EXISTS communication_providers (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  provider_type TEXT NOT NULL,
  provider_name TEXT NOT NULL,

  api_key TEXT,
  api_secret TEXT,

  sender_name TEXT,
  sender_email TEXT,

  sender_id TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_provider_association
ON communication_providers(association_id);

CREATE INDEX IF NOT EXISTS idx_provider_type
ON communication_providers(provider_type);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0029_communication_providers',
  datetime('now')
);