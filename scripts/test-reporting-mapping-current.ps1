$baseUrl = "http://127.0.0.1:8787"

function Invoke-ReportingMappingTest {
    param (
        [string] $Name,
        [hashtable] $Body,
        [int] $ExpectedCount,
        [string[]] $ExpectedReports
    )

    $json = $Body | ConvertTo-Json -Depth 40

    $result = Invoke-RestMethod `
        -Method POST `
        -Uri "$baseUrl/finance/reporting-mapping/determine" `
        -Headers @{ "Content-Type" = "application/json" } `
        -Body $json

    $actualReports = @($result.data.mappings | ForEach-Object { $_.reportCode })

    [PSCustomObject]@{
        Test = $Name
        ExpectedCount = $ExpectedCount
        ActualCount = $result.data.mappings.Count
        ExpectedReports = ($ExpectedReports -join ",")
        ActualReports = ($actualReports -join ",")
        Passed = (
            $result.data.mappings.Count -eq $ExpectedCount -and
            (@($ExpectedReports | Where-Object { $_ -notin $actualReports }).Count -eq 0)
        )
    }
}

$tests = @()

$tests += Invoke-ReportingMappingTest `
    "Output taxable sale" `
    @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        transactionType = "SALES"
        taxDirection = "OUTPUT"
        natureOfSupply = "INTER_STATE"
        amount = @{
            taxableValue = 1000
            igstAmount = 180
            cgstAmount = 0
            sgstAmount = 0
            utgstAmount = 0
            cessAmount = 0
            totalTaxAmount = 180
            grossAmount = 1180
        }
    } `
    2 `
    @("GSTR3B", "GSTR1")

$tests += Invoke-ReportingMappingTest `
    "Input ITC purchase" `
    @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        transactionType = "PURCHASE"
        taxDirection = "INPUT"
        natureOfSupply = "INTER_STATE"
        itcStatus = "ELIGIBLE"
        amount = @{
            taxableValue = 1000
            igstAmount = 180
            cgstAmount = 0
            sgstAmount = 0
            utgstAmount = 0
            cessAmount = 0
            totalTaxAmount = 180
            grossAmount = 1180
        }
    } `
    1 `
    @("GSTR3B")

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan