CREATE TABLE IF NOT EXISTS workflow_definitions (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  workflow_code TEXT NOT NULL,
  workflow_name TEXT NOT NULL,

  module_key TEXT NOT NULL,
  entity_type TEXT NOT NULL,

  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workflow_steps (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  workflow_id TEXT NOT NULL,

  step_number INTEGER NOT NULL,
  step_name TEXT NOT NULL,

  approver_type TEXT NOT NULL DEFAULT 'ROLE',
  approver_role TEXT,
  approver_user_id TEXT,

  is_mandatory INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_workflow_definitions_association
ON workflow_definitions (association_id);

CREATE INDEX IF NOT EXISTS idx_workflow_definitions_entity
ON workflow_definitions (association_id, module_key, entity_type);

CREATE INDEX IF NOT EXISTS idx_workflow_definitions_active
ON workflow_definitions (association_id, is_active);

CREATE INDEX IF NOT EXISTS idx_workflow_steps_workflow
ON workflow_steps (association_id, workflow_id);

CREATE INDEX IF NOT EXISTS idx_workflow_steps_order
ON workflow_steps (association_id, workflow_id, step_number);