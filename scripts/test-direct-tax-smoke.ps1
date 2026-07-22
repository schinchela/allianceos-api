param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id"  = $TenantId
    "x-user-id"    = "direct-tax-test-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    $uri = "$BaseUrl$Path"
    Write-Host "$Method $uri" -ForegroundColor DarkGray

    if ($null -eq $Body) {
        return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
    }

    return Invoke-RestMethod `
        -Method $Method `
        -Uri $uri `
        -Headers $headers `
        -Body ($Body | ConvertTo-Json -Depth 40)
}

function Assert-Ok($Response, $Label) {
    if (-not $Response.success) {
        throw "$Label failed: $($Response | ConvertTo-Json -Depth 30)"
    }

    Write-Host "PASS: $Label" -ForegroundColor Green
}

function New-DirectTaxPayload {
    $today = (Get-Date).ToString("yyyy-MM-dd")

    return @{
        providerCode = "INDIA_DIRECT_TAX_2025"
        countryCode = "IN"
        lawCode = "INDIA_DIRECT_TAX"
        lawVersion = "2025"
        transactionType = "PURCHASE_INVOICE"
        taxDirection = "WITHHOLDING"
        currencyCode = "INR"

        context = @{
            tenantId = $TenantId
            financeTenantId = $FinanceTenantId
            organizationId = $OrganizationId
            financialYearId = $FinancialYearId
            transactionDate = $today
            userId = "direct-tax-test-user"
            countryCode = "IN"
            lawCode = "INDIA_DIRECT_TAX"
            lawVersion = "2025"
        }

        supplier = @{
            partyId = "dtx-smoke-party-001"
            name = "Direct Tax Smoke Vendor"
            pan = "ABCDE1234F"
            residencyStatus = "RESIDENT"
            entityType = "COMPANY"
        }

        recipient = $null

        lines = @(
            @{
                lineId = "dtx-smoke-line-001"
                amount = 100000
                taxableAmount = 100000
                paymentNatureCode = "PROFESSIONAL_SERVICES"
                withholdingCode = "TDS_194J_PROFESSIONAL_SERVICES"
                description = "Professional services"
            }
        )

        metadata = @{
            sourceEngine = "direct-tax-smoke-test"
            sourceDocumentType = "PURCHASE_INVOICE"
            sourceDocumentId = "dtx-smoke-purchase-001"
            sourceDocumentNumber = "DTX-SMOKE-001"
            sourceDocumentDate = $today

            paymentNatureCode = "PROFESSIONAL_SERVICES"
            withholdingCode = "TDS_194J_PROFESSIONAL_SERVICES"
            taxMechanism = "WITHHOLDING"
            residency = "RESIDENT"
            panAvailable = $true
            tanAvailable = $true
            payerType = "COMPANY"
            payeeType = "COMPANY"
        }
    }
}

Write-Host ""
Write-Host "=== Direct Tax Smoke Test ===" -ForegroundColor Cyan

$providers = Invoke-Api GET "/finance/direct-tax/providers"
Assert-Ok $providers "Providers list"

Write-Host "Providers:" -ForegroundColor Yellow
$providers.data | ConvertTo-Json -Depth 10

$payload = New-DirectTaxPayload

$determine = Invoke-Api POST "/finance/direct-tax/determine" $payload
Assert-Ok $determine "Determine"

$determine.data | ConvertTo-Json -Depth 40

$decision = Invoke-Api POST "/finance/direct-tax/determine-decision" $payload
Assert-Ok $decision "Determine decision"

$decision.data | ConvertTo-Json -Depth 40

Write-Host ""
Write-Host "Direct Tax smoke test completed." -ForegroundColor Green