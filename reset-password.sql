UPDATE users
SET
  password_hash = 'pbkdf2_sha256$100000$072daf6c5faa2347c024af87399f830c$9381a70943a10fd7f8c04198274222f092565cf256ce4e7a2512ee0f92ad321f',
  updated_at = datetime('now')
WHERE email IN (
  'admin@schinchela.com',
  'admin@utkalchamber.com'
);