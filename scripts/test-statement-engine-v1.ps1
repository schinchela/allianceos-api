param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$FromDate = "2026-07-01",
    [string]$ToDate = "2026-07-31"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-user-id" = "statement-engine-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

function Test-Report($Name, $Path, $ExpectedCode) {
    Write-Host ""
    Write-Host "Fetching $Name..."

    $response = Invoke-Api GET $Path
    $report = $response.data.report

    if ($report.reportInfo.code -ne $ExpectedCode) {
        throw "$Name expected $ExpectedCode but got $($report.reportInfo.code)"
    }

    if ($null -eq $report.summary) {
        throw "$Name missing summary."
    }

    if ($null -eq $report.data) {
        throw "$Name missing data."
    }

    if ($null -eq $report.data.rows -or $report.data.rows.Count -lt 1) {
        throw "$Name should return rows."
    }

    if ($null -eq $report.data.columns -or $report.data.columns.Count -lt 1) {
        throw "$Name should return columns."
    }

    Write-Host "$Name OK" -ForegroundColor Green
}

$query = "organizationId=$OrganizationId&financialYearId=$FinancialYearId&fromDate=$FromDate&toDate=$ToDate"

Test-Report "Comparative Trial Balance" "/finance/reports/comparative-trial-balance?$query" "COMPARATIVE_TRIAL_BALANCE"
Test-Report "Comparative Balance Sheet" "/finance/reports/comparative-balance-sheet?$query" "COMPARATIVE_BALANCE_SHEET"
Test-Report "Comparative Profit & Loss" "/finance/reports/comparative-profit-and-loss?$query" "COMPARATIVE_PROFIT_AND_LOSS"

Test-Report "Common Size Balance Sheet" "/finance/reports/common-size-balance-sheet?$query" "COMMON_SIZE_BALANCE_SHEET"
Test-Report "Common Size Profit & Loss" "/finance/reports/common-size-profit-and-loss?$query" "COMMON_SIZE_PROFIT_AND_LOSS"

Test-Report "Ratio Analysis" "/finance/reports/ratio-analysis?$query" "RATIO_ANALYSIS"
Test-Report "Trend Analysis" "/finance/reports/trend-analysis?$query" "TREND_ANALYSIS"

Test-Report "Monthly Trial Balance" "/finance/reports/monthly-trial-balance?$query" "MONTHLY_TRIAL_BALANCE"
Test-Report "Monthly Balance Sheet" "/finance/reports/monthly-balance-sheet?$query" "MONTHLY_BALANCE_SHEET"
Test-Report "Monthly Profit & Loss" "/finance/reports/monthly-profit-and-loss?$query" "MONTHLY_PROFIT_AND_LOSS"

Test-Report "Quarterly Trial Balance" "/finance/reports/quarterly-trial-balance?$query" "QUARTERLY_TRIAL_BALANCE"
Test-Report "Quarterly Balance Sheet" "/finance/reports/quarterly-balance-sheet?$query" "QUARTERLY_BALANCE_SHEET"
Test-Report "Quarterly Profit & Loss" "/finance/reports/quarterly-profit-and-loss?$query" "QUARTERLY_PROFIT_AND_LOSS"

Test-Report "Multi-Year Balance Sheet" "/finance/reports/multi-year-balance-sheet?$query" "MULTI_YEAR_BALANCE_SHEET"
Test-Report "Multi-Year Profit & Loss" "/finance/reports/multi-year-profit-and-loss?$query" "MULTI_YEAR_PROFIT_AND_LOSS"

Write-Host ""
Write-Host "Statement Engine smoke test completed successfully." -ForegroundColor Green