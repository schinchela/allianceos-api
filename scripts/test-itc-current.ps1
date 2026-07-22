$baseUrl = "http://127.0.0.1:8787"

function Invoke-ItcTest {
    param (
        [string] $Name,
        [hashtable] $Body,
        [string] $ExpectedStatus,
        [decimal] $ExpectedClaimable,
        [decimal] $ExpectedBlocked,
        [decimal] $ExpectedDeferred
    )

    $json = $Body | ConvertTo-Json -Depth 40

    $result = Invoke-RestMethod `
        -Method POST `
        -Uri "$baseUrl/finance/itc-eligibility/determine" `
        -Headers @{ "Content-Type" = "application/json" } `
        -Body $json

    [PSCustomObject]@{
        Test = $Name
        ExpectedStatus = $ExpectedStatus
        ActualStatus = $result.data.status
        ExpectedClaimable = $ExpectedClaimable
        ActualClaimable = $result.data.claimableAmount
        ExpectedBlocked = $ExpectedBlocked
        ActualBlocked = $result.data.blockedAmount
        ExpectedDeferred = $ExpectedDeferred
        ActualDeferred = $result.data.deferredAmount
        Passed = (
            $result.data.status -eq $ExpectedStatus -and
            [decimal]$result.data.claimableAmount -eq $ExpectedClaimable -and
            [decimal]$result.data.blockedAmount -eq $ExpectedBlocked -and
            [decimal]$result.data.deferredAmount -eq $ExpectedDeferred
        )
    }
}

function BaseItcBody {
    return @{
        countryCode = "IN"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        transactionDate = "2026-07-05"
        taxDirection = "INPUT"
        taxAmount = 180
        taxComponents = @(
            @{
                taxType = "IGST"
                taxAmount = 180
                eligibleAmount = 0
                blockedAmount = 0
                deferredAmount = 0
                reversalAmount = 0
            }
        )
        recipientRegistered = $true
        supplierRegistered = $true
        hasValidTaxInvoice = $true
        usedForBusiness = $true
        businessUsePercentage = 100
        isBlockedCredit = $false
        blockedReason = $null
        isReverseCharge = $false
        isImport = $false
        isCapitalGoods = $false
        isCommonCredit = $false
        paymentMadeWithin180Days = $true
    }
}

$tests = @()

$body = BaseItcBody
$tests += Invoke-ItcTest "Fully eligible" $body "ELIGIBLE" 180 0 0

$body = BaseItcBody
$body.taxDirection = "OUTPUT"
$tests += Invoke-ItcTest "Output tax not applicable" $body "NOT_APPLICABLE" 0 0 0

$body = BaseItcBody
$body.recipientRegistered = $false
$tests += Invoke-ItcTest "Recipient not registered" $body "BLOCKED" 0 180 0

$body = BaseItcBody
$body.supplierRegistered = $false
$tests += Invoke-ItcTest "Supplier not registered" $body "DEFERRED" 0 0 180

$body = BaseItcBody
$body.hasValidTaxInvoice = $false
$tests += Invoke-ItcTest "Missing invoice" $body "DEFERRED" 0 0 180

$body = BaseItcBody
$body.isBlockedCredit = $true
$body.blockedReason = "Motor vehicle blocked credit"
$tests += Invoke-ItcTest "Blocked credit" $body "BLOCKED" 0 180 0

$body = BaseItcBody
$body.usedForBusiness = $false
$tests += Invoke-ItcTest "Non-business use" $body "BLOCKED" 0 180 0

$body = BaseItcBody
$body.paymentMadeWithin180Days = $false
$tests += Invoke-ItcTest "Payment pending 180 days" $body "DEFERRED" 0 0 180

$body = BaseItcBody
$body.paymentMadeWithin180Days = $false
$body.isReverseCharge = $true
$tests += Invoke-ItcTest "RCM ignores 180-day condition" $body "ELIGIBLE" 180 0 0

$body = BaseItcBody
$body.supplierRegistered = $false
$body.isImport = $true
$tests += Invoke-ItcTest "Import ITC ignores supplier registration" $body "ELIGIBLE" 180 0 0

$body = BaseItcBody
$body.businessUsePercentage = 60
$tests += Invoke-ItcTest "Partial business use" $body "PARTIALLY_ELIGIBLE" 108 72 0

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan