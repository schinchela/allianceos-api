CREATE TABLE IF NOT EXISTS approval_requests (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  module_key TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,

  title TEXT NOT NULL,
  description TEXT,

  requested_by TEXT,
  requested_at TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'PENDING',

  current_step INTEGER NOT NULL DEFAULT 1,
  priority TEXT NOT NULL DEFAULT 'NORMAL',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS approval_steps (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  approval_request_id TEXT NOT NULL,

  step_number INTEGER NOT NULL,
  approver_type TEXT NOT NULL DEFAULT 'ROLE',
  approver_ref TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'PENDING',

  acted_by TEXT,
  acted_at TEXT,
  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS approval_actions (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  approval_request_id TEXT NOT NULL,
  action_type TEXT NOT NULL,

  actor_id TEXT,
  remarks TEXT,

  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_approval_requests_association
ON approval_requests(association_id);

CREATE INDEX IF NOT EXISTS idx_approval_requests_module_entity
ON approval_requests(module_key, entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_approval_steps_request
ON approval_steps(approval_request_id);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0040_approval_engine',
  datetime('now')
);