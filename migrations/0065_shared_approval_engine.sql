CREATE TABLE IF NOT EXISTS approval_requests (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  source_module TEXT NOT NULL,
  source_entity_type TEXT NOT NULL,
  source_entity_id TEXT NOT NULL,

  request_title TEXT NOT NULL,
  request_description TEXT,

  requested_by TEXT,
  requested_at TEXT NOT NULL,

  current_status TEXT NOT NULL DEFAULT 'PENDING',

  completed_at TEXT,
  cancelled_at TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS approval_steps (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,
  approval_request_id TEXT NOT NULL,

  step_number INTEGER NOT NULL DEFAULT 1,
  approver_user_id TEXT,
  approver_role TEXT,

  status TEXT NOT NULL DEFAULT 'PENDING',

  action_by TEXT,
  action_at TEXT,
  comments TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (approval_request_id)
    REFERENCES approval_requests(id)
);

CREATE TABLE IF NOT EXISTS approval_actions (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,
  approval_request_id TEXT NOT NULL,
  approval_step_id TEXT,

  action TEXT NOT NULL,
  action_by TEXT,
  action_at TEXT NOT NULL,
  comments TEXT,

  created_at TEXT NOT NULL,

  FOREIGN KEY (approval_request_id)
    REFERENCES approval_requests(id),
  FOREIGN KEY (approval_step_id)
    REFERENCES approval_steps(id)
);


-- Repair approval table created by 0040_approval_engine before shared approval engine indexes.
ALTER TABLE approval_requests ADD COLUMN source_module TEXT;
ALTER TABLE approval_requests ADD COLUMN source_entity_type TEXT;
ALTER TABLE approval_requests ADD COLUMN source_entity_id TEXT;
ALTER TABLE approval_requests ADD COLUMN request_title TEXT;
ALTER TABLE approval_requests ADD COLUMN request_description TEXT;
ALTER TABLE approval_requests ADD COLUMN current_status TEXT DEFAULT 'PENDING';
ALTER TABLE approval_requests ADD COLUMN completed_at TEXT;
ALTER TABLE approval_requests ADD COLUMN cancelled_at TEXT;
UPDATE approval_requests SET source_module = module_key WHERE source_module IS NULL AND module_key IS NOT NULL;
UPDATE approval_requests SET source_entity_type = entity_type WHERE source_entity_type IS NULL AND entity_type IS NOT NULL;
UPDATE approval_requests SET source_entity_id = entity_id WHERE source_entity_id IS NULL AND entity_id IS NOT NULL;
UPDATE approval_requests SET request_title = title WHERE request_title IS NULL AND title IS NOT NULL;
UPDATE approval_requests SET request_description = description WHERE request_description IS NULL AND description IS NOT NULL;
UPDATE approval_requests SET current_status = status WHERE current_status IS NULL AND status IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_approval_requests_association
ON approval_requests (association_id);

CREATE INDEX IF NOT EXISTS idx_approval_requests_source
ON approval_requests (
  association_id,
  source_module,
  source_entity_type,
  source_entity_id
);

CREATE INDEX IF NOT EXISTS idx_approval_requests_status
ON approval_requests (association_id, current_status);

CREATE INDEX IF NOT EXISTS idx_approval_steps_request
ON approval_steps (approval_request_id);

CREATE INDEX IF NOT EXISTS idx_approval_steps_status
ON approval_steps (association_id, status);

CREATE INDEX IF NOT EXISTS idx_approval_actions_request
ON approval_actions (approval_request_id);