INSERT OR IGNORE INTO associations (
  id, name, slug, domain, logo_url, status, timezone, currency, created_at, updated_at, database_name, database_identifier
)
VALUES (
  'assoc_rowepal',
  'Rowe & Pal Chartered Accountants',
  'rowe-pal',
  'rowepal.local',
  NULL,
  'ACTIVE',
  'Asia/Kolkata',
  'INR',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  'allianceos_rowepal',
  NULL
);

UPDATE users
SET association_id = 'assoc_rowepal',
    user_type = 'SUPER_ADMIN',
    status = 'ACTIVE',
    updated_at = CURRENT_TIMESTAMP
WHERE email = 'info@rowepal.com';

INSERT OR IGNORE INTO association_modules (
  id, association_id, module_key, is_enabled, created_at, updated_at
)
VALUES
  ('am_rowepal_core', 'assoc_rowepal', 'core', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('am_rowepal_finance', 'assoc_rowepal', 'finance', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT OR REPLACE INTO user_module_access (
  id, association_id, user_id, module_key, can_view, can_manage, granted_by_user_id, granted_at, is_active, created_at, updated_at
)
SELECT
  'uma_rowepal_finance_admin',
  'assoc_rowepal',
  id,
  'finance',
  1,
  1,
  'usr_342c433a-3bfc-4ce2-bf18-a5332615353b',
  CURRENT_TIMESTAMP,
  1,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM users
WHERE email = 'info@rowepal.com';