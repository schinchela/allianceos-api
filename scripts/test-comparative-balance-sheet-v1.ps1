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
    "x-user-id" = "comparative-bs-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Comparative Balance Sheet..."

$report = Invoke-Api GET "/finance/reports/comparative-balance-sheet?organizationId=$OrganizationId&financialYearId=$FinancialYearId&toDate=$AsAtDate"

$cbs = $report.data.report

if ($cbs.reportInfo.code -ne "COMPARATIVE_BALANCE_SHEET") {
    throw "Expected COMPARATIVE_BALANCE_SHEET report."
}

if ($cbs.data.rows.Count -lt 1) {
    throw "Comparative Balance Sheet should have rows."
}

if ($cbs.data.columns.Count -lt 4) {
    throw "Comparative Balance Sheet should have comparison columns."
}

$cbs.summary | Format-List

Write-Host ""
Write-Host "Comparative Balance Sheet smoke test completed successfully." -ForegroundColor Green