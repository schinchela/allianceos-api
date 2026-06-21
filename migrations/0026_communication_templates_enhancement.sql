ALTER TABLE communication_templates
ADD COLUMN template_code TEXT;

ALTER TABLE communication_templates
ADD COLUMN category TEXT DEFAULT 'GENERAL';

ALTER TABLE communication_templates
ADD COLUMN is_system INTEGER DEFAULT 0;

INSERT OR IGNORE INTO communication_templates (
  id,
  association_id,
  template_name,
  template_code,
  channel,
  subject,
  body,
  category,
  is_system,
  status,
  created_at,
  updated_at
)
VALUES
(
  'tpl_welcome_email',
  'assoc_utkal_chamber',
  'Welcome Member',
  'WELCOME_MEMBER',
  'EMAIL',
  'Welcome to {{association_name}}',
  'Dear {{member_name}}, welcome to {{association_name}}. We are delighted to have you as a member.',
  'SYSTEM',
  1,
  'ACTIVE',
  datetime('now'),
  datetime('now')
),
(
  'tpl_renewal_email',
  'assoc_utkal_chamber',
  'Renewal Reminder',
  'RENEWAL_REMINDER',
  'EMAIL',
  'Membership Renewal Due',
  'Dear {{member_name}}, your membership renewal is due on {{renewal_date}}.',
  'SYSTEM',
  1,
  'ACTIVE',
  datetime('now'),
  datetime('now')
),
(
  'tpl_whatsapp_renewal',
  'assoc_utkal_chamber',
  'Renewal Reminder WhatsApp',
  'WA_RENEWAL',
  'WHATSAPP',
  NULL,
  'Dear {{member_name}}, your membership renewal is due. Kindly renew before {{renewal_date}}.',
  'SYSTEM',
  1,
  'ACTIVE',
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0026_communication_templates_enhancement',
  datetime('now')
);