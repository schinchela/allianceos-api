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
    "x-user-id" = "day-book-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod `
        -Method $Method `
        -Uri "$BaseUrl$Path" `
        -Headers $headers
}

Write-Host ""
Write-Host "Fetching Day Book..."

$report = Invoke-Api GET "/finance/reports/day-book?organizationId=$OrganizationId&financialYearId=$FinancialYearId"

$dayBook = $report.data.report

if ($dayBook.reportInfo.code -ne "DAY_BOOK") {
    throw "Expected DAY_BOOK report."
}

if ($dayBook.data.transactions.Count -lt 2) {
    throw "Day Book should have at least two transactions."
}

$totalDebit = [decimal]$dayBook.summary.totalDebit
$totalCredit = [decimal]$dayBook.summary.totalCredit
$difference = [decimal]$dayBook.summary.difference

if ([math]::Round($totalDebit, 2) -ne [math]::Round($totalCredit, 2)) {
    throw "Day Book debit and credit totals do not match."
}

if ([math]::Round($difference, 2) -ne 0) {
    throw "Day Book difference should be zero."
}

$dayBook.summary | Format-List

Write-Host ""
Write-Host "Testing account filter..."

$firstAccountId = $dayBook.data.transactions[0].accountId

$filtered = Invoke-Api GET "/finance/reports/day-book?organizationId=$OrganizationId&financialYearId=$FinancialYearId&accountId=$firstAccountId"

$filteredRows = $filtered.data.report.data.transactions

if ($filteredRows.Count -lt 1) {
    throw "Account-filtered Day Book returned no transactions."
}

$wrongRows = $filteredRows | Where-Object {
    $_.accountId -ne $firstAccountId
}

if ($wrongRows.Count -gt 0) {
    throw "Account filter returned transactions for a different account."
}

Write-Host "Account filter passed for: $firstAccountId"

Write-Host ""
Write-Host "Day Book smoke test completed successfully." -ForegroundColor Green