INSERT OR IGNORE INTO role_permissions (
    role_id,
    permission_key
)
VALUES
(
    'role_super_admin',
    'security.sessions.view'
),
(
    'role_super_admin',
    'security.sessions.manage'
);