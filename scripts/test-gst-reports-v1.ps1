param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$FromDate = "2026-07-01",
    [string]$ToDate = "2026-07-31"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-user-id" = "gst-report-test-user"
}

function Invoke-Api($Method, $Path) {
    return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
}

function Test-Report($Name, $Path, $ExpectedCode) {
    Write-Host ""
    Write-Host "Fetching $Name..."

    $report = Invoke-Api GET $Path
    $data = $report.data.report

    if ($data.reportInfo.code -ne $ExpectedCode) {
        throw "Expected $ExpectedCode but got $($data.reportInfo.code)."
    }

    if ($null -eq $data.summary) {
        throw "$Name missing summary."
    }

    if ($null -eq $data.data) {
        throw "$Name missing data."
    }

    Write-Host "$Name OK" -ForegroundColor Green
}

$query = "organizationId=$OrganizationId&financialYearId=$FinancialYearId&fromDate=$FromDate&toDate=$ToDate"

Test-Report "Sales Register" "/finance/reports/sales-register?$query" "SALES_REGISTER"
Test-Report "Purchase Register" "/finance/reports/purchase-register?$query" "PURCHASE_REGISTER"
Test-Report "GSTR-1" "/finance/reports/gstr1?$query" "GSTR1"
Test-Report "GSTR-3B" "/finance/reports/gstr3b?$query" "GSTR3B"
Test-Report "ITC Register" "/finance/reports/itc-register?$query" "ITC_REGISTER"
Test-Report "Vendor GST Summary" "/finance/reports/vendor-gst-summary?$query" "VENDOR_GST_SUMMARY"
Test-Report "Customer GST Summary" "/finance/reports/customer-gst-summary?$query" "CUSTOMER_GST_SUMMARY"

Write-Host ""
Write-Host "GST Reports smoke test completed successfully." -ForegroundColor Green