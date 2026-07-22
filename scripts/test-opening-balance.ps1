param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$CashAccountId = "fac_503b88683ec74c5a8b893a5d59a30965",
    [string]$EquityAccountId = ""
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id"  = $TenantId
    "x-user-id"    = "regression-user"
    "x-organization-id" = $OrganizationId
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

if (-not $EquityAccountId) {
    $equity = npx wrangler d1 execute DB --local --command="SELECT id FROM finance_accounts WHERE account_type='EQUITY' ORDER BY account_code LIMIT 1;"
    Write-Host $equity
    throw "Pass -EquityAccountId with an EQUITY account id from the query above."
}

$batchNumber = "TEST-OB-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Opening Balance Individual Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/opening-balances" @{
    organizationId  = $OrganizationId
    financialYearId = $FinancialYearId
    batchNumber     = $batchNumber
    remarks         = "Opening balance regression test"
}

Assert-Ok $create "Create batch"

$batchId = $create.data.batch.id
Write-Host "Batch ID: $batchId" -ForegroundColor Yellow

$line1 = Invoke-Api POST "/finance/opening-balances/$($batchId)/lines" @{
    accountId = $CashAccountId
    debit     = 100
    credit    = 0
    remarks   = "Opening cash"
}
Assert-Ok $line1 "Add debit line"

$line2 = Invoke-Api POST "/finance/opening-balances/$($batchId)/lines" @{
    accountId = $EquityAccountId
    debit     = 0
    credit    = 100
    remarks   = "Opening equity"
}
Assert-Ok $line2 "Add credit line"

$get1 = Invoke-Api GET "/finance/opening-balances/$($batchId)"
Assert-Ok $get1 "Get batch"

$validate = Invoke-Api POST "/finance/opening-balances/$($batchId)/validate"
Assert-Ok $validate "Validate batch"

$post = Invoke-Api POST "/finance/opening-balances/$($batchId)/post"
Assert-Ok $post "Post batch"

$get2 = Invoke-Api GET "/finance/opening-balances/$($batchId)"
Assert-Ok $get2 "Get after post"

Write-Host ""
Write-Host "Opening balance test completed successfully." -ForegroundColor Green