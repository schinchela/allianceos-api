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
    "x-user-id" = "balance-sheet-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Balance Sheet..."

$report = Invoke-Api GET "/finance/reports/balance-sheet?organizationId=$OrganizationId&financialYearId=$FinancialYearId&toDate=$AsAtDate"
$bs = $report.data.report

if ($bs.reportInfo.code -ne "BALANCE_SHEET") {
    throw "Expected BALANCE_SHEET report."
}

if ($null -eq $bs.summary.totalAssets) {
    throw "Balance Sheet missing totalAssets."
}

if ($null -eq $bs.summary.totalLiabilities) {
    throw "Balance Sheet missing totalLiabilities."
}

if ($null -eq $bs.summary.totalEquity) {
    throw "Balance Sheet missing totalEquity."
}

if ([math]::Round([decimal]$bs.summary.difference, 2) -ne 0) {
    throw "Balance Sheet is not balanced. Difference: $($bs.summary.difference)"
}

$bs.summary | Format-List

Write-Host ""
Write-Host "Balance Sheet smoke test completed successfully." -ForegroundColor Green