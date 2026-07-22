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
    "x-user-id" = "general-ledger-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod `
        -Method $Method `
        -Uri "$BaseUrl$Path" `
        -Headers $headers
}

Write-Host ""
Write-Host "Fetching General Ledger..."

$report = Invoke-Api GET "/finance/reports/general-ledger?organizationId=$OrganizationId&financialYearId=$FinancialYearId"

$gl = $report.data.report

if ($gl.reportInfo.code -ne "GENERAL_LEDGER") {
    throw "Expected GENERAL_LEDGER report."
}

if ($gl.data.entries.Count -lt 2) {
    throw "General Ledger should have at least two entries."
}

$totalDebit = [decimal]$gl.summary.totalDebit
$totalCredit = [decimal]$gl.summary.totalCredit

if ([math]::Round($totalDebit, 2) -ne [math]::Round($totalCredit, 2)) {
    throw "General Ledger debit and credit totals do not match. Debit: $totalDebit Credit: $totalCredit"
}

$missingRunningBalance = $gl.data.entries | Where-Object {
    $null -eq $_.runningBalance
}

if ($missingRunningBalance.Count -gt 0) {
    throw "Some General Ledger rows are missing runningBalance."
}

$gl.summary | Format-List

Write-Host ""
Write-Host "Testing account filter..."

$firstAccountId = $gl.data.entries[0].accountId

$filtered = Invoke-Api GET "/finance/reports/general-ledger?organizationId=$OrganizationId&financialYearId=$FinancialYearId&accountId=$firstAccountId"

$filteredEntries = $filtered.data.report.data.entries

if ($filteredEntries.Count -lt 1) {
    throw "Account-filtered General Ledger returned no entries."
}

$wrongAccountRows = $filteredEntries | Where-Object {
    $_.accountId -ne $firstAccountId
}

if ($wrongAccountRows.Count -gt 0) {
    throw "Account filter returned entries for a different account."
}

Write-Host "Account filter passed for: $firstAccountId"

Write-Host ""
Write-Host "General Ledger smoke test completed successfully." -ForegroundColor Green