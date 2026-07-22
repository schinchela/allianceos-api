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
    "x-user-id" = "cash-flow-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Cash Flow..."

$report = Invoke-Api GET "/finance/reports/cash-flow?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$cf = $report.data.report

if ($cf.reportInfo.code -ne "CASH_FLOW") {
    throw "Expected CASH_FLOW report."
}

$expectedNet =
    [decimal]$cf.summary.operatingCashFlow +
    [decimal]$cf.summary.investingCashFlow +
    [decimal]$cf.summary.financingCashFlow

if ([math]::Round($expectedNet, 2) -ne [math]::Round([decimal]$cf.summary.netCashFlow, 2)) {
    throw "Cash Flow netCashFlow mismatch."
}

$cf.summary | Format-List

Write-Host ""
Write-Host "Cash Flow smoke test completed successfully." -ForegroundColor Green