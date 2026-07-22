param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$Token = "",
    [switch]$Pretty
)

$Headers = @{
    "x-tenant-id" = $TenantId
}

if ($Token -ne "") {
    $Headers["Authorization"] = "Bearer $Token"
}

function Test-DirectTax {
    param(
        [string]$Category,
        [string]$PaymentNature,
        [string]$TaxDirection = "WITHHOLDING",
        [double]$Amount = 100000
    )

    $Body = @{
        context = @{
            tenantId = "ASSOC_ROWEPAL"
            financeTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
            organizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
            financialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851"
            countryCode = "IN"
            lawCode = "INDIA_DIRECT_TAX"
            lawVersion = "2025"
            transactionDate = "2026-04-01"
        }
        domain = "DIRECT_TAX"
        transactionType = "PURCHASE"
        taxDirection = $TaxDirection
        currencyCode = "INR"
        lines = @(
            @{
                lineId = "LINE-1"
                itemType = "SERVICES"
                description = $PaymentNature
                taxableAmount = $Amount
            }
        )
        metadata = @{
    directTaxCategory = $Category
    paymentNatureCode = $PaymentNature
    aggregateAmount = $Amount
}
    } | ConvertTo-Json -Depth 20

    try {
        $Response = Invoke-RestMethod `
            -Method POST `
            -Uri "$BaseUrl/finance/compliance/direct-tax/determine" `
            -Headers $Headers `
            -Body $Body `
            -ContentType "application/json"

        [PSCustomObject]@{
            Category = $Category
            PaymentNature = $PaymentNature
            TaxDirection = $TaxDirection
            Decision = $Response.data.decisionCode
            Threshold = $Response.data.threshold.status
            Rate = $Response.data.rate.ratePercent
            Calculation = $Response.data.calculation.taxAmount
            Passed = $true
        }
    }
    catch {
        [PSCustomObject]@{
            Category = $Category
            PaymentNature = $PaymentNature
            TaxDirection = $TaxDirection
            Passed = $false
            Error = $_.Exception.Message
        }
    }
}

$Tests = @(

    # -----------------------------
    # 194C - CONTRACT
    # -----------------------------
    @{
        Category="CONTRACT"
        PaymentNature="CONTRACT_OTHER_THAN_INDIVIDUAL_HUF"
        Amount=25000
        ExpectedApplicable=$false
    },
    @{
        Category="CONTRACT"
        PaymentNature="CONTRACT_OTHER_THAN_INDIVIDUAL_HUF"
        Amount=35000
        ExpectedApplicable=$true
    },

    # -----------------------------
    # 194J - PROFESSIONAL
    # -----------------------------
    @{
        Category="PROFESSIONAL_SERVICE"
        PaymentNature="PROFESSIONAL_SERVICES"
        Amount=40000
        ExpectedApplicable=$false
    },
    @{
        Category="PROFESSIONAL_SERVICE"
        PaymentNature="PROFESSIONAL_SERVICES"
        Amount=60000
        ExpectedApplicable=$true
    },

    # -----------------------------
    # 194Q
    # -----------------------------
    @{
        Category="GOODS_PURCHASE"
        PaymentNature="PURCHASE_OF_GOODS"
        Amount=4900000
        ExpectedApplicable=$false
    },
    @{
        Category="GOODS_PURCHASE"
        PaymentNature="PURCHASE_OF_GOODS"
        Amount=5100000
        ExpectedApplicable=$true
    },

    # -----------------------------
    # 194IA
    # -----------------------------
    @{
        Category="PROPERTY_TRANSFER"
        PaymentNature="IMMOVABLE_PROPERTY_TRANSFER"
        Amount=4900000
        ExpectedApplicable=$false
    },
    @{
        Category="PROPERTY_TRANSFER"
        PaymentNature="IMMOVABLE_PROPERTY_TRANSFER"
        Amount=6000000
        ExpectedApplicable=$true
    },

    # -----------------------------
    # 206C(1H)
    # -----------------------------
    @{
        Category="TCS"
        PaymentNature="SALE_OF_GOODS_TCS"
        TaxDirection="COLLECTION"
        Amount=4900000
        ExpectedApplicable=$false
    },
    @{
        Category="TCS"
        PaymentNature="SALE_OF_GOODS_TCS"
        TaxDirection="COLLECTION"
        Amount=6000000
        ExpectedApplicable=$true
    }
)

$Results = foreach ($Test in $Tests) {
    $Direction = "WITHHOLDING"

    if ($Test.ContainsKey("TaxDirection")) {
        $Direction = $Test.TaxDirection
    }

    $Amount = 100000

    if ($Test.ContainsKey("Amount")) {
        $Amount = $Test.Amount
    }

    Test-DirectTax `
        -Category $Test.Category `
        -PaymentNature $Test.PaymentNature `
        -TaxDirection $Direction `
        -Amount $Amount
}

if ($Pretty) {
    $Results | Format-Table -AutoSize
}
else {
    $Results
}