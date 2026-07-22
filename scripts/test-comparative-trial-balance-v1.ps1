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
    "x-user-id" = "comparative-tb-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Comparative Trial Balance..."

$report = Invoke-Api GET "/finance/reports/comparative-trial-balance?organizationId=$OrganizationId&financialYearId=$FinancialYearId"

$ctb = $report.data.report

if ($ctb.reportInfo.code -ne "COMPARATIVE_TRIAL_BALANCE") {
    throw "Expected COMPARATIVE_TRIAL_BALANCE report."
}

if ($ctb.data.rows.Count -lt 1) {
    throw "Comparative Trial Balance should have rows."
}

if ($ctb.data.columns.Count -lt 4) {
    throw "Comparative Trial Balance should have base, comparison, variance and variance percentage columns."
}

$ctb.summary | Format-List

Write-Host ""
Write-Host "Comparative Trial Balance smoke test completed successfully." -ForegroundColor Green