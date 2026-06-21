INSERT OR IGNORE INTO permissions
(id, permission_key, permission_name, module_key, created_at)
VALUES
('perm_platform_manage', 'platform.manage', 'Manage Platform', 'core', datetime('now')),
('perm_associations_manage', 'associations.manage', 'Manage Associations', 'core', datetime('now')),
('perm_modules_manage', 'modules.manage', 'Manage Modules', 'core', datetime('now')),
('perm_users_manage', 'users.manage', 'Manage Users', 'core', datetime('now')),
('perm_roles_manage', 'roles.manage', 'Manage Roles', 'core', datetime('now')),
('perm_audit_view', 'audit.view', 'View Audit Logs', 'core', datetime('now')),
('perm_membership_view', 'membership.view', 'View Membership', 'membership', datetime('now')),
('perm_membership_manage', 'membership.manage', 'Manage Membership', 'membership', datetime('now'));

INSERT OR IGNORE INTO roles
(id, association_id, role_key, role_name, is_system, created_at, updated_at)
VALUES
('role_super_admin', NULL, 'super_admin', 'Super Admin', 1, datetime('now'), datetime('now')),
('role_chamber_admin', 'assoc_utkal_chamber', 'chamber_admin', 'Chamber Admin', 1, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO role_permissions
(id, role_id, permission_key, created_at)
VALUES
('rp_super_platform_manage', 'role_super_admin', 'platform.manage', datetime('now')),
('rp_super_associations_manage', 'role_super_admin', 'associations.manage', datetime('now')),
('rp_super_modules_manage', 'role_super_admin', 'modules.manage', datetime('now')),
('rp_super_users_manage', 'role_super_admin', 'users.manage', datetime('now')),
('rp_super_roles_manage', 'role_super_admin', 'roles.manage', datetime('now')),
('rp_super_audit_view', 'role_super_admin', 'audit.view', datetime('now')),
('rp_super_membership_view', 'role_super_admin', 'membership.view', datetime('now')),
('rp_super_membership_manage', 'role_super_admin', 'membership.manage', datetime('now')),

('rp_chamber_users_manage', 'role_chamber_admin', 'users.manage', datetime('now')),
('rp_chamber_audit_view', 'role_chamber_admin', 'audit.view', datetime('now')),
('rp_chamber_membership_view', 'role_chamber_admin', 'membership.view', datetime('now')),
('rp_chamber_membership_manage', 'role_chamber_admin', 'membership.manage', datetime('now'));

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0007_auth_roles_seed', datetime('now'));
