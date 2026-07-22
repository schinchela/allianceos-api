$baseUrl = "http://127.0.0.1:8787"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = "ASSOC_ROWEPAL"
    "x-finance-tenant-id" = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
    "x-organization-id" = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
    "x-user-id" = "local-test-user"
}

$result = Invoke-RestMethod `
  -Method GET `
  -Uri "$baseUrl/finance/reports/gstr1?organizationId=forg_c02f73cbd3d1465a89ad50b7138bee9d&financialYearId=6c1a5600-a469-48e2-8d1c-b81bce848851&fromDate=2026-07-01&toDate=2026-07-31" `
  -Headers $headers

$rowB2B = $result.data.report.data.b2bInvoices |
  Where-Object { $_.sectionCode -eq "B2B" }

$tests = @()

$tests += [PSCustomObject]@{
    Test = "GSTR-1 report code"
    Expected = "GSTR1"
    Actual = $result.data.report.reportInfo.code
    Passed = ($result.data.report.reportInfo.code -eq "GSTR1")
}

$tests += [PSCustomObject]@{
    Test = "B2B taxable value"
    Expected = 2000
    Actual = $rowB2B.taxableValue
    Passed = ([decimal]$rowB2B.taxableValue -eq 2000)
}

$tests += [PSCustomObject]@{
    Test = "B2B tax amount"
    Expected = 360
    Actual = $rowB2B.totalTaxAmount
    Passed = ([decimal]$rowB2B.totalTaxAmount -eq 360)
}

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan