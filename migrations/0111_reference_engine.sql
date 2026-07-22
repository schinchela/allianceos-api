CREATE TABLE IF NOT EXISTS reference_recent_items (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,

  provider_key TEXT NOT NULL,
  reference_id TEXT NOT NULL,

  title TEXT NOT NULL,
  subtitle TEXT,
  badge TEXT,

  last_used_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE (
    tenant_id,
    user_id,
    provider_key,
    reference_id
  )
);

CREATE INDEX IF NOT EXISTS idx_reference_recent_items_user
ON reference_recent_items (
  tenant_id,
  user_id,
  provider_key,
  last_used_at
);

CREATE TABLE IF NOT EXISTS reference_favorites (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,

  provider_key TEXT NOT NULL,
  reference_id TEXT NOT NULL,

  title TEXT NOT NULL,
  subtitle TEXT,
  badge TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE (
    tenant_id,
    user_id,
    provider_key,
    reference_id
  )
);

CREATE INDEX IF NOT EXISTS idx_reference_favorites_user
ON reference_favorites (
  tenant_id,
  user_id,
  provider_key,
  created_at
);