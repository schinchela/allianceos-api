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
    "x-user-id" = "payment-voucher-test-user"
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

Write-Host "Creating Payment Voucher..."

$create = Invoke-Api POST "/finance/payment-vouchers" @{
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId
    voucherDate = $today
    paymentMode = "CASH"
    paymentAccountId = "fac_503b88683ec74c5a8b893a5d59a30965"   # Cash In Hand
    narration = "Payment Voucher Smoke"

    lines = @(
        @{
            expenseAccountId = "fac_98ed1bfd666844d1aac022ec19200586"   # Rent Expense
            amount = 1000
            narration = "Rent"
        }
    )
}

$paymentId = $create.data.voucher.id

Write-Host "Validating..."

Invoke-Api POST "/finance/payment-vouchers/$paymentId/validate" @{
    organizationId = $OrganizationId
} | Out-Null

Write-Host "Posting..."

$post = Invoke-Api POST "/finance/payment-vouchers/$paymentId/post" @{
    organizationId = $OrganizationId
}

$post | ConvertTo-Json -Depth 20

Write-Host ""
Write-Host "Payment Voucher lifecycle completed successfully." -ForegroundColor Green