$baseUrl = "http://127.0.0.1:8787"

function Invoke-PosTest {
    param (
        [string] $Name,
        [hashtable] $Body,
        [string] $ExpectedRule
    )

    $json = $Body | ConvertTo-Json -Depth 40

    $result = Invoke-RestMethod `
        -Method POST `
        -Uri "$baseUrl/finance/place-of-supply/determine" `
        -Headers @{ "Content-Type" = "application/json" } `
        -Body $json

    [PSCustomObject]@{
        Test = $Name
        Expected = $ExpectedRule
        Actual = $result.data.ruleCode
        Passed = ($result.data.ruleCode -eq $ExpectedRule)
        Section = $result.data.sectionReference
        Country = $result.data.placeOfSupplyCountry
        State = $result.data.placeOfSupplyState
        TaxTypes = ($result.data.taxTypes -join ",")
    }
}

function New-BaseIndiaSupplier {
    return @{
        registrationStatus = "REGISTERED"
        gstin = "27ABCDE1234F1Z5"
        stateCode = "27"
        countryCode = "IN"
    }
}

function New-BaseIndiaSupplierAddress {
    return @{ countryCode = "IN"; stateCode = "27" }
}

function New-BaseServiceBody {
    return @{
        transactionDate = "2026-07-05"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        supplyType = "SERVICES"
        supplyNature = "DOMESTIC"

        supplier = New-BaseIndiaSupplier
        recipient = @{
            registrationStatus = "REGISTERED"
            gstin = "29XYZAB1234F1Z9"
            stateCode = "29"
            countryCode = "IN"
        }

        supplierAddress = New-BaseIndiaSupplierAddress
        recipientAddress = @{ countryCode = "IN"; stateCode = "29" }

        isExport = $false
        isImport = $false
        isReverseCharge = $false
        isSezSupply = $false
        isB2B = $true
        isB2C = $false
        isOidar = $false
        isBillToShipTo = $false
        isInstallationOrAssembly = $false
        isOnboardConveyance = $false
        isHighSeasSale = $false
        isMerchantTrade = $false
        isDeemedExport = $false
        isJobWork = $false
        isBranchTransfer = $false
        isMixedSupply = $false
        isCompositeSupply = $false
    }
}

$tests = @()
# Section 12 domestic services
$body = New-BaseServiceBody
$tests += Invoke-PosTest "12(2) General domestic" $body "GENERAL_DOMESTIC"

$body = New-BaseServiceBody
$body.serviceCategory = "ARCHITECT"
$body.immovablePropertyLocation = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "12(3) Immovable property" $body "IMMOVABLE_PROPERTY"

$body = New-BaseServiceBody
$body.serviceCategory = "RESTAURANT"
$body.performanceLocation = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "12(4) Restaurant" $body "RESTAURANT"

$body = New-BaseServiceBody
$body.serviceCategory = "TRAINING"
$tests += Invoke-PosTest "12(5) Training" $body "TRAINING"

$body = New-BaseServiceBody
$body.serviceCategory = "ADMISSION_TO_SPORTING_EVENT"
$body.performanceLocation = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "12(6) Admission" $body "ADMISSION"

$body = New-BaseServiceBody
$body.serviceCategory = "EVENT_ORGANISATION"
$tests += Invoke-PosTest "12(7) Event organisation" $body "EVENT_ORGANISATION"

$body = New-BaseServiceBody
$body.serviceCategory = "GOODS_TRANSPORT"
$body.movementTo = @{ countryCode = "IN"; stateCode = "33" }
$tests += Invoke-PosTest "12(8) Goods transport" $body "GOODS_TRANSPORT"

$body = New-BaseServiceBody
$body.serviceCategory = "PASSENGER_TRANSPORT"
$body.performanceLocation = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "12(9) Passenger transport" $body "PASSENGER_TRANSPORT"

$body = New-BaseServiceBody
$body.serviceCategory = "ONBOARD_SERVICE"
$body.onboardLocation = @{ countryCode = "IN"; stateCode = "27" }
$body.isOnboardConveyance = $true
$tests += Invoke-PosTest "12(10) Onboard service" $body "ONBOARD_SERVICE"

$body = New-BaseServiceBody
$body.serviceCategory = "TELECOM"
$body.serviceSubType = "BROADBAND"
$body.installationLocation = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "12(11) Telecom" $body "TELECOM"

$body = New-BaseServiceBody
$body.serviceCategory = "BANKING"
$body.serviceSubType = "SAVINGS"
$tests += Invoke-PosTest "12(12) Banking" $body "BANKING"

$body = New-BaseServiceBody
$body.serviceCategory = "INSURANCE"
$body.serviceSubType = "LIFE"
$tests += Invoke-PosTest "12(13) Insurance" $body "INSURANCE"

$body = New-BaseServiceBody
$body.serviceCategory = "GOVERNMENT_ADVERTISEMENT"
$body.advertisementDisseminationLocation = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "12(14) Govt advertisement" $body "GOVERNMENT_ADVERTISEMENT"

# ------------------------------------------------------------------
# SECTION 13 - CROSS BORDER SERVICES
# ------------------------------------------------------------------

# 13(2) General
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient = @{
    registrationStatus = "UNREGISTERED"
    gstin = $null
    stateCode = $null
    countryCode = "US"
}
$body.recipientAddress = @{
    countryCode = "US"
    stateCode = $null
}
$body.serviceCategory = "CONSULTING"
$tests += Invoke-PosTest "13(2) General" $body "CROSS_BORDER_GENERAL"

# 13(3) Performance
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
    stateCode = $null
}
$body.performanceLocation = @{
    countryCode = "IN"
    stateCode = "29"
}
$body.serviceCategory = "GOODS_REPAIR"
$tests += Invoke-PosTest "13(3) Performance" $body "CROSS_BORDER_PERFORMANCE"

# 13(4) Property
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
    stateCode = $null
}
$body.immovablePropertyLocation = @{
    countryCode = "US"
    stateCode = $null
}
$body.serviceCategory = "ARCHITECT"
$tests += Invoke-PosTest "13(4) Property" $body "CROSS_BORDER_IMMOVABLE_PROPERTY"

# 13(5) Event
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
    stateCode = $null
}
$body.performanceLocation = @{
    countryCode = "DE"
    stateCode = $null
}
$body.serviceCategory = "INTERNATIONAL_EVENT"
$tests += Invoke-PosTest "13(5) Event" $body "CROSS_BORDER_EVENT"

# 13(6)/(7)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
    stateCode = $null
}
$body.serviceLocations = @(
    @{ countryCode = "US" },
    @{ countryCode = "IN"; stateCode = "29" },
    @{ countryCode = "SG" }
)
$tests += Invoke-PosTest "13(6)/(7) Multiple locations" $body "CROSS_BORDER_MULTIPLE_LOCATION"

# 13(8)(a)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
}
$body.serviceCategory = "BANKING"
$body.isAccountHolderService = $true
$tests += Invoke-PosTest "13(8)(a) Banking" $body "CROSS_BORDER_BANKING"

# 13(8)(b)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
}
$body.serviceCategory = "COMMISSION_AGENT"
$body.isIntermediaryService = $true
$tests += Invoke-PosTest "13(8)(b) Intermediary" $body "CROSS_BORDER_INTERMEDIARY"

# 13(8)(c)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
}
$body.serviceCategory = "CAR_RENTAL"
$body.transportType = "CAR"
$body.hireDurationDays = 7
$tests += Invoke-PosTest "13(8)(c) Transport hire" $body "CROSS_BORDER_TRANSPORT_HIRE"

# 13(9)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
}
$body.serviceCategory = "GOODS_TRANSPORT"
$body.movementTo = @{
    countryCode = "US"
}
$tests += Invoke-PosTest "13(9) Goods transport" $body "CROSS_BORDER_GOODS_TRANSPORT"

# 13(10)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
}
$body.serviceCategory = "PASSENGER_TRANSPORT"
$body.performanceLocation = @{
    countryCode = "US"
}
$tests += Invoke-PosTest "13(10) Passenger transport" $body "CROSS_BORDER_PASSENGER_TRANSPORT"

# 13(11)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
}
$body.serviceCategory = "ONBOARD_SERVICE"
$body.isOnboardConveyance = $true
$body.onboardLocation = @{
    countryCode = "US"
}
$tests += Invoke-PosTest "13(11) On-board service" $body "CROSS_BORDER_ONBOARD_SERVICE"

# 13(12)
$body = New-BaseServiceBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient.countryCode = "US"
$body.recipient.stateCode = $null
$body.recipientAddress = @{
    countryCode = "US"
}
$body.serviceCategory = "SAAS"
$body.isOidar = $true
$tests += Invoke-PosTest "13(12) OIDAR" $body "CROSS_BORDER_OIDAR"

# ------------------------------------------------------------------
# RESULTS
# ------------------------------------------------------------------

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan
