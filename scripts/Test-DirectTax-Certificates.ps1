param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [switch]$Pretty
)

$Headers = @{
    "x-tenant-id" = $TenantId
}

$Tenant = "ASSOC_ROWEPAL"
$FinanceTenant = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
$Org = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
$Fy = "6c1a5600-a469-48e2-8d1c-b81bce848851"

function Invoke-D1 {
    param(
        [string]$Sql,
        [string]$FileName
    )

    $Path = ".\scripts\$FileName.sql"

    Set-Content `
        -Path $Path `
        -Value $Sql `
        -Encoding UTF8

    npx wrangler d1 execute DB --local --file=$Path | Out-Null
}

$Now = (Get-Date).ToString("o")

Invoke-D1 `
    -FileName "seed_direct_tax_lower_certificate" `
    -Sql "
INSERT OR REPLACE INTO finance_direct_tax_certificates (
  id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
  certificate_number, certificate_type, party_name, pan,
  withholding_code, payment_nature_code, section_reference, tax_mechanism,
  effective_from, effective_to, approved_rate_percent, approved_amount_limit,
  consumed_amount, remaining_amount, currency_code, status,
  created_at, updated_at
)
VALUES (
  'cert_lower_test', '$Tenant', '$FinanceTenant', '$Org', '$Fy',
  'LOWER-CERT-TEST-001', 'LOWER', 'Lower Certificate Vendor', 'ABCDE1234F',
  'INDIA_DTX_WHT_CONTRACT_OTHER_THAN_INDIVIDUAL_HUF', 'CONTRACT_OTHER_THAN_INDIVIDUAL_HUF', '394', 'WITHHOLDING',
  '2026-04-01', '2027-03-31', 2, 1000000,
  0, 1000000, 'INR', 'ACTIVE',
  '$Now', '$Now'
);
"

Invoke-D1 `
    -FileName "seed_direct_tax_nil_certificate" `
    -Sql  "
INSERT OR REPLACE INTO finance_direct_tax_certificates (
  id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
  certificate_number, certificate_type, party_name, pan,
  withholding_code, payment_nature_code, section_reference, tax_mechanism,
  effective_from, effective_to, approved_rate_percent, approved_amount_limit,
  consumed_amount, remaining_amount, currency_code, status,
  created_at, updated_at
)
VALUES (
  'cert_nil_test', '$Tenant', '$FinanceTenant', '$Org', '$Fy',
  'NIL-CERT-TEST-001', 'NIL', 'Nil Certificate Vendor', 'ABCDE1234G',
  'INDIA_DTX_WHT_CONTRACT_OTHER_THAN_INDIVIDUAL_HUF', 'CONTRACT_OTHER_THAN_INDIVIDUAL_HUF', '394', 'WITHHOLDING',
  '2026-04-01', '2027-03-31', 0, 1000000,
  0, 1000000, 'INR', 'ACTIVE',
  '$Now', '$Now'
);
"

function Test-Certificate {
    param(
        [string]$Name,
        [string]$Pan,
        [double]$ExpectedRate,
        [double]$ExpectedTax
    )

    $Body = @{
        context = @{
            tenantId = $Tenant
            financeTenantId = $FinanceTenant
            organizationId = $Org
            financialYearId = $Fy
            countryCode = "IN"
            lawCode = "INDIA_DIRECT_TAX"
            lawVersion = "2025"
            transactionDate = "2026-04-01"
        }
        domain = "DIRECT_TAX"
        transactionType = "PURCHASE"
        taxDirection = "WITHHOLDING"
        currencyCode = "INR"
        lines = @(
            @{
                lineId = "LINE-1"
                itemType = "SERVICES"
                description = "Professional services"
                taxableAmount = 100000
            }
        )
        metadata = @{
            paymentNatureCode = "CONTRACT_OTHER_THAN_INDIVIDUAL_HUF"
withholdingCode = "INDIA_DTX_WHT_CONTRACT_OTHER_THAN_INDIVIDUAL_HUF"
directTaxCategory = "CONTRACT"
            pan = $Pan
        }
    } | ConvertTo-Json -Depth 20

    $Response = Invoke-RestMethod `
        -Method POST `
        -Uri "$BaseUrl/finance/compliance/direct-tax/determine" `
        -Headers $Headers `
        -Body $Body `
        -ContentType "application/json"

    $ActualRate = [double]$Response.data.calculation.ratePercent
    $ActualTax = [double]$Response.data.calculation.taxAmount

    [PSCustomObject]@{
    Test = $Name
    ExpectedRate = $ExpectedRate
    ActualRate = $ActualRate
    ExpectedTax = $ExpectedTax
    ActualTax = $ActualTax
    CertificateApplicable = $Response.data.metadata.certificate.certificateApplicable
    CertificateReason = $Response.data.metadata.certificate.reason
    CandidateCount = $Response.data.metadata.certificate.metadata.candidateCount
    ReliefStatus = $Response.data.metadata.relief.status
    Result = if (($ActualRate -eq $ExpectedRate) -and ($ActualTax -eq $ExpectedTax)) { "PASS" } else { "FAIL" }
}
}

$Results = @(
    Test-Certificate `
        -Name "Lower Certificate 2%" `
        -Pan "ABCDE1234F" `
        -ExpectedRate 2 `
        -ExpectedTax 2000

    Test-Certificate `
        -Name "Nil Certificate 0%" `
        -Pan "ABCDE1234G" `
        -ExpectedRate 0 `
        -ExpectedTax 0
)

if ($Pretty) {
    $Results | Format-Table -AutoSize
}
else {
    $Results
}