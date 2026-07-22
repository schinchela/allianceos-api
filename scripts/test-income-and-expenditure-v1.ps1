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
    "x-user-id" = "income-expenditure-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Income & Expenditure..."

$report = Invoke-Api GET "/finance/reports/income-and-expenditure?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$ie = $report.data.report

if ($ie.reportInfo.code -ne "INCOME_AND_EXPENDITURE") {
    throw "Expected INCOME_AND_EXPENDITURE report."
}

$expectedSurplus = [decimal]$ie.summary.totalIncome - [decimal]$ie.summary.totalExpenditure

if ([math]::Round($expectedSurplus, 2) -ne [math]::Round([decimal]$ie.summary.surplus, 2)) {
    throw "Income & Expenditure surplus mismatch."
}

$ie.summary | Format-List

Write-Host ""
Write-Host "Income & Expenditure smoke test completed successfully." -ForegroundColor Green