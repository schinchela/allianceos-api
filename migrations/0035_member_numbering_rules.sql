CREATE TABLE IF NOT EXISTS member_numbering_rules (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  rule_name TEXT NOT NULL,
  prefix TEXT NOT NULL DEFAULT 'MEM',
  include_year INTEGER NOT NULL DEFAULT 1,
  year_format TEXT NOT NULL DEFAULT 'YYYY',
  separator TEXT NOT NULL DEFAULT '-',
  next_sequence INTEGER NOT NULL DEFAULT 1,
  padding_length INTEGER NOT NULL DEFAULT 4,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_member_numbering_rules_association
ON member_numbering_rules(association_id);

INSERT OR IGNORE INTO member_numbering_rules (
  id,
  association_id,
  rule_name,
  prefix,
  include_year,
  year_format,
  separator,
  next_sequence,
  padding_length,
  is_active,
  created_at,
  updated_at
)
VALUES (
  'num_default',
  'assoc_utkal_chamber',
  'Default Member Numbering',
  'UCCI',
  1,
  'YYYY',
  '-',
  1,
  4,
  1,
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0035_member_numbering_rules',
  datetime('now')
);