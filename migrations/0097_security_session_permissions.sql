INSERT OR IGNORE INTO permissions (
  id,
  permission_key,
  permission_name,
  module_key,
  created_at
)
VALUES
(
  'perm_security_sessions_view',
  'security.sessions.view',
  'View Active Sessions',
  'SECURITY',
  CURRENT_TIMESTAMP
),
(
  'perm_security_sessions_manage',
  'security.sessions.manage',
  'Manage Active Sessions',
  'SECURITY',
  CURRENT_TIMESTAMP
);