CREATE TABLE IF NOT EXISTS member_communications (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,
  company_id TEXT NOT NULL,

  communication_type TEXT NOT NULL DEFAULT 'GENERAL',
  communication_channel TEXT NOT NULL,

  subject TEXT,
  message TEXT NOT NULL,

  recipient_name TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  sent_by_user_id TEXT,
  sent_at TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (sent_by_user_id) REFERENCES users(id)
);


-- Repair legacy table shape before indexes and newer code expect these columns.
ALTER TABLE member_communications ADD COLUMN association_id TEXT;
ALTER TABLE member_communications ADD COLUMN company_id TEXT;
ALTER TABLE member_communications ADD COLUMN communication_channel TEXT;
ALTER TABLE member_communications ADD COLUMN recipient_name TEXT;
ALTER TABLE member_communications ADD COLUMN recipient_email TEXT;
ALTER TABLE member_communications ADD COLUMN recipient_phone TEXT;
ALTER TABLE member_communications ADD COLUMN sent_by_user_id TEXT;
ALTER TABLE member_communications ADD COLUMN updated_at TEXT;

CREATE INDEX IF NOT EXISTS idx_member_communications_association
ON member_communications(association_id);

CREATE INDEX IF NOT EXISTS idx_member_communications_company
ON member_communications(company_id);

CREATE INDEX IF NOT EXISTS idx_member_communications_channel
ON member_communications(communication_channel);

CREATE INDEX IF NOT EXISTS idx_member_communications_status
ON member_communications(status);

CREATE INDEX IF NOT EXISTS idx_member_communications_type
ON member_communications(communication_type);

CREATE INDEX IF NOT EXISTS idx_member_communications_sent_at
ON member_communications(sent_at);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0017_member_communications', datetime('now'));