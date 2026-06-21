INSERT OR IGNORE INTO associations
(id, name, slug, domain, status, timezone, currency, created_at, updated_at)
VALUES
(
  'assoc_utkal_chamber',
  'Utkal Chamber of Commerce and Industry',
  'utkal-chamber',
  'allianceos.schinchela.com',
  'ACTIVE',
  'Asia/Kolkata',
  'INR',
  datetime('now'),
  datetime('now')
);