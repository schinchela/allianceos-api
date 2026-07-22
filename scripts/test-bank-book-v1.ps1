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
    "x-user-id" = "bank-book-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Bank Book..."

$report = Invoke-Api GET "/finance/reports/bank-book?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$bankBook = $report.data.report

if ($bankBook.reportInfo.code -ne "BANK_BOOK") {
    throw "Expected BANK_BOOK report."
}

if ($null -eq $bankBook.summary.closingBank) {
    throw "Bank Book summary missing closingBank."
}

$bankBook.summary | Format-List

if ($bankBook.data.entries.Count -gt 0) {
    $missingRunningBalance = $bankBook.data.entries | Where-Object {
        $null -eq $_.runningBalance
    }

    if ($missingRunningBalance.Count -gt 0) {
        throw "Some Bank Book rows are missing runningBalance."
    }
}

Write-Host ""
Write-Host "Bank Book smoke test completed successfully." -ForegroundColor Green