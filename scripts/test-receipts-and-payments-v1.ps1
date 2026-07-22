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
    "x-user-id" = "receipts-payments-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

Write-Host ""
Write-Host "Fetching Receipts & Payments..."

$report = Invoke-Api GET "/finance/reports/receipts-and-payments?organizationId=$OrganizationId&financialYearId=$FinancialYearId"
$rp = $report.data.report

if ($rp.reportInfo.code -ne "RECEIPTS_AND_PAYMENTS") {
    throw "Expected RECEIPTS_AND_PAYMENTS report."
}

$expectedClosing = [decimal]$rp.summary.totalReceipts - [decimal]$rp.summary.totalPayments

if ([math]::Round($expectedClosing, 2) -ne [math]::Round([decimal]$rp.summary.closingBalance, 2)) {
    throw "Receipts & Payments closing balance mismatch."
}

$rp.summary | Format-List

Write-Host ""
Write-Host "Receipts & Payments smoke test completed successfully." -ForegroundColor Green