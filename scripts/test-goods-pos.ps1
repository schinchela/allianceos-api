$baseUrl = "http://127.0.0.1:8787"

function Invoke-PosTest {
    param (
        [string] $Name,
        [hashtable] $Body,
        [string] $ExpectedRule
    )

    $json = $Body | ConvertTo-Json -Depth 30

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
        TaxTypes = ($result.data.taxTypes -join ",")
    }
}

function New-Base-GoodsBody {
    return @{
        transactionDate = "2026-07-04"
        lawCode = "INDIA_GST"
        lawVersion = "2017"
        supplyType = "GOODS"
        supplyNature = "DOMESTIC"

        supplier = @{
            registrationStatus = "REGISTERED"
            gstin = "27ABCDE1234F1Z5"
            stateCode = "27"
            countryCode = "IN"
        }

        recipient = @{
            registrationStatus = "REGISTERED"
            gstin = "29XYZAB1234F1Z9"
            stateCode = "29"
            countryCode = "IN"
        }

        supplierAddress = @{ countryCode = "IN"; stateCode = "27" }
        recipientAddress = @{ countryCode = "IN"; stateCode = "29" }

        movementFrom = $null
        movementTo = $null

        installationLocation = $null
        onboardLocation = $null
        performanceLocation = $null
        immovablePropertyLocation = $null

        billTo = $null
        shipTo = $null
        intermediary = $null
        consignee = $null
        importer = $null
        exporter = $null

        conveyanceType = $null
        installationType = $null
        supplyChannel = "DOMESTIC"

        isBillToShipTo = $false
        isInstallationOrAssembly = $false
        isOnboardConveyance = $false
        isImport = $false
        isExport = $false
        isSezSupply = $false
        isHighSeasSale = $false
        isMerchantTrade = $false
        isDeemedExport = $false
        isJobWork = $false
        isBranchTransfer = $false
        isOidar = $false
        isB2B = $true
        isB2C = $false
        isReverseCharge = $false
        isMixedSupply = $false
        isCompositeSupply = $false
    }
}

$tests = @()

$body = Base-GoodsBody
$body.movementFrom = @{ countryCode = "IN"; stateCode = "27" }
$body.movementTo = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "Goods movement" $body "GOODS_MOVEMENT"

$body = Base-GoodsBody
$body.isBillToShipTo = $true
$body.billTo = @{
    registrationStatus = "REGISTERED"
    gstin = "27BILLTO1234F1Z5"
    stateCode = "27"
    countryCode = "IN"
}
$body.shipTo = @{
    registrationStatus = "REGISTERED"
    gstin = "29SHIPTO1234F1Z9"
    stateCode = "29"
    countryCode = "IN"
}
$body.movementTo = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "Bill-to ship-to" $body "BILL_TO_SHIP_TO"

$body = Base-GoodsBody
$tests += Invoke-PosTest "No movement" $body "GOODS_NO_MOVEMENT"

$body = Base-GoodsBody
$body.isInstallationOrAssembly = $true
$body.installationLocation = @{ countryCode = "IN"; stateCode = "29" }
$body.installationType = "INSTALLATION"
$tests += Invoke-PosTest "Installation" $body "INSTALLATION"

$body = Base-GoodsBody
$body.recipient.stateCode = "27"
$body.recipientAddress.stateCode = "27"
$body.isOnboardConveyance = $true
$body.onboardLocation = @{ countryCode = "IN"; stateCode = "27" }
$body.conveyanceType = "AIR"
$tests += Invoke-PosTest "Onboard conveyance" $body "ONBOARD_CONVEYANCE"

$body = Base-GoodsBody
$body.supplyNature = "IMPORT"
$body.isImport = $true
$body.supplier = @{ registrationStatus = "REGISTERED"; countryCode = "US" }
$body.supplierAddress = @{ countryCode = "US" }
$body.recipient.stateCode = "27"
$body.recipient.countryCode = "IN"
$body.recipientAddress = @{ countryCode = "IN"; stateCode = "27" }
$tests += Invoke-PosTest "Import goods" $body "GOODS_IMPORT"

$body = Base-GoodsBody
$body.supplyNature = "EXPORT"
$body.isExport = $true
$body.recipient = @{ registrationStatus = "UNREGISTERED"; countryCode = "US" }
$body.recipientAddress = @{ countryCode = "US" }
$tests += Invoke-PosTest "Export goods" $body "GOODS_EXPORT"

$body = Base-GoodsBody
$body.isSezSupply = $true
$body.recipient.registrationStatus = "SEZ"
$tests += Invoke-PosTest "SEZ supply" $body "SEZ_SUPPLY"

$body = Base-GoodsBody
$body.isHighSeasSale = $true
$tests += Invoke-PosTest "High seas sale" $body "HIGH_SEAS"

$body = Base-GoodsBody
$body.isMerchantTrade = $true
$body.recipient.countryCode = "UK"
$body.recipientAddress.countryCode = "UK"
$tests += Invoke-PosTest "Merchant trade" $body "MERCHANT_TRADE"

$body = Base-GoodsBody
$body.isJobWork = $true
$body.movementTo = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "Job work" $body "JOB_WORK"

$body = Base-GoodsBody
$body.isDeemedExport = $true
$body.movementTo = @{ countryCode = "IN"; stateCode = "29" }
$tests += Invoke-PosTest "Deemed export" $body "DEEMED_EXPORT"

$tests | Format-Table -AutoSize

$failed = $tests | Where-Object { $_.Passed -eq $false }

if (@($failed).Count -gt 0) {
    Write-Host ""
    Write-Host "FAILED TESTS:" -ForegroundColor Red
    $failed | Format-Table -AutoSize
    exit 1
}

Write-Host ""
Write-Host "All Goods POS tests passed." -ForegroundColor Green