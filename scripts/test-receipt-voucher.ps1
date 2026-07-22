param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$CashAccountId = "fac_503b88683ec74c5a8b893a5d59a30965",
    [string]$IncomeAccountId = "fac_841f38685cc141c786c854db034b6f0a"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id"  = $TenantId
    "x-user-id"    = "regression-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    $uri = "$BaseUrl$Path"

    Write-Host "$Method $uri" -ForegroundColor DarkGray

    if ($null -eq $Body) {
        return Invoke-RestMethod `
            -Method $Method `
            -Uri $uri `
            -Headers $headers
    }

    return Invoke-RestMethod `
        -Method $Method `
        -Uri $uri `
        -Headers $headers `
        -Body ($Body | ConvertTo-Json -Depth 20)
}

function Assert-Ok($Response, $Label) {
    if (-not $Response.success) {
        throw "$Label failed."
    }

    Write-Host "PASS: $Label" -ForegroundColor Green
}

$today = (Get-Date).ToString("yyyy-MM-dd")
$ref = "TEST-REC-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Receipt Voucher Individual Test ===" -ForegroundColor Cyan

# ------------------------------------------------------------------
# CREATE
# ------------------------------------------------------------------

$create = Invoke-Api POST "/finance/receipt-vouchers" @{

    organizationId   = $OrganizationId
    financialYearId  = $FinancialYearId

    voucherDate      = $today

    receiptMode      = "CASH"
    receiptAccountId = $CashAccountId

    referenceNumber  = $ref

    narration        = "Individual receipt voucher test"

    lines = @(
        @{
            incomeAccountId = $IncomeAccountId
            amount          = 100
            narration       = "Receipt Test"
        }
    )
}

Assert-Ok $create "Create"

$voucherId = $create.data.voucher.id

if (-not $voucherId) {
    $voucherId = $create.data.voucher.document.id
}

Write-Host "Voucher ID: $voucherId" -ForegroundColor Yellow

# ------------------------------------------------------------------
# VALIDATION
# ------------------------------------------------------------------

$validation = Invoke-Api GET "/finance/receipt-vouchers/$($voucherId)/validation?organizationId=$($OrganizationId)"

Assert-Ok $validation "Validation calculation"

# ------------------------------------------------------------------
# VALIDATE
# ------------------------------------------------------------------

$validate = Invoke-Api POST "/finance/receipt-vouchers/$($voucherId)/validate" @{
    organizationId = $OrganizationId
}

Assert-Ok $validate "Validate"

# ------------------------------------------------------------------
# GET
# ------------------------------------------------------------------

$get1 = Invoke-Api GET "/finance/receipt-vouchers/$($voucherId)?organizationId=$($OrganizationId)"

Assert-Ok $get1 "Get after validate"

# ------------------------------------------------------------------
# POST
# ------------------------------------------------------------------

$post = Invoke-Api POST "/finance/receipt-vouchers/$($voucherId)/post" @{

    organizationId = $OrganizationId

    postingDate = $today

    narration = "Receipt Posting Test"

    settlements = @()
}

Assert-Ok $post "Post"

# ------------------------------------------------------------------
# GET AGAIN
# ------------------------------------------------------------------

$get2 = Invoke-Api GET "/finance/receipt-vouchers/$($voucherId)?organizationId=$($OrganizationId)"

Assert-Ok $get2 "Get after post"

Write-Host ""
Write-Host "Receipt voucher test completed successfully." -ForegroundColor Green