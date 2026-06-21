CREATE TABLE IF NOT EXISTS application_workflow_steps (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  status_key TEXT NOT NULL,
  status_name TEXT NOT NULL,
  description TEXT,

  sort_order INTEGER NOT NULL DEFAULT 0,
  is_terminal INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_application_workflow_association
ON application_workflow_steps(association_id);

INSERT OR IGNORE INTO application_workflow_steps (
  id,
  association_id,
  status_key,
  status_name,
  description,
  sort_order,
  is_terminal,
  is_active,
  created_at,
  updated_at
)
VALUES
('wf_draft','assoc_utkal_chamber','DRAFT','Draft','Application is being prepared.',1,0,1,datetime('now'),datetime('now')),
('wf_submitted','assoc_utkal_chamber','SUBMITTED','Submitted','Application has been submitted.',2,0,1,datetime('now'),datetime('now')),
('wf_under_review','assoc_utkal_chamber','UNDER_REVIEW','Under Review','Application is under administrative review.',3,0,1,datetime('now'),datetime('now')),
('wf_pending_documents','assoc_utkal_chamber','PENDING_DOCUMENTS','Pending Documents','Additional documents are required.',4,0,1,datetime('now'),datetime('now')),
('wf_committee_review','assoc_utkal_chamber','COMMITTEE_REVIEW','Committee Review','Application is under committee review.',5,0,1,datetime('now'),datetime('now')),
('wf_approved','assoc_utkal_chamber','APPROVED','Approved','Application has been approved.',6,1,1,datetime('now'),datetime('now')),
('wf_rejected','assoc_utkal_chamber','REJECTED','Rejected','Application has been rejected.',7,1,1,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0033_application_workflow',
  datetime('now')
);