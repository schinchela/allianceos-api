CREATE TABLE IF NOT EXISTS module_dependencies (
  id TEXT PRIMARY KEY,
  module_key TEXT NOT NULL,
  depends_on_module_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (module_key, depends_on_module_key)
);

INSERT OR IGNORE INTO platform_modules
(id, module_key, module_name, description, is_core, is_active, sort_order, created_at, updated_at)
VALUES
('mod_core', 'core', 'Core Platform', 'Authentication, users, roles, permissions, audit logs and settings.', 1, 1, 1, datetime('now'), datetime('now')),
('mod_membership', 'membership', 'Membership CRM', 'Organizations, contacts, expert members, categories, industries and member communication.', 1, 1, 2, datetime('now'), datetime('now')),
('mod_finance', 'finance', 'Finance', 'Invoices, receipts, outstanding dues, statements, collections and Tally integration.', 0, 1, 3, datetime('now'), datetime('now')),
('mod_hrm', 'hrm', 'HRM', 'Employees, attendance, biometric integration, leave and payroll inputs.', 0, 1, 4, datetime('now'), datetime('now')),
('mod_events', 'events', 'Events', 'Seminars, trainings, registrations, attendance, sponsorships and feedback.', 0, 1, 5, datetime('now'), datetime('now')),
('mod_committees', 'committees', 'Committees & Governance', 'Committees, meetings, agenda, minutes, resolutions and action items.', 0, 1, 6, datetime('now'), datetime('now')),
('mod_communication', 'communication', 'Communication Hub', 'Email, WhatsApp, SMS, campaigns, templates and communication history.', 0, 1, 7, datetime('now'), datetime('now')),
('mod_helpdesk', 'helpdesk', 'Helpdesk', 'Member queries, complaints, escalations, SLA and resolution tracking.', 0, 1, 8, datetime('now'), datetime('now')),
('mod_advocacy', 'advocacy', 'Advocacy', 'Policy representations, government issues, member submissions and status tracking.', 0, 1, 9, datetime('now'), datetime('now')),
('mod_documents', 'documents', 'Documents', 'Central document storage, attachments, document types and version control.', 0, 1, 10, datetime('now'), datetime('now')),
('mod_reports', 'reports', 'Reports & Analytics', 'Dashboards, saved reports, exports and analytics.', 0, 1, 11, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO module_dependencies
(id, module_key, depends_on_module_key, created_at)
VALUES
('dep_finance_membership', 'finance', 'membership', datetime('now')),
('dep_events_membership', 'events', 'membership', datetime('now')),
('dep_committees_membership', 'committees', 'membership', datetime('now')),
('dep_communication_membership', 'communication', 'membership', datetime('now')),
('dep_helpdesk_membership', 'helpdesk', 'membership', datetime('now')),
('dep_advocacy_membership', 'advocacy', 'membership', datetime('now')),
('dep_documents_core', 'documents', 'core', datetime('now')),
('dep_reports_core', 'reports', 'core', datetime('now'));

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0002_seed_modules', datetime('now'));