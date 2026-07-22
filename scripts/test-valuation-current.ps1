$baseUrl = "http://127.0.0.1:8787"

function Invoke-ValuationTest {
    param (
        [string] $Name,
        [hashtable] $Body,
        [decimal] $ExpectedTaxableValue
    )

    $json = $Body | ConvertTo-Json -Depth 40

    $result = Invoke-RestMethod `
        -Method POST `
        -Uri "$baseUrl/finance/valuation/determine" `
        -Headers @{ "Content-Type" = "application/json" } `
        -Body $json

    [PSCustomObject]@{
        Test = $Name
        ExpectedTaxableValue = $ExpectedTaxableValue
        ActualTaxableValue = $result.data.taxableValue
        ValuationCode = $result.data.valuationCode
        Section = $result.data.sectionReference
        Passed = ([decimal]$result.data.taxableValue -eq $ExpectedTaxableValue)
    }
}

$tests = @()

$tests += Invoke-ValuationTest `
    "Base only" `
    @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        baseAmount = 1000
    } `
    1000

$tests += Invoke-ValuationTest `
    "Add freight and packing" `
    @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        baseAmount = 1000
        adjustments = @(
            @{
                adjustmentType = "ADD_FREIGHT"
                description = "Freight charged separately"
                amount = 100
                includedInTaxableValue = $true
                legalReference = "CGST Act Section 15"
            },
            @{
                adjustmentType = "ADD_PACKING"
                description = "Packing charges"
                amount = 50
                includedInTaxableValue = $true
                legalReference = "CGST Act Section 15"
            }
        )
    } `
    1150

$tests += Invoke-ValuationTest `
    "Allow pre-supply discount" `
    @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        baseAmount = 1000
        adjustments = @(
            @{
                adjustmentType = "LESS_PRE_SUPPLY_DISCOUNT"
                description = "Discount shown before supply"
                amount = 100
                includedInTaxableValue = $true
                legalReference = "CGST Act Section 15"
            }
        )
    } `
    900

$tests += Invoke-ValuationTest `
    "Ignore non-includible adjustment" `
    @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        baseAmount = 1000
        adjustments = @(
            @{
                adjustmentType = "ADD_INSURANCE"
                description = "Insurance not included"
                amount = 200
                includedInTaxableValue = $false
                legalReference = "CGST Act Section 15"
            }
        )
    } `
    1000

$tests += Invoke-ValuationTest `
    "Floor negative taxable value to zero" `
    @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        baseAmount = 100
        adjustments = @(
            @{
                adjustmentType = "LESS_PRE_SUPPLY_DISCOUNT"
                description = "Large discount"
                amount = 500
                includedInTaxableValue = $true
                legalReference = "CGST Act Section 15"
            }
        )
    } `
    0

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan