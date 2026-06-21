CREATE TABLE IF NOT EXISTS document_types (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  document_key TEXT NOT NULL,
  document_name TEXT NOT NULL,
  description TEXT,
  applies_to TEXT NOT NULL DEFAULT 'MEMBER',
  is_required INTEGER NOT NULL DEFAULT 0,
  has_expiry INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_document_types_association
ON document_types(association_id);

INSERT OR IGNORE INTO document_types (
  id, association_id, document_key, document_name, description,
  applies_to, is_required, has_expiry, is_active, sort_order,
  created_at, updated_at
)
VALUES
('doc_pan','assoc_utkal_chamber','PAN','PAN Card','Permanent Account Number document','MEMBER',1,0,1,1,datetime('now'),datetime('now')),
('doc_gst','assoc_utkal_chamber','GST_CERTIFICATE','GST Certificate','GST registration certificate','MEMBER',1,1,1,2,datetime('now'),datetime('now')),
('doc_incorporation','assoc_utkal_chamber','INCORPORATION_CERTIFICATE','Certificate of Incorporation','Company incorporation certificate','MEMBER',1,0,1,3,datetime('now'),datetime('now')),
('doc_msme','assoc_utkal_chamber','MSME_REGISTRATION','MSME Registration','MSME/Udyam registration certificate','MEMBER',0,1,1,4,datetime('now'),datetime('now')),
('doc_trade_license','assoc_utkal_chamber','TRADE_LICENSE','Trade License','Municipal or trade license','MEMBER',0,1,1,5,datetime('now'),datetime('now')),
('doc_factory_license','assoc_utkal_chamber','FACTORY_LICENSE','Factory License','Factory operating license','MEMBER',0,1,1,6,datetime('now'),datetime('now')),
('doc_audited_financials','assoc_utkal_chamber','AUDITED_FINANCIALS','Audited Financials','Latest audited financial statement','MEMBER',0,0,1,7,datetime('now'),datetime('now')),
('doc_application_supporting','assoc_utkal_chamber','APPLICATION_SUPPORTING','Application Supporting Document','Supporting document for membership application','APPLICATION',0,0,1,8,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0031_document_types',
  datetime('now')
);