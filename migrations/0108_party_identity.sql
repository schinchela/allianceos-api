CREATE TABLE IF NOT EXISTS parties (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  party_code TEXT NOT NULL,
  display_name TEXT NOT NULL,
  legal_name TEXT,

  party_kind TEXT NOT NULL DEFAULT 'ORGANIZATION',
  status TEXT NOT NULL DEFAULT 'ACTIVE',

  version INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  UNIQUE (tenant_id, party_code),

  CHECK (party_kind IN ('ORGANIZATION', 'INDIVIDUAL')),
  CHECK (status IN ('ACTIVE', 'INACTIVE', 'BLOCKED', 'ARCHIVED'))
);

CREATE INDEX IF NOT EXISTS idx_parties_tenant
ON parties (tenant_id);

CREATE INDEX IF NOT EXISTS idx_parties_status
ON parties (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_parties_code
ON parties (tenant_id, party_code);

CREATE INDEX IF NOT EXISTS idx_parties_display_name
ON parties (tenant_id, display_name);

CREATE TABLE IF NOT EXISTS party_relationships (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  from_party_id TEXT NOT NULL,
  relationship_type TEXT NOT NULL,
  to_party_id TEXT NOT NULL,

  effective_from TEXT,
  effective_to TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  version INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  UNIQUE (
    tenant_id,
    from_party_id,
    relationship_type,
    to_party_id
  ),

  FOREIGN KEY (from_party_id)
    REFERENCES parties(id),

  FOREIGN KEY (to_party_id)
    REFERENCES parties(id),

  CHECK (status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED'))
);

CREATE INDEX IF NOT EXISTS idx_party_relationships_tenant
ON party_relationships (tenant_id);

CREATE INDEX IF NOT EXISTS idx_party_relationships_from
ON party_relationships (tenant_id, from_party_id);

CREATE INDEX IF NOT EXISTS idx_party_relationships_to
ON party_relationships (tenant_id, to_party_id);

CREATE INDEX IF NOT EXISTS idx_party_relationships_type
ON party_relationships (tenant_id, relationship_type);

CREATE INDEX IF NOT EXISTS idx_party_relationships_status
ON party_relationships (tenant_id, status);