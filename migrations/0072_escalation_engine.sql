-- =====================================================
-- ESCALATION POLICIES
-- =====================================================
CREATE TABLE IF NOT EXISTS approvals_escalation_policies (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  module TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  enabled INTEGER DEFAULT 1,
  sla_duration_minutes INTEGER DEFAULT 1440,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- ESCALATION RULES
-- =====================================================
CREATE TABLE IF NOT EXISTS approvals_escalation_rules (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL,
  level_number INTEGER NOT NULL,
  trigger_after_minutes INTEGER NOT NULL,
  action_type TEXT NOT NULL,
  target_type TEXT,
  target_value TEXT,
  message TEXT
);

-- =====================================================
-- ESCALATION INSTANCES
-- =====================================================
CREATE TABLE IF NOT EXISTS approvals_escalation_instances (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  current_level INTEGER DEFAULT 0,
  status TEXT DEFAULT 'ACTIVE',
  next_trigger_at DATETIME,
  last_escalated_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- ESCALATION EVENTS
-- (you already had this but we make it consistent)
-- =====================================================
CREATE TABLE IF NOT EXISTS approvals_escalation_events (
  id TEXT PRIMARY KEY,
  instance_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);