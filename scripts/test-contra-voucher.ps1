param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$BankAccountId = "fac_eabf75ad6ade4e0eaab65a956289b411",
    [string]$CashAccountId = "fac_503b88683ec74c5a8b893a5d59a30965"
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
        return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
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
$ref = "TEST-CONTRA-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Contra Voucher Individual Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/contra-vouchers" @{
    organizationId  = $OrganizationId
    financialYearId = $FinancialYearId
    voucherDate     = $today
    transferMode    = "BANK_TO_CASH"
    fromAccountId   = $BankAccountId
    toAccountId     = $CashAccountId
    amount          = 100
    referenceNumber = $ref
    narration       = "Individual contra voucher test"
}

Assert-Ok $create "Create"

$voucherId = $create.data.voucher.id
if (-not $voucherId) {
    $voucherId = $create.data.voucher.document.id
}

Write-Host "Voucher ID: $voucherId" -ForegroundColor Yellow

$validation = Invoke-Api GET "/finance/contra-vouchers/$($voucherId)/validation?organizationId=$($OrganizationId)"
Assert-Ok $validation "Validation calculation"

$validate = Invoke-Api POST "/finance/contra-vouchers/$($voucherId)/validate" @{
    organizationId = $OrganizationId
}
Assert-Ok $validate "Validate"

$get1 = Invoke-Api GET "/finance/contra-vouchers/$($voucherId)?organizationId=$($OrganizationId)"
Assert-Ok $get1 "Get after validate"

$post = Invoke-Api POST "/finance/contra-vouchers/$($voucherId)/post" @{
    organizationId = $OrganizationId
    postingDate    = $today
    narration      = "Contra Posting Test"
}
Assert-Ok $post "Post"

$get2 = Invoke-Api GET "/finance/contra-vouchers/$($voucherId)?organizationId=$($OrganizationId)"
Assert-Ok $get2 "Get after post"

Write-Host ""
Write-Host "Contra voucher test completed successfully." -ForegroundColor Green