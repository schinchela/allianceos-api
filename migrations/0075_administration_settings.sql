CREATE TABLE IF NOT EXISTS administration_settings_options (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  setting_group TEXT NOT NULL,
  option_key TEXT NOT NULL,
  option_label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_settings_options_unique
ON administration_settings_options (
  association_id,
  setting_group,
  option_key
);

CREATE INDEX IF NOT EXISTS idx_admin_settings_options_group
ON administration_settings_options (
  association_id,
  setting_group
);

INSERT OR IGNORE INTO administration_settings_options (
  id, association_id, setting_group, option_key, option_label, sort_order, is_active, created_at, updated_at
)
VALUES
('admin_set_committee_type_standing', 'assoc_utkal_chamber', 'COMMITTEE_TYPE', 'STANDING', 'Standing', 1, 1, datetime('now'), datetime('now')),
('admin_set_committee_type_adhoc', 'assoc_utkal_chamber', 'COMMITTEE_TYPE', 'ADHOC', 'Adhoc', 2, 1, datetime('now'), datetime('now')),
('admin_set_committee_type_executive', 'assoc_utkal_chamber', 'COMMITTEE_TYPE', 'EXECUTIVE', 'Executive', 3, 1, datetime('now'), datetime('now')),
('admin_set_committee_type_board', 'assoc_utkal_chamber', 'COMMITTEE_TYPE', 'BOARD', 'Board', 4, 1, datetime('now'), datetime('now')),
('admin_set_committee_type_sub', 'assoc_utkal_chamber', 'COMMITTEE_TYPE', 'SUB_COMMITTEE', 'Sub Committee', 5, 1, datetime('now'), datetime('now')),

('admin_set_committee_role_chair', 'assoc_utkal_chamber', 'COMMITTEE_ROLE', 'CHAIRPERSON', 'Chairperson', 1, 1, datetime('now'), datetime('now')),
('admin_set_committee_role_vice', 'assoc_utkal_chamber', 'COMMITTEE_ROLE', 'VICE_CHAIRPERSON', 'Vice Chairperson', 2, 1, datetime('now'), datetime('now')),
('admin_set_committee_role_secretary', 'assoc_utkal_chamber', 'COMMITTEE_ROLE', 'SECRETARY', 'Secretary', 3, 1, datetime('now'), datetime('now')),
('admin_set_committee_role_treasurer', 'assoc_utkal_chamber', 'COMMITTEE_ROLE', 'TREASURER', 'Treasurer', 4, 1, datetime('now'), datetime('now')),
('admin_set_committee_role_member', 'assoc_utkal_chamber', 'COMMITTEE_ROLE', 'MEMBER', 'Member', 5, 1, datetime('now'), datetime('now')),
('admin_set_committee_role_invitee', 'assoc_utkal_chamber', 'COMMITTEE_ROLE', 'SPECIAL_INVITEE', 'Special Invitee', 6, 1, datetime('now'), datetime('now')),

('admin_set_resolution_type_general', 'assoc_utkal_chamber', 'RESOLUTION_TYPE', 'GENERAL', 'General', 1, 1, datetime('now'), datetime('now')),
('admin_set_resolution_type_membership', 'assoc_utkal_chamber', 'RESOLUTION_TYPE', 'MEMBERSHIP', 'Membership', 2, 1, datetime('now'), datetime('now')),
('admin_set_resolution_type_finance', 'assoc_utkal_chamber', 'RESOLUTION_TYPE', 'FINANCE', 'Finance', 3, 1, datetime('now'), datetime('now')),
('admin_set_resolution_type_governance', 'assoc_utkal_chamber', 'RESOLUTION_TYPE', 'GOVERNANCE', 'Governance', 4, 1, datetime('now'), datetime('now')),
('admin_set_resolution_type_compliance', 'assoc_utkal_chamber', 'RESOLUTION_TYPE', 'COMPLIANCE', 'Compliance', 5, 1, datetime('now'), datetime('now')),
('admin_set_resolution_type_event', 'assoc_utkal_chamber', 'RESOLUTION_TYPE', 'EVENT', 'Event', 6, 1, datetime('now'), datetime('now')),

('admin_set_resolution_status_draft', 'assoc_utkal_chamber', 'RESOLUTION_STATUS', 'DRAFT', 'Draft', 1, 1, datetime('now'), datetime('now')),
('admin_set_resolution_status_proposed', 'assoc_utkal_chamber', 'RESOLUTION_STATUS', 'PROPOSED', 'Proposed', 2, 1, datetime('now'), datetime('now')),
('admin_set_resolution_status_review', 'assoc_utkal_chamber', 'RESOLUTION_STATUS', 'UNDER_REVIEW', 'Under Review', 3, 1, datetime('now'), datetime('now')),
('admin_set_resolution_status_approved', 'assoc_utkal_chamber', 'RESOLUTION_STATUS', 'APPROVED', 'Approved', 4, 1, datetime('now'), datetime('now')),
('admin_set_resolution_status_rejected', 'assoc_utkal_chamber', 'RESOLUTION_STATUS', 'REJECTED', 'Rejected', 5, 1, datetime('now'), datetime('now')),
('admin_set_resolution_status_implemented', 'assoc_utkal_chamber', 'RESOLUTION_STATUS', 'IMPLEMENTED', 'Implemented', 6, 1, datetime('now'), datetime('now')),
('admin_set_resolution_status_closed', 'assoc_utkal_chamber', 'RESOLUTION_STATUS', 'CLOSED', 'Closed', 7, 1, datetime('now'), datetime('now'));