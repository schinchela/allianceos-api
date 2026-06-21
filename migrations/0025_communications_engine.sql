CREATE TABLE IF NOT EXISTS communication_providers (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  provider_type TEXT NOT NULL, -- EMAIL, SMS, WHATSAPP
  provider_name TEXT NOT NULL, -- MOCK, RESEND, SENDGRID, MSG91, META_WHATSAPP

  config_json TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS communication_templates (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  channel TEXT NOT NULL, -- EMAIL, SMS, WHATSAPP
  template_name TEXT NOT NULL,
  subject TEXT,
  body TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS communication_campaigns (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  campaign_name TEXT NOT NULL,
  channel TEXT NOT NULL,
  template_id TEXT,

  audience_type TEXT DEFAULT 'MANUAL', -- MANUAL, SEGMENT, ALL_MEMBERS
  segment_id TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, SENT, FAILED

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS communication_logs (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  campaign_id TEXT,

  channel TEXT NOT NULL,
  recipient_name TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,

  subject TEXT,
  message_body TEXT NOT NULL,

  provider_name TEXT,
  provider_message_id TEXT,

  status TEXT NOT NULL DEFAULT 'QUEUED', -- QUEUED, SENT, FAILED
  error_message TEXT,

  sent_at TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_communication_templates_association
ON communication_templates(association_id);

CREATE INDEX IF NOT EXISTS idx_communication_campaigns_association
ON communication_campaigns(association_id);

CREATE INDEX IF NOT EXISTS idx_communication_logs_association
ON communication_logs(association_id);

CREATE INDEX IF NOT EXISTS idx_communication_logs_channel
ON communication_logs(channel);

CREATE INDEX IF NOT EXISTS idx_communication_logs_status
ON communication_logs(status);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0025_communications_engine', datetime('now'));