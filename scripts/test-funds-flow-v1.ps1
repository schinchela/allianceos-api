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
    "x-user-id" = "funds-flow-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Funds Flow..."

$report = Invoke-Api GET "/finance/reports/funds-flow?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$ff = $report.data.report

if ($ff.reportInfo.code -ne "FUNDS_FLOW") {
    throw "Expected FUNDS_FLOW report."
}

$expectedNet =
    [decimal]$ff.summary.sourcesTotal -
    [decimal]$ff.summary.applicationsTotal

if ([math]::Round($expectedNet, 2) -ne [math]::Round([decimal]$ff.summary.netMovement, 2)) {
    throw "Funds Flow netMovement mismatch."
}

$ff.summary | Format-List

Write-Host ""
Write-Host "Funds Flow smoke test completed successfully." -ForegroundColor Green