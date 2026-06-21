CREATE TABLE IF NOT EXISTS approval_engine_requests (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  policy_id TEXT,
  policy_code TEXT,

  module_key TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,

  title TEXT NOT NULL,
  description TEXT,

  requested_by TEXT,
  requested_at TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'PENDING',
  current_step_number INTEGER NOT NULL DEFAULT 1,
  priority TEXT NOT NULL DEFAULT 'NORMAL',

  source_payload_json TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_approval_engine_requests_association
ON approval_engine_requests (association_id);

CREATE INDEX IF NOT EXISTS idx_approval_engine_requests_entity
ON approval_engine_requests (association_id, module_key, entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_approval_engine_requests_status
ON approval_engine_requests (association_id, status);

CREATE TABLE IF NOT EXISTS approval_engine_steps (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  approval_request_id TEXT NOT NULL,
  policy_step_id TEXT,

  step_number INTEGER NOT NULL,
  step_name TEXT NOT NULL,

  authority_type TEXT NOT NULL,
  authority_ref TEXT NOT NULL,

  approval_mode TEXT NOT NULL DEFAULT 'SINGLE',
  required_count INTEGER NOT NULL DEFAULT 1,

  status TEXT NOT NULL DEFAULT 'PENDING',

  acted_by TEXT,
  acted_at TEXT,
  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_approval_engine_steps_request
ON approval_engine_steps (association_id, approval_request_id, step_number);

CREATE INDEX IF NOT EXISTS idx_approval_engine_steps_authority
ON approval_engine_steps (association_id, authority_type, authority_ref, status);

CREATE TABLE IF NOT EXISTS approval_engine_history (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  approval_request_id TEXT NOT NULL,
  approval_step_id TEXT,

  action TEXT NOT NULL,
  action_by TEXT,
  action_at TEXT NOT NULL,

  remarks TEXT,
  metadata_json TEXT,

  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_approval_engine_history_request
ON approval_engine_history (association_id, approval_request_id, action_at);