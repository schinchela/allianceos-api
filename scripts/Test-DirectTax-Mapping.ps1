param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [switch]$Pretty
)

$Headers = @{
    "x-tenant-id" = $TenantId
}

$Common = @{
    tenantId = "ASSOC_ROWEPAL"
    financeTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
    organizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
}

function New-Mapping {
    param(
        [string]$MappingName,
        [string]$MappingType,
        [string]$VendorId = "",
        [string]$LedgerId = "",
        [string]$NarrationContains = "",
        [int]$Priority = 100
    )

    $Body = @{
        tenantId = $Common.tenantId
        financeTenantId = $Common.financeTenantId
        organizationId = $Common.organizationId

        mappingName = $MappingName
        mappingType = $MappingType
        priority = $Priority
        enabled = $true

        vendorId = if ($VendorId -ne "") { $VendorId } else { $null }
        ledgerId = if ($LedgerId -ne "") { $LedgerId } else { $null }
        narrationContains = if ($NarrationContains -ne "") { $NarrationContains } else { $null }

        taxDirection = "WITHHOLDING"
        withholdingCode = "INDIA_DTX_WHT_PROFESSIONAL_SERVICES"
        paymentNatureCode = "PROFESSIONAL_SERVICES"
        category = "PROFESSIONAL_SERVICE"
        confidence = 1
    } | ConvertTo-Json -Depth 20

    Invoke-RestMethod `
        -Method POST `
        -Uri "$BaseUrl/finance/compliance/direct-tax/mapping/mappings" `
        -Headers $Headers `
        -Body $Body `
        -ContentType "application/json" | Out-Null
}

function Test-Mapping {
    param(
        [string]$VendorId = "",
        [string]$LedgerId = "",
        [string]$Narration = "",
        [string]$ExpectedPaymentNature
    )

    $Body = @{
        tenantId = $Common.tenantId
        financeTenantId = $Common.financeTenantId
        organizationId = $Common.organizationId
        vendorId = if ($VendorId -ne "") { $VendorId } else { $null }
        ledgerId = if ($LedgerId -ne "") { $LedgerId } else { $null }
        narration = if ($Narration -ne "") { $Narration } else { $null }
        amount = 100000
    } | ConvertTo-Json -Depth 20

    try {
        $Response = Invoke-RestMethod `
            -Method POST `
            -Uri "$BaseUrl/finance/compliance/direct-tax/mapping/mappings/evaluate" `
            -Headers $Headers `
            -Body $Body `
            -ContentType "application/json"

        $Actual = $Response.data.paymentNatureCode

        [PSCustomObject]@{
            Expected = $ExpectedPaymentNature
            Actual = $Actual
            Matched = $Response.data.matched
            Reason = $Response.data.reason
            Result = if ($Actual -eq $ExpectedPaymentNature) { "PASS" } else { "FAIL" }
        }
    }
    catch {
        [PSCustomObject]@{
            Expected = $ExpectedPaymentNature
            Actual = ""
            Matched = $false
            Reason = $_.Exception.Message
            Result = "ERROR"
        }
    }
}

New-Mapping `
    -MappingName "Vendor ABC Professional Services" `
    -MappingType "VENDOR" `
    -VendorId "vendor_abc" `
    -Priority 300

New-Mapping `
    -MappingName "Ledger Professional Fees" `
    -MappingType "LEDGER" `
    -LedgerId "ledger_professional_fees" `
    -Priority 200

New-Mapping `
    -MappingName "Narration Consultancy" `
    -MappingType "NARRATION" `
    -NarrationContains "consultancy" `
    -Priority 100

$Results = @(
    Test-Mapping `
        -VendorId "vendor_abc" `
        -LedgerId "ledger_professional_fees" `
        -Narration "consultancy charges" `
        -ExpectedPaymentNature "PROFESSIONAL_SERVICES"

    Test-Mapping `
        -LedgerId "ledger_professional_fees" `
        -Narration "consultancy charges" `
        -ExpectedPaymentNature "PROFESSIONAL_SERVICES"

    Test-Mapping `
        -Narration "monthly consultancy" `
        -ExpectedPaymentNature "PROFESSIONAL_SERVICES"
)

if ($Pretty) {
    $Results | Format-Table -AutoSize
}
else {
    $Results
}