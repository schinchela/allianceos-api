$baseUrl = "http://127.0.0.1:8787"

function Invoke-RcmTransactionTest {
    param (
        [string] $Name,
        [hashtable] $Transaction,
        [string] $ExpectedCode,
        [bool] $ExpectedApplicable,
        [bool] $ExpectedSupplier,
        [bool] $ExpectedRecipient
    )

    $body = @{
        context = @{
            countryCode = "IN"
            lawCode = "INDIA_GST"
            lawVersion = "2017"
            transactionDate = "2026-07-05"
        }
        transaction = $Transaction
    } | ConvertTo-Json -Depth 30

    $result = Invoke-RestMethod `
        -Method POST `
        -Uri "$baseUrl/finance/reverse-charge/determine" `
        -Headers @{ "Content-Type" = "application/json" } `
        -Body $body

    [PSCustomObject]@{
        Test               = $Name
        ExpectedCode       = $ExpectedCode
        ActualCode         = $result.data.reverseChargeCode
        ExpectedApplicable = $ExpectedApplicable
        ActualApplicable   = $result.data.applicable
        ExpectedSupplier   = $ExpectedSupplier
        ActualSupplier     = $result.data.supplierLiable
        ExpectedRecipient  = $ExpectedRecipient
        ActualRecipient    = $result.data.recipientLiable
        Passed = (
            $result.data.reverseChargeCode -eq $ExpectedCode -and
            [bool]$result.data.applicable -eq $ExpectedApplicable -and
            [bool]$result.data.supplierLiable -eq $ExpectedSupplier -and
            [bool]$result.data.recipientLiable -eq $ExpectedRecipient
        )
    }
}

$tests = @()

$tests += Invoke-RcmTransactionTest `
    "Forward Charge" `
    @{ supplyType="SERVICES"; itemType="SERVICE"; description="Forward charge"; reverseCharge=$false } `
    "FORWARD_CHARGE" $false $true $false

$tests += Invoke-RcmTransactionTest `
    "Manual Reverse Charge" `
    @{ supplyType="SERVICES"; itemType="SERVICE"; description="Manual RCM"; reverseCharge=$true } `
    "REVERSE_CHARGE" $true $false $true

$tests += Invoke-RcmTransactionTest `
    "Import of Services" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        description = "Import of cloud service"
        importOfServices = $true
        supplierCountryCode = "US"
        recipientCountryCode = "IN"
    } `
    "REVERSE_CHARGE" $true $false $true

$tests += Invoke-RcmTransactionTest `
    "Legal Services by Advocate" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        description = "Legal services"
        sac = "9982"
        supplierType = "ADVOCATE"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

$tests += Invoke-RcmTransactionTest `
    "Goods Transport Agency" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        description = "Road transport service"
        sac = "9965"
        supplierType = "GTA"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

$tests = @()

# Forward Charge
$tests += Invoke-RcmTransactionTest `
    "Forward Charge" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        description = "Normal consulting"
        supplierType = "CONSULTANT"
    } `
    "FORWARD_CHARGE" `
    $false `
    $true `
    $false

# Manual override
$tests += Invoke-RcmTransactionTest `
    "Manual Reverse Charge" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        description = "Manual override"
        reverseCharge = $true
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Import of Services
$tests += Invoke-RcmTransactionTest `
    "Import of Services" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        description = "Cloud software"
        importOfServices = $true
        supplierCountryCode = "US"
        recipientCountryCode = "IN"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Advocate
$tests += Invoke-RcmTransactionTest `
    "Advocate Services" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        sac = "9982"
        supplierType = "ADVOCATE"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# GTA
$tests += Invoke-RcmTransactionTest `
    "Goods Transport Agency" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        sac = "9965"
        supplierType = "GTA"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Director
$tests += Invoke-RcmTransactionTest `
    "Director Services" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "DIRECTOR"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Government
$tests += Invoke-RcmTransactionTest `
    "Government Services" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "GOVERNMENT"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Security
$tests += Invoke-RcmTransactionTest `
    "Security Agency" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "SECURITY_AGENCY"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Motor Vehicle Rental
$tests += Invoke-RcmTransactionTest `
    "Motor Vehicle Rental" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "MOTOR_VEHICLE_RENTAL"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Sponsorship
$tests += Invoke-RcmTransactionTest `
    "Sponsorship" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "SPONSORSHIP_PROVIDER"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Insurance Agent
$tests += Invoke-RcmTransactionTest `
    "Insurance Agent" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "INSURANCE_AGENT"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Recovery Agent
$tests += Invoke-RcmTransactionTest `
    "Recovery Agent" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "RECOVERY_AGENT"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

# Copyright Author
$tests += Invoke-RcmTransactionTest `
    "Copyright Author" `
    @{
        supplyType = "SERVICES"
        itemType = "SERVICE"
        supplierType = "COPYRIGHT_AUTHOR"
    } `
    "REVERSE_CHARGE" `
    $true `
    $false `
    $true

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan