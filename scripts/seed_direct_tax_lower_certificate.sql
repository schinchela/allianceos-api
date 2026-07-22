
INSERT OR REPLACE INTO finance_direct_tax_certificates (
  id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
  certificate_number, certificate_type, party_name, pan,
  withholding_code, payment_nature_code, section_reference, tax_mechanism,
  effective_from, effective_to, approved_rate_percent, approved_amount_limit,
  consumed_amount, remaining_amount, currency_code, status,
  created_at, updated_at
)
VALUES (
  'cert_lower_test', 'ASSOC_ROWEPAL', 'ft_a6b2b9cd562c43e6bb500ea9e45e7cfb', 'forg_c02f73cbd3d1465a89ad50b7138bee9d', '6c1a5600-a469-48e2-8d1c-b81bce848851',
  'LOWER-CERT-TEST-001', 'LOWER', 'Lower Certificate Vendor', 'ABCDE1234F',
  'INDIA_DTX_WHT_CONTRACT_OTHER_THAN_INDIVIDUAL_HUF', 'CONTRACT_OTHER_THAN_INDIVIDUAL_HUF', '394', 'WITHHOLDING',
  '2026-04-01', '2027-03-31', 2, 1000000,
  0, 1000000, 'INR', 'ACTIVE',
  '2026-07-07T04:15:11.6735958+05:30', '2026-07-07T04:15:11.6735958+05:30'
);

