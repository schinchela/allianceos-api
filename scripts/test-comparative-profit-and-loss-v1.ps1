param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-user-id" = "comparative-pl-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Comparative Profit & Loss..."

$report = Invoke-Api GET "/finance/reports/comparative-profit-and-loss?organizationId=$OrganizationId&financialYearId=$FinancialYearId"

$cpl = $report.data.report

if ($cpl.reportInfo.code -ne "COMPARATIVE_PROFIT_AND_LOSS") {
    throw "Expected COMPARATIVE_PROFIT_AND_LOSS report."
}

if ($cpl.data.rows.Count -lt 1) {
    throw "Comparative Profit & Loss should have rows."
}

if ($cpl.data.columns.Count -lt 4) {
    throw "Comparative Profit & Loss should have comparison columns."
}

$cpl.summary | Format-List

Write-Host ""
Write-Host "Comparative Profit & Loss smoke test completed successfully." -ForegroundColor Green