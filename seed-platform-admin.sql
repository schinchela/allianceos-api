INSERT INTO users (
  id,
  association_id,
  name,
  email,
  password_hash,
  user_type,
  status,
  force_password_change,
  failed_login_attempts,
  locked_until,
  created_at,
  updated_at
)
VALUES (
  'usr_platform_admin',
  NULL,
  'Platform Super Admin',
  'admin@schinchela.com',
  'pbkdf2_sha256$100000$072daf6c5faa2347c024af87399f830c$9381a70943a10fd7f8c04198274222f092565cf256ce4e7a2512ee0f92ad321f',
  'PLATFORM_ADMIN',
  'ACTIVE',
  0,
  0,
  NULL,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);