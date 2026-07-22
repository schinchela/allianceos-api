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
    "x-user-id" = "profit-and-loss-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Profit & Loss..."

$report = Invoke-Api GET "/finance/reports/profit-and-loss?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$pl = $report.data.report

if ($pl.reportInfo.code -ne "PROFIT_AND_LOSS") {
    throw "Expected PROFIT_AND_LOSS report."
}

if ($null -eq $pl.summary.totalIncome) {
    throw "P&L missing totalIncome."
}

if ($null -eq $pl.summary.totalExpense) {
    throw "P&L missing totalExpense."
}

$expectedNetProfit = [decimal]$pl.summary.totalIncome - [decimal]$pl.summary.totalExpense

if ([math]::Round($expectedNetProfit, 2) -ne [math]::Round([decimal]$pl.summary.netProfit, 2)) {
    throw "P&L netProfit mismatch."
}

$pl.summary | Format-List

Write-Host ""
Write-Host "Profit & Loss smoke test completed successfully." -ForegroundColor Green