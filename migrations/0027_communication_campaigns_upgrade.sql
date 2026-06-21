-- No-op compatibility migration.
-- 0027_communication_campaigns now includes the campaign tracking columns before seed data is inserted.
INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0027_communication_campaigns_upgrade',
  datetime('now')
);
