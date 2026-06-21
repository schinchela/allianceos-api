CREATE TABLE IF NOT EXISTS communication_campaigns (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,

  campaign_name TEXT NOT NULL,

  template_id TEXT NOT NULL,

  channel TEXT NOT NULL,

  audience_type TEXT NOT NULL DEFAULT 'ALL_MEMBERS',

  segment_id TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  scheduled_at TEXT,
  sent_at TEXT,

  total_recipients INTEGER DEFAULT 0,
  delivered_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);


-- Repair table shape created by 0025_communications_engine before seeded insert.
ALTER TABLE communication_campaigns ADD COLUMN total_recipients INTEGER DEFAULT 0;
ALTER TABLE communication_campaigns ADD COLUMN delivered_count INTEGER DEFAULT 0;
ALTER TABLE communication_campaigns ADD COLUMN failed_count INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_campaign_association
ON communication_campaigns(association_id);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0027_communication_campaigns',
  datetime('now')
);

INSERT OR IGNORE INTO communication_campaigns (
  id,
  association_id,
  campaign_name,
  template_id,
  channel,
  audience_type,
  status,
  total_recipients,
  delivered_count,
  failed_count,
  created_at,
  updated_at
)
VALUES
(
  'cmp_renewal_june',
  'assoc_utkal_chamber',
  'June Renewal Drive',
  'tpl_renewal_email',
  'EMAIL',
  'ALL_MEMBERS',
  'SENT',
  120,
  117,
  3,
  datetime('now'),
  datetime('now')
);