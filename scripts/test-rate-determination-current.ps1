$baseUrl = "http://127.0.0.1:8787"

function Invoke-RateTest {
    param (
        [string] $Name,
        [hashtable] $Transaction,
        [string] $ExpectedRateCode,
        [decimal] $ExpectedRate,
        [bool] $ExpectedExemption,
        [bool] $ExpectedComposition,
        [decimal] $ExpectedCess
    )

    Invoke-RateTestWithDate `
        $Name `
        "2026-07-05" `
        $Transaction `
        $ExpectedRateCode `
        $ExpectedRate `
        $ExpectedExemption `
        $ExpectedComposition `
        $ExpectedCess
}

function Invoke-RateTestWithDate {
    param (
        [string] $Name,
        [string] $TransactionDate,
        [hashtable] $Transaction,
        [string] $ExpectedRateCode,
        [decimal] $ExpectedRate,
        [bool] $ExpectedExemption,
        [bool] $ExpectedComposition,
        [decimal] $ExpectedCess
    )

    $body = @{
        context = @{
            countryCode = "IN"
            lawCode = "INDIA_GST"
            lawVersion = "2017"
            transactionDate = $TransactionDate
        }
        transaction = $Transaction
    } | ConvertTo-Json -Depth 40

    $result = Invoke-RestMethod `
        -Method POST `
        -Uri "$baseUrl/finance/rate-determination/determine" `
        -Headers @{ "Content-Type" = "application/json" } `
        -Body $body

    [PSCustomObject]@{
        Test = $Name
        ExpectedCode = $ExpectedRateCode
        ActualCode = $result.data.rateCode
        ExpectedRate = $ExpectedRate
        ActualRate = $result.data.gstRate
        ExpectedExemption = $ExpectedExemption
        ActualExemption = $result.data.exemption
        ExpectedComposition = $ExpectedComposition
        ActualComposition = $result.data.compositionApplicable
        ExpectedCess = $ExpectedCess
        ActualCess = $result.data.breakup.cessRate
        Passed = (
            $result.data.rateCode -eq $ExpectedRateCode -and
            [decimal]$result.data.gstRate -eq $ExpectedRate -and
            [bool]$result.data.exemption -eq $ExpectedExemption -and
            [bool]$result.data.compositionApplicable -eq $ExpectedComposition -and
            [decimal]$result.data.breakup.cessRate -eq $ExpectedCess
        )
    }
}

$tests = @()

$tests += Invoke-RateTest "Non-GST override" @{ supplyType="SERVICES"; itemType="SERVICE"; description="Petrol"; isNonGst=$true } "NON_GST_SUPPLY" 0 $true $false 0
$tests += Invoke-RateTest "Exempt override" @{ supplyType="SERVICES"; itemType="SERVICE"; description="Healthcare"; isExempt=$true } "EXEMPT_SUPPLY" 0 $true $false 0
$tests += Invoke-RateTest "Nil-rated override" @{ supplyType="GOODS"; itemType="GOODS"; description="Nil goods"; isNilRated=$true } "NIL_RATED_SUPPLY" 0 $false $false 0
$tests += Invoke-RateTest "Standard goods HSN" @{ supplyType="GOODS"; itemType="GOODS"; description="Normal goods"; hsnSacCode="8504" } "GST_RATE_18_NOTIFICATION" 18 $false $false 0
$tests += Invoke-RateTest "Standard service SAC" @{ supplyType="SERVICES"; itemType="SERVICE"; description="Consulting"; sac="9983" } "GST_RATE_18_NOTIFICATION" 18 $false $false 0
$tests += Invoke-RateTest "Composition metadata" @{ supplyType="GOODS"; itemType="GOODS"; description="Composition goods"; hsnSacCode="8504"; isComposition=$true } "GST_RATE_18_NOTIFICATION" 18 $false $true 0
$tests += Invoke-RateTest "Cess metadata" @{ supplyType="GOODS"; itemType="GOODS"; description="Cess goods"; hsnSacCode="8703"; cessApplicable=$true; cessType="COMPENSATION_CESS"; cessRate=15 } "GST_RATE_28_NOTIFICATION" 28 $false $false 15
$tests += Invoke-RateTest "Motor vehicle 28%" @{ supplyType="GOODS"; itemType="GOODS"; description="Motor vehicle"; hsnSacCode="8703" } "GST_RATE_28_NOTIFICATION" 28 $false $false 0
$tests += Invoke-RateTest "Restaurant SAC 5%" @{ supplyType="SERVICES"; itemType="SERVICE"; description="Restaurant service"; sac="9963"; restaurantWithoutItc=$true } "GST_RATE_5_NOTIFICATION" 5 $false $false 0
$tests += Invoke-RateTestWithDate `
    "Motor vehicle after 2027 rate change" `
    "2027-01-01" `
    @{ supplyType="GOODS"; itemType="GOODS"; description="Motor vehicle after rate change"; hsnSacCode="8703" } `
    "GST_RATE_18_NOTIFICATION" 18 $false $false 0

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan