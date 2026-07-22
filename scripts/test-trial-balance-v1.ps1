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
    "x-user-id" = "trial-balance-test-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    if ($null -eq $Body) {
        return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
    }

    return Invoke-RestMethod `
        -Method $Method `
        -Uri "$BaseUrl$Path" `
        -Headers $headers `
        -Body ($Body | ConvertTo-Json -Depth 50 -Compress)
}

Write-Host ""
Write-Host "Fetching Trial Balance..."

$report = Invoke-Api GET "/finance/reports/trial-balance?organizationId=$OrganizationId&financialYearId=$FinancialYearId"

$tb = $report.data.report

if ($tb.reportInfo.code -ne "TRIAL_BALANCE") {
    throw "Expected TRIAL_BALANCE report."
}

if ([math]::Round([decimal]$tb.summary.difference, 2) -ne 0) {
    throw "Trial Balance is not balanced. Difference: $($tb.summary.difference)"
}

if ($tb.data.rows.Count -lt 2) {
    throw "Trial Balance should have at least two rows."
}

$tb.summary | Format-List

Write-Host ""
Write-Host "Trial Balance smoke test completed successfully." -ForegroundColor Green