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
    "x-user-id" = "cash-book-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Cash Book..."

$report = Invoke-Api GET "/finance/reports/cash-book?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$cashBook = $report.data.report

if ($cashBook.reportInfo.code -ne "CASH_BOOK") {
    throw "Expected CASH_BOOK report."
}

if ($null -eq $cashBook.summary.closingCash) {
    throw "Cash Book summary missing closingCash."
}

$cashBook.summary | Format-List

if ($cashBook.data.entries.Count -gt 0) {
    $missingRunningBalance = $cashBook.data.entries | Where-Object {
        $null -eq $_.runningBalance
    }

    if ($missingRunningBalance.Count -gt 0) {
        throw "Some Cash Book rows are missing runningBalance."
    }
}

Write-Host ""
Write-Host "Cash Book smoke test completed successfully." -ForegroundColor Green