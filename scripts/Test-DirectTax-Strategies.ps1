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

function Invoke-StrategyTest {

    param(
        [string]$Category,
        [string]$PaymentNature,
        [double]$Amount,
        [double]$AggregateAmount = 0,
        [double]$StampDutyValue = 0,
        [string]$TaxDirection = "WITHHOLDING",
        [bool]$ExpectedApplicable = $true
    )

    if ($AggregateAmount -eq 0) {
        $AggregateAmount = $Amount
    }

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
            aggregateAmount = $AggregateAmount
            stampDutyValue = $StampDutyValue
        }

    } | ConvertTo-Json -Depth 20

    try {

        $Response =
            Invoke-RestMethod `
                -Method POST `
                -Uri "$BaseUrl/finance/compliance/direct-tax/determine" `
                -Headers $Headers `
                -Body $Body `
                -ContentType "application/json"

        $ActualApplicable =
            $Response.data.decisionCode -eq "DIRECT_TAX_APPLICABLE"

        [PSCustomObject]@{

            Strategy =
                $Response.data.threshold.metadata.strategy

            PaymentNature =
                $PaymentNature

            Amount =
                $Amount

            Aggregate =
                $AggregateAmount

            StampDuty =
                $StampDutyValue

            Expected =
                $ExpectedApplicable

            Actual =
                $ActualApplicable

            Result =
                if($ExpectedApplicable -eq $ActualApplicable){
                    "PASS"
                }
                else{
                    "FAIL"
                }

            Threshold =
                $Response.data.threshold.status

            Rate =
                $Response.data.rate.ratePercent

            Tax =
                $Response.data.calculation.taxAmount
        }

    }
    catch {

        [PSCustomObject]@{

            PaymentNature =
                $PaymentNature

            Result = "ERROR"

            Error =
                $_.Exception.Message
        }

    }

}

$Tests = @(

    # Aggregate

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

    # Excess over threshold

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

    # Stamp duty strategy

    @{
        Category="PROPERTY_TRANSFER"
        PaymentNature="IMMOVABLE_PROPERTY_TRANSFER"
        Amount=4900000
        StampDutyValue=6000000
        ExpectedApplicable=$true
    },

    # TCS

    @{
        Category="TCS"
        PaymentNature="SALE_OF_GOODS_TCS"
        TaxDirection="COLLECTION"
        Amount=6000000
        ExpectedApplicable=$true
    }

)

$Results = foreach($Test in $Tests){

    Invoke-StrategyTest `
        -Category $Test.Category `
        -PaymentNature $Test.PaymentNature `
        -Amount $Test.Amount `
        -AggregateAmount ($Test.AggregateAmount) `
        -StampDutyValue ($Test.StampDutyValue) `
        -TaxDirection $(if($Test.ContainsKey("TaxDirection")){$Test.TaxDirection}else{"WITHHOLDING"}) `
        -ExpectedApplicable $Test.ExpectedApplicable

}

$Results | Format-Table -AutoSize