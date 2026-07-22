param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-user-id" = "direct-tax-test-user"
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

$today = (Get-Date).ToString("yyyy-MM-dd")
$mappingCode = "MAP-194J-PURCHASE-EXPENSE-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Direct Tax Mapping 194J Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/direct-tax/mapping/mappings" @{
    financeTenantId = $FinanceTenantId
    organizationId = $OrganizationId
    mappingName = "Purchase Expense Professional Services 194J"
    mappingCode = $mappingCode
    mappingType = "EXPENSE_HEAD"
    priority = 1000
    enabled = $true

    ledgerId = "PURCHASE_EXPENSE"
    ledgerName = "Purchase Expense"
    ledgerGroupName = "Expenses"
    expenseHead = "Purchase Expense"

    transactionType = "PURCHASE"
    taxDirection = "WITHHOLDING"

    withholdingCode = "TDS_194J_PROFESSIONAL_SERVICES"
    paymentNatureCode = "PROFESSIONAL_SERVICES"
    category = "PROFESSIONAL_FEES"
    confidence = 1

    effectiveFrom = $today
    effectiveTo = $null
    notes = "Regression mapping for Purchase Invoice Direct Tax 194J"
    metadata = @{
        source = "direct-tax-mapping-regression"
    }
}

Assert-Ok $create "Create mapping"

$mappingId = $create.data.id
Write-Host "Mapping ID: $mappingId" -ForegroundColor Yellow

$evaluate = Invoke-Api POST "/finance/direct-tax/mapping/mappings/evaluate" @{
    financeTenantId = $FinanceTenantId
    organizationId = $OrganizationId
    transactionDate = $today
    transactionType = "PURCHASE"
    taxDirection = "WITHHOLDING"

    ledgerId = "PURCHASE_EXPENSE"
    ledgerName = "Purchase Expense"
    ledgerGroupName = "Expenses"
    expenseHead = "Purchase Expense"

    partyId = "dtx-smoke-party-001"
    partyName = "Direct Tax Smoke Vendor"
    residency = "RESIDENT"
    amount = 100000
    narration = "Professional services purchase invoice"
}

Assert-Ok $evaluate "Evaluate mapping"

$evaluate.data | ConvertTo-Json -Depth 20

$list = Invoke-Api GET "/finance/direct-tax/mapping/mappings?financeTenantId=$($FinanceTenantId)&organizationId=$($OrganizationId)&paymentNatureCode=PROFESSIONAL_SERVICES&withholdingCode=TDS_194J_PROFESSIONAL_SERVICES"
Assert-Ok $list "List mapping"

Write-Host ""
Write-Host "Direct Tax Mapping 194J test completed successfully." -ForegroundColor Green