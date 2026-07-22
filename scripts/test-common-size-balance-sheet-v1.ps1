param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$AsAtDate = "2026-07-08"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-user-id" = "common-size-bs-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Common Size Balance Sheet..."

$report = Invoke-Api GET "/finance/reports/common-size-balance-sheet?organizationId=$OrganizationId&financialYearId=$FinancialYearId&toDate=$AsAtDate"

$csbs = $report.data.report

if ($csbs.reportInfo.code -ne "COMMON_SIZE_BALANCE_SHEET") {
    throw "Expected COMMON_SIZE_BALANCE_SHEET report."
}

if ($csbs.data.rows.Count -lt 1) {
    throw "Common Size Balance Sheet should have rows."
}

if ($csbs.data.columns.Count -lt 2) {
    throw "Common Size Balance Sheet should have amount and percentage columns."
}

$missingPercentageRows = $csbs.data.rows | Where-Object {
    $null -eq $_.values.commonSizePercentage
}

if ($missingPercentageRows.Count -gt 0) {
    throw "Some Common Size Balance Sheet rows are missing percentages."
}

$csbs.summary | Format-List

Write-Host ""
Write-Host "Common Size Balance Sheet smoke test completed successfully." -ForegroundColor Green