CREATE TABLE IF NOT EXISTS communication_defaults (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  default_key TEXT NOT NULL,
  default_name TEXT NOT NULL,
  template_id TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_communication_defaults_association
ON communication_defaults(association_id);

INSERT OR IGNORE INTO communication_defaults (
  id,
  association_id,
  default_key,
  default_name,
  template_id,
  is_active,
  created_at,
  updated_at
)
VALUES
('def_welcome_member','assoc_utkal_chamber','WELCOME_MEMBER','Welcome Member','tpl_welcome_email',1,datetime('now'),datetime('now')),
('def_application_approved','assoc_utkal_chamber','APPLICATION_APPROVED','Application Approved',NULL,1,datetime('now'),datetime('now')),
('def_application_rejected','assoc_utkal_chamber','APPLICATION_REJECTED','Application Rejected',NULL,1,datetime('now'),datetime('now')),
('def_renewal_reminder','assoc_utkal_chamber','RENEWAL_REMINDER','Renewal Reminder','tpl_renewal_email',1,datetime('now'),datetime('now')),
('def_document_expiry','assoc_utkal_chamber','DOCUMENT_EXPIRY','Document Expiry Reminder',NULL,1,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0034_communication_defaults',
  datetime('now')
);