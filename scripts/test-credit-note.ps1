param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$IncomeAccountId = "fac_841f38685cc141c786c854db034b6f0a",
    [string]$DebtorAccountId = "fac_a6c879ff98f54bb6bf7d448b74518fe3"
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
$ref = "TEST-CN-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Credit Note Individual Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/credit-notes" @{
    organizationId    = $OrganizationId
    financialYearId   = $FinancialYearId
    creditNoteDate    = $today
    creditNoteType    = "CUSTOMER"
    partyId           = $null
    creditAccountId   = $DebtorAccountId
    referenceNumber   = $ref
    narration         = "Individual credit note test"

    lines = @(
        @{
            debitAccountId = $IncomeAccountId
            amount         = 100
            grossAmount    = 100
            narration      = "Credit note test line"
        }
    )
}

Assert-Ok $create "Create"

$voucherId = $create.data.note.id
if (-not $voucherId) {
    $voucherId = $create.data.creditNote.id
}
if (-not $voucherId) {
    $voucherId = $create.data.voucher.id
}
if (-not $voucherId) {
    $voucherId = $create.data.voucher.document.id
}

Write-Host "Credit Note ID: $voucherId" -ForegroundColor Yellow

$validation = Invoke-Api GET "/finance/credit-notes/$($voucherId)/validation?organizationId=$($OrganizationId)"
Assert-Ok $validation "Validation calculation"

$validate = Invoke-Api POST "/finance/credit-notes/$($voucherId)/validate" @{
    organizationId = $OrganizationId
}
Assert-Ok $validate "Validate"

$get1 = Invoke-Api GET "/finance/credit-notes/$($voucherId)?organizationId=$($OrganizationId)"
Assert-Ok $get1 "Get after validate"

$post = Invoke-Api POST "/finance/credit-notes/$($voucherId)/post" @{
    organizationId = $OrganizationId
    postingDate    = $today
    narration      = "Credit Note Posting Test"
    settlements    = @()
}
Assert-Ok $post "Post"

$get2 = Invoke-Api GET "/finance/credit-notes/$($voucherId)?organizationId=$($OrganizationId)"
Assert-Ok $get2 "Get after post"

Write-Host ""
Write-Host "Credit note test completed successfully." -ForegroundColor Green