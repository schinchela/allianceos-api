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
    "x-user-id" = "schedules-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Schedules..."

$report = Invoke-Api GET "/finance/reports/schedules?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$schedules = $report.data.report

if ($schedules.reportInfo.code -ne "SCHEDULES") {
    throw "Expected SCHEDULES report."
}

if ($schedules.data.sections.Count -lt 1) {
    throw "Schedules should have at least one section."
}

$sectionDebit = 0
$sectionCredit = 0
$sectionClosing = 0

foreach ($section in $schedules.data.sections) {
    $sectionDebit += [decimal]$section.totalDebit
    $sectionCredit += [decimal]$section.totalCredit
    $sectionClosing += [decimal]$section.closingBalance
}

if ([math]::Round($sectionDebit, 2) -ne [math]::Round([decimal]$schedules.summary.totalDebit, 2)) {
    throw "Schedules totalDebit mismatch."
}

if ([math]::Round($sectionCredit, 2) -ne [math]::Round([decimal]$schedules.summary.totalCredit, 2)) {
    throw "Schedules totalCredit mismatch."
}

if ([math]::Round($sectionClosing, 2) -ne [math]::Round([decimal]$schedules.summary.netClosingBalance, 2)) {
    throw "Schedules netClosingBalance mismatch."
}

$schedules.summary | Format-List

Write-Host ""
Write-Host "Schedules smoke test completed successfully." -ForegroundColor Green