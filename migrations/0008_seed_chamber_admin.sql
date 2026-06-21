INSERT OR IGNORE INTO users
(id, association_id, name, email, password_hash, user_type, status, created_at, updated_at)
VALUES
(
  'usr_utkal_admin',
  'assoc_utkal_chamber',
  'Utkal Chamber Admin',
  'admin@utkalchamber.com',
  NULL,
  'CHAMBER_ADMIN',
  'ACTIVE',
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO user_roles
(id, user_id, role_id, created_at)
VALUES
(
  'ur_utkal_admin_chamber_admin',
  'usr_utkal_admin',
  'role_chamber_admin',
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0008_seed_chamber_admin', datetime('now'));