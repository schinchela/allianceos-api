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
  -Uri "$baseUrl/finance/reports/gstr3b?organizationId=forg_c02f73cbd3d1465a89ad50b7138bee9d&financialYearId=6c1a5600-a469-48e2-8d1c-b81bce848851&fromDate=2026-07-01&toDate=2026-07-31" `
  -Headers $headers

$row31a = $result.data.report.data.outwardSupplies |
  Where-Object { $_.sectionCode -eq "3.1(a)" }

$tests = @()

$tests += [PSCustomObject]@{
    Test = "GSTR-3B report code"
    Expected = "GSTR3B"
    Actual = $result.data.report.reportInfo.code
    Passed = ($result.data.report.reportInfo.code -eq "GSTR3B")
}

$tests += [PSCustomObject]@{
    Test = "3.1(a) taxable value"
    Expected = 2000
    Actual = $row31a.taxableValue
    Passed = ([decimal]$row31a.taxableValue -eq 2000)
}

$tests += [PSCustomObject]@{
    Test = "3.1(a) tax amount"
    Expected = 360
    Actual = $row31a.totalTaxAmount
    Passed = ([decimal]$row31a.totalTaxAmount -eq 360)
}

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan