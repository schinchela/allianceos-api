-- 0209_india_gst_9971_residual_18_percent.sql
--
-- Data correction for the active India GST 2025-forward activation.
--
-- The active activation currently contains conditional entries under SAC 9971
-- but no unconditional residual taxable service entry. This migration adds the
-- missing data record at the statutory heading scope. Six-digit SAC leaves
-- inherit it through the existing classification-prefix resolution.
--
-- This is DATA, not a source-code special case for SAC 997156.

INSERT INTO finance_india_gst_rate_records (
  activation_id,
  record_sequence,
  staging_record_id,
  idempotency_key,
  source_record_id,
  source_dataset_id,
  source_version,
  law_version,
  classification_system,
  classification_code,
  classification_id,
  match_scope,
  rate_entry_type,
  taxability,
  total_gst_rate,
  cgst_rate,
  sgst_rate,
  igst_rate,
  utgst_rate,
  cess_rate,
  cess_amount,
  cess_unit_code,
  cess_calculation_basis,
  reverse_charge_applicable,
  reverse_charge_category,
  input_tax_credit_allowed,
  schedule_code,
  schedule_name,
  notification_number,
  notification_date,
  notification_serial_number,
  notification_entry_description,
  condition_expression_json,
  required_conditions_json,
  excluded_conditions_json,
  explanation,
  effective_from,
  effective_to,
  source_note,
  automatic_activation_allowed,
  original_staging_status,
  quarantine_reasons_json,
  metadata_json,
  record_json,
  created_at
)
SELECT
  active.activation_id,
  (
    SELECT
      COALESCE(
        MAX(existing.record_sequence),
        0
      ) + 1
    FROM
      finance_india_gst_rate_records existing
    WHERE
      existing.activation_id =
        active.activation_id
  ),
  'gststaging_0209_9971_residual_18',
  'INDIA_GST_2025_FORWARD::9971_RESIDUAL_18',
  'gst2025_9971_RESIDUAL_18',
  activation.source_dataset_id,
  activation.source_version,
  activation.law_version,
  'SAC',
  '9971',
  NULL,
  'HEADING',
  'SERVICE_RATE',
  'TAXABLE',
  18,
  9,
  9,
  18,
  9,
  NULL,
  NULL,
  NULL,
  NULL,
  0,
  NULL,
  1,
  NULL,
  NULL,
  '11/2017-Central Tax (Rate), as amended',
  '2017-06-28',
  'RESIDUAL_18_PERCENT',
  'Residual taxable services under Heading 9971 other than entries governed by a specific applicable rate or exemption',
  NULL,
  NULL,
  NULL,
  'Unconditional residual taxable service candidate. A more specific applicable statutory entry continues to outrank this heading-level fallback.',
  '2025-09-22',
  NULL,
  'AllianceOS statutory dataset correction: missing residual service-rate candidate in the active 2025-forward activation.',
  1,
  'AUTO_READY',
  '[]',
  json_object(
    'sourceRecordId',
      'gst2025_9971_RESIDUAL_18',
    'baselineCode',
      'INDIA_GST_2025_FORWARD_BASELINE',
    'parentNotification',
      '11/2017-Central Tax (Rate)',
    'datasetCorrectionMigration',
      '0209_india_gst_9971_residual_18_percent.sql',
    'manualReviewRequired',
      json('false'),
    'residualFallback',
      json('true')
  ),
  json_object(
    'classificationSystem',
      'SAC',
    'classificationCode',
      '9971',
    'matchScope',
      'HEADING',
    'rateEntryType',
      'SERVICE_RATE',
    'taxability',
      'TAXABLE',
    'totalGstRate',
      18,
    'cgstRate',
      9,
    'sgstRate',
      9,
    'igstRate',
      18,
    'utgstRate',
      9,
    'reverseChargeApplicable',
      json('false'),
    'inputTaxCreditAllowed',
      json('true'),
    'notificationNumber',
      '11/2017-Central Tax (Rate), as amended',
    'notificationDate',
      '2017-06-28',
    'notificationSerialNumber',
      'RESIDUAL_18_PERCENT',
    'notificationEntryDescription',
      'Residual taxable services under Heading 9971 other than entries governed by a specific applicable rate or exemption',
    'effectiveFrom',
      '2025-09-22',
    'effectiveTo',
      NULL,
    'metadata',
      json_object(
        'sourceRecordId',
          'gst2025_9971_RESIDUAL_18',
        'baselineCode',
          'INDIA_GST_2025_FORWARD_BASELINE',
        'manualReviewRequired',
          json('false'),
        'residualFallback',
          json('true')
      )
  ),
  datetime('now')
FROM
  finance_india_gst_rate_active_version active
INNER JOIN
  finance_india_gst_rate_activations activation
    ON activation.activation_id =
      active.activation_id
WHERE
  active.singleton_id = 1
  AND activation.activation_status =
    'ACTIVE'
  AND NOT EXISTS (
    SELECT 1
    FROM
      finance_india_gst_rate_records existing
    WHERE
      existing.activation_id =
        active.activation_id
      AND existing.idempotency_key =
        'INDIA_GST_2025_FORWARD::9971_RESIDUAL_18'
  );

UPDATE finance_india_gst_rate_activations
SET
  record_count = (
    SELECT COUNT(*)
    FROM
      finance_india_gst_rate_records records
    WHERE
      records.activation_id =
        finance_india_gst_rate_activations.activation_id
  ),
  automatically_ready_count = (
    SELECT COUNT(*)
    FROM
      finance_india_gst_rate_records records
    WHERE
      records.activation_id =
        finance_india_gst_rate_activations.activation_id
      AND records.automatic_activation_allowed =
        1
  ),
  updated_at = datetime('now')
WHERE
  activation_id = (
    SELECT activation_id
    FROM
      finance_india_gst_rate_active_version
    WHERE
      singleton_id = 1
  );

