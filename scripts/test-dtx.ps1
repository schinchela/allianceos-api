function Test-DirectTax {
    param(
        [string]$Category,
        [string]$PaymentNature,
        [decimal]$Amount = 100000
    )

    $body = @{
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
        taxDirection = "WITHHOLDING"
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
        }
    } | ConvertTo-Json -Depth 20

    $result = Invoke-RestMethod `
        -Method POST `
        -Uri "http://127.0.0.1:8787/finance/compliance/direct-tax/determine" `
        -ContentType "application/json" `
        -Body $body

    [PSCustomObject]@{
        PaymentNature = $PaymentNature
        Threshold = $result.data.threshold.thresholdAmount
        Rate = $result.data.rate.ratePercent
        Tax = $result.data.calculation.taxAmount
        ChallanCode = $result.data.rate.metadata.challanCode
        Section = $result.data.rate.metadata.sectionReference
        SubSection = $result.data.rate.metadata.subSectionReference
    }
}

$tests = @(
    @{ Category="PROFESSIONAL_SERVICE"; PaymentNature="PROFESSIONAL_SERVICES" },
    @{ Category="PROFESSIONAL_SERVICE"; PaymentNature="TECHNICAL_SERVICES" },
    @{ Category="PROFESSIONAL_SERVICE"; PaymentNature="DIRECTOR_REMUNERATION_FEES_COMMISSION" },
    @{ Category="CONTRACT"; PaymentNature="CONTRACT_INDIVIDUAL_HUF" },
    @{ Category="CONTRACT"; PaymentNature="CONTRACT_OTHER_THAN_INDIVIDUAL_HUF" },
    @{ Category="RENT"; PaymentNature="RENT_MACHINERY_PLANT_EQUIPMENT" },
    @{ Category="RENT"; PaymentNature="RENT_OTHER_THAN_MACHINERY_PLANT_EQUIPMENT" },
    @{ Category="INTEREST"; PaymentNature="INTEREST_ON_SECURITIES" },
    @{ Category="INTEREST"; PaymentNature="INTEREST_OTHER_THAN_SECURITIES" },
    @{ Category="COMMISSION"; PaymentNature="COMMISSION_INSURANCE" },
    @{ Category="COMMISSION"; PaymentNature="COMMISSION_OTHER_THAN_INSURANCE" },
    @{ Category="DIVIDEND"; PaymentNature="DIVIDEND" }
)

$tests | ForEach-Object {
    Test-DirectTax -Category $_.Category -PaymentNature $_.PaymentNature
} | Format-Table -AutoSize