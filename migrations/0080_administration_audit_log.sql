CREATE TABLE IF NOT EXISTS administration_audit_log (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  module_key TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,

  action TEXT NOT NULL,
  action_label TEXT,

  actor_id TEXT,
  actor_name TEXT,
  actor_email TEXT,

  before_json TEXT,
  after_json TEXT,
  metadata_json TEXT,

  remarks TEXT,

  ip_address TEXT,
  user_agent TEXT,

  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_administration_audit_log_association
ON administration_audit_log (association_id, created_at);

CREATE INDEX IF NOT EXISTS idx_administration_audit_log_entity
ON administration_audit_log (association_id, module_key, entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_administration_audit_log_actor
ON administration_audit_log (association_id, actor_id);

CREATE INDEX IF NOT EXISTS idx_administration_audit_log_action
ON administration_audit_log (association_id, action);