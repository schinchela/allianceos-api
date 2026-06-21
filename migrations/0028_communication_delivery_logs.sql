CREATE TABLE IF NOT EXISTS communication_delivery_logs (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  campaign_id TEXT,
  template_id TEXT,

  recipient_name TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,

  channel TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'QUEUED',

  provider_message_id TEXT,

  sent_at TEXT,
  delivered_at TEXT,
  opened_at TEXT,

  error_message TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_delivery_logs_association
ON communication_delivery_logs(association_id);

CREATE INDEX IF NOT EXISTS idx_delivery_logs_campaign
ON communication_delivery_logs(campaign_id);

CREATE INDEX IF NOT EXISTS idx_delivery_logs_status
ON communication_delivery_logs(status);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0028_communication_delivery_logs',
  datetime('now')
);