CREATE TABLE IF NOT EXISTS approval_policies (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  policy_code TEXT NOT NULL,
  policy_name TEXT NOT NULL,
  description TEXT,

  module_key TEXT NOT NULL,
  entity_type TEXT NOT NULL,

  priority INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,

  condition_json TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_approval_policies_code
ON approval_policies (association_id, policy_code);

CREATE INDEX IF NOT EXISTS idx_approval_policies_module_entity
ON approval_policies (association_id, module_key, entity_type);

CREATE TABLE IF NOT EXISTS approval_policy_steps (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  policy_id TEXT NOT NULL,
  step_number INTEGER NOT NULL,
  step_name TEXT NOT NULL,

  authority_type TEXT NOT NULL DEFAULT 'ROLE',
  authority_ref TEXT NOT NULL,

  approval_mode TEXT NOT NULL DEFAULT 'SINGLE',
  required_count INTEGER NOT NULL DEFAULT 1,

  is_mandatory INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_approval_policy_steps_policy
ON approval_policy_steps (association_id, policy_id, step_number);

CREATE INDEX IF NOT EXISTS idx_approval_policy_steps_authority
ON approval_policy_steps (association_id, authority_type, authority_ref);