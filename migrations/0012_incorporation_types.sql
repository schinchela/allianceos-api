CREATE TABLE IF NOT EXISTS incorporation_types (
  id TEXT PRIMARY KEY,
  type_key TEXT NOT NULL UNIQUE,
  type_name TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO incorporation_types
(id, type_key, type_name, is_active, sort_order, created_at, updated_at)
VALUES
('inc_private_limited', 'PRIVATE_LIMITED', 'Private Limited Company', 1, 1, datetime('now'), datetime('now')),
('inc_public_limited', 'PUBLIC_LIMITED', 'Public Limited Company', 1, 2, datetime('now'), datetime('now')),
('inc_llp', 'LLP', 'Limited Liability Partnership (LLP)', 1, 3, datetime('now'), datetime('now')),
('inc_partnership', 'PARTNERSHIP', 'Partnership Firm', 1, 4, datetime('now'), datetime('now')),
('inc_proprietorship', 'PROPRIETORSHIP', 'Sole Proprietorship', 1, 5, datetime('now'), datetime('now')),
('inc_opc', 'OPC', 'One Person Company', 1, 6, datetime('now'), datetime('now')),
('inc_section_8', 'SECTION_8', 'Section 8 Company', 1, 7, datetime('now'), datetime('now')),
('inc_trust', 'TRUST', 'Trust', 1, 8, datetime('now'), datetime('now')),
('inc_society', 'SOCIETY', 'Society', 1, 9, datetime('now'), datetime('now')),
('inc_cooperative', 'COOPERATIVE', 'Co-operative Society', 1, 10, datetime('now'), datetime('now')),
('inc_government', 'GOVERNMENT', 'Government Entity', 1, 11, datetime('now'), datetime('now')),
('inc_psu', 'PSU', 'PSU', 1, 12, datetime('now'), datetime('now')),
('inc_other', 'OTHER', 'Other', 1, 99, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0011_incorporation_types', datetime('now'));