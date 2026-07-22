param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-user-id" = "contra-voucher-test-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    if ($null -eq $Body) {
        return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
    }

    return Invoke-RestMethod `
        -Method $Method `
        -Uri "$BaseUrl$Path" `
        -Headers $headers `
        -Body ($Body | ConvertTo-Json -Depth 50)
}

$today = Get-Date -Format "yyyy-MM-dd"

Write-Host "Creating Contra Voucher..."

$create = Invoke-Api POST "/finance/contra-vouchers" @{
    organizationId  = $OrganizationId
    financialYearId = $FinancialYearId
    voucherDate     = $today

    transferMode = "BANK_TO_CASH"

    fromAccountId = "fac_eabf75ad6ade4e0eaab65a956289b411" # Primary Bank Account
    toAccountId   = "fac_503b88683ec74c5a8b893a5d59a30965" # Cash In Hand

    amount = 2500

    narration = "Contra Voucher Smoke Test"
}

$contraId = $create.data.voucher.id

Write-Host "Validating..."

Invoke-Api POST "/finance/contra-vouchers/$contraId/validate" @{
    organizationId = $OrganizationId
} | Out-Null

Write-Host "Posting..."

$post = Invoke-Api POST "/finance/contra-vouchers/$contraId/post" @{
    organizationId = $OrganizationId
}

$post | ConvertTo-Json -Depth 25

Write-Host ""
Write-Host "Contra Voucher lifecycle completed successfully." -ForegroundColor Green