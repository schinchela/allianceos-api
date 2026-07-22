param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$AccountId = "fac_503b88683ec74c5a8b893a5d59a30965"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-user-id" = "account-ledger-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod `
        -Method $Method `
        -Uri "$BaseUrl$Path" `
        -Headers $headers
}

Write-Host ""
Write-Host "Fetching Account Ledger..."

$report = Invoke-Api GET "/finance/reports/account-ledger?organizationId=$OrganizationId&financialYearId=$FinancialYearId&accountId=$AccountId"

$ledger = $report.data.report

if ($ledger.reportInfo.code -ne "ACCOUNT_LEDGER") {
    throw "Expected ACCOUNT_LEDGER report."
}

if ($ledger.data.entries.Count -lt 1) {
    throw "Account Ledger should have at least one entry."
}

$wrongRows = $ledger.data.entries | Where-Object {
    $_.accountId -ne $AccountId
}

if ($wrongRows.Count -gt 0) {
    throw "Account Ledger returned rows for another account."
}

$missingRunningBalance = $ledger.data.entries | Where-Object {
    $null -eq $_.runningBalance
}

if ($missingRunningBalance.Count -gt 0) {
    throw "Some Account Ledger rows are missing runningBalance."
}

$ledger.summary | Format-List

Write-Host ""
Write-Host "Testing mandatory accountId..."

$failedAsExpected = $false

try {
    Invoke-Api GET "/finance/reports/account-ledger?organizationId=$OrganizationId&financialYearId=$FinancialYearId" | Out-Null
}
catch {
    $failedAsExpected = $true
}

if (-not $failedAsExpected) {
    throw "Account Ledger should fail when accountId is missing."
}

Write-Host "Mandatory accountId test passed."

Write-Host ""
Write-Host "Account Ledger smoke test completed successfully." -ForegroundColor Green