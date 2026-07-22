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
    -Uri "$baseUrl/finance/reports/purchase-register?organizationId=forg_c02f73cbd3d1465a89ad50b7138bee9d&financialYearId=6c1a5600-a469-48e2-8d1c-b81bce848851&fromDate=2026-07-01&toDate=2026-07-31" `
    -Headers $headers

$row = $result.data.report.data.purchases |
    Where-Object { $_.sectionCode -eq "PURCHASES" }

$tests = @()

$tests += [PSCustomObject]@{
    Test     = "Report Code"
    Expected = "PURCHASE_REGISTER"
    Actual   = $result.data.report.reportInfo.code
    Passed   = ($result.data.report.reportInfo.code -eq "PURCHASE_REGISTER")
}

$tests += [PSCustomObject]@{
    Test     = "Purchase taxable value"
    Expected = 1000
    Actual   = [decimal]$row.taxableValue
    Passed   = ([decimal]$row.taxableValue -eq 1000)
}

$tests += [PSCustomObject]@{
    Test     = "Purchase tax amount"
    Expected = 180
    Actual   = [decimal]$row.totalTaxAmount
    Passed   = ([decimal]$row.totalTaxAmount -eq 180)
}

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object { -not $_.Passed }).Count)) -ForegroundColor Red
Write-Host "==============================================" -ForegroundColor Cyan